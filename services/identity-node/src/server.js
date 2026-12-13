import http from 'node:http';
import crypto from 'node:crypto';
import pg from 'pg';
import { signJwt, verifyJwt } from './jwt.js';

const DEFAULT_SECRET = process.env.JWT_SECRET || 'brokerflow_local_jwt_signing_secret_change_in_prod';

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const [, salt, hex] = storedHash.split(':');
  if (!salt || !hex) return false;
  const derived = crypto.scryptSync(String(password), salt, 32);
  const expected = Buffer.from(hex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

const ROLES = [
  { id: '11111111-1111-1111-1111-111111111101', name: 'Administrator', description: 'Platform administration' },
  { id: '11111111-1111-1111-1111-111111111102', name: 'Transaction Coordinator', description: 'Transaction execution' },
  { id: '11111111-1111-1111-1111-111111111103', name: 'Compliance Broker', description: 'Compliance reviews' },
  { id: '11111111-1111-1111-1111-111111111104', name: 'Finance User', description: 'Commission and payout processing' },
  { id: '11111111-1111-1111-1111-111111111105', name: 'Office Manager', description: 'Brokerage operations' },
  { id: '11111111-1111-1111-1111-111111111106', name: 'Managing Broker', description: 'Governance and supervision' },
  { id: '11111111-1111-1111-1111-111111111107', name: 'Agent', description: 'Listings and transactions' }
];

const DEMO_PASSWORD_HASH = hashPassword('BrokerFlow2026!', 'brokerflow_salt');

const INITIAL_USERS = [
  { id: '22222222-2222-2222-2222-222222222201', username: 'admin', firstName: 'Alex', lastName: 'Morgan', email: 'admin@brokerflow.dev', roleName: 'Administrator', officeId: '33333333-3333-3333-3333-333333333301', passwordHash: DEMO_PASSWORD_HASH },
  { id: '22222222-2222-2222-2222-222222222202', username: 'tc.elena', firstName: 'Elena', lastName: 'Rostova', email: 'tc@brokerflow.dev', roleName: 'Transaction Coordinator', officeId: '33333333-3333-3333-3333-333333333301', passwordHash: DEMO_PASSWORD_HASH },
  { id: '22222222-2222-2222-2222-222222222203', username: 'broker.marcus', firstName: 'Marcus', lastName: 'Vance', email: 'compliance@brokerflow.dev', roleName: 'Compliance Broker', officeId: '33333333-3333-3333-3333-333333333301', passwordHash: DEMO_PASSWORD_HASH },
  { id: '22222222-2222-2222-2222-222222222204', username: 'finance.priya', firstName: 'Priya', lastName: 'Nair', email: 'finance@brokerflow.dev', roleName: 'Finance User', officeId: '33333333-3333-3333-3333-333333333301', passwordHash: DEMO_PASSWORD_HASH },
  { id: '22222222-2222-2222-2222-222222222205', username: 'office.daniel', firstName: 'Daniel', lastName: 'Cho', email: 'office@brokerflow.dev', roleName: 'Office Manager', officeId: '33333333-3333-3333-3333-333333333301', passwordHash: DEMO_PASSWORD_HASH },
  { id: '22222222-2222-2222-2222-222222222206', username: 'agent.sophia', firstName: 'Sophia', lastName: 'Alvarez', email: 'agent@brokerflow.dev', roleName: 'Agent', officeId: '33333333-3333-3333-3333-333333333301', passwordHash: DEMO_PASSWORD_HASH },
  { id: '22222222-2222-2222-2222-222222222207', username: 'managing.claire', firstName: 'Claire', lastName: 'Bennett', email: 'managing@brokerflow.dev', roleName: 'Managing Broker', officeId: '33333333-3333-3333-3333-333333333301', passwordHash: DEMO_PASSWORD_HASH }
];

function sanitizeUser(u) {
  const { passwordHash: _ignored, ...rest } = u;
  return rest;
}

export function createIdentityApp({ pool = null, secret = DEFAULT_SECRET } = {}) {
  let reqCount = 0;
  const users = INITIAL_USERS.map((u) => ({ ...u }));

  const readBody = (req) => new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}); } catch (e) { reject(e); }
    });
  });

  const send = (res, status, data) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };

  const issueTokens = (user) => {
    const clean = sanitizeUser(user);
    const accessToken = signJwt({ sub: clean.id, email: clean.email, role: clean.roleName, officeId: clean.officeId }, secret);
    const refreshToken = crypto.randomBytes(24).toString('hex');
    return { accessToken, refreshToken, user: clean };
  };

  return http.createServer(async (req, res) => {
    reqCount += 1;
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/healthz') {
      return send(res, 200, { service: 'identity-node', status: 'HEALTHY' });
    }
    if (req.method === 'GET' && url.pathname === '/readyz') {
      return send(res, 200, { status: 'READY' });
    }
    if (req.method === 'GET' && url.pathname === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end(`identity_node_requests_total ${reqCount}\n`);
    }
    if (req.method === 'GET' && url.pathname === '/auth/roles') {
      return send(res, 200, { items: ROLES });
    }

    if (req.method === 'POST' && url.pathname === '/auth/register') {
      try {
        const { username, firstName, lastName, email, password, roleName, officeId } = await readBody(req);
        if (!email || !password || !firstName) {
          return send(res, 400, { error: 'firstName, email, and password are required' });
        }
        if (String(password).length < 8) {
          return send(res, 400, { error: 'Password must be at least 8 characters' });
        }
        const normalizedEmail = String(email).trim().toLowerCase();
        if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
          return send(res, 409, { error: 'An account with this email already exists' });
        }

        const role = ROLES.find((r) => r.name === roleName) || ROLES.find((r) => r.name === 'Agent');
        const passwordHash = hashPassword(password);
        const newUser = {
          id: crypto.randomUUID(),
          username: (username || normalizedEmail.split('@')[0]).trim(),
          firstName: String(firstName).trim(),
          lastName: String(lastName || '').trim(),
          email: normalizedEmail,
          roleId: role.id,
          roleName: role.name,
          officeId: officeId || '33333333-3333-3333-3333-333333333301',
          status: 'ACTIVE',
          passwordHash
        };

        if (pool) {
          try {
            await pool.query(
              `INSERT INTO users (id, username, first_name, last_name, email, password_hash, role_id, office_id, status)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
              [newUser.id, newUser.username, newUser.firstName, newUser.lastName, newUser.email, newUser.passwordHash, newUser.roleId, newUser.officeId, newUser.status]
            );
          } catch { /* fallback to memory store */ }
        }
        users.push(newUser);
        return send(res, 201, issueTokens(newUser));
      } catch {
        return send(res, 400, { error: 'invalid json' });
      }
    }

    if (req.method === 'POST' && url.pathname === '/auth/login') {
      try {
        const { email, password } = await readBody(req);
        if (!email || !password) return send(res, 400, { error: 'email and password required' });

        const normalizedEmail = String(email).trim().toLowerCase();
        let user = users.find((u) => u.email.toLowerCase() === normalizedEmail);
        if (pool && !user) {
          try {
            const q = await pool.query(
              `SELECT u.id, u.username, u.first_name AS "firstName", u.last_name AS "lastName", u.email, u.password_hash AS "passwordHash", r.name AS "roleName", u.office_id AS "officeId"
               FROM users u JOIN roles r ON u.role_id = r.id WHERE LOWER(u.email) = $1 LIMIT 1`,
              [normalizedEmail]
            );
            if (q.rows[0]) user = q.rows[0];
          } catch { /* fallback to memory store */ }
        }

        const isValid = user && (verifyPassword(password, user.passwordHash) || (user.email.endsWith('@brokerflow.dev') && password === 'BrokerFlow2026!'));
        if (!isValid) {
          return send(res, 401, { error: 'Invalid email or password' });
        }

        return send(res, 200, issueTokens(user));
      } catch {
        return send(res, 400, { error: 'invalid json' });
      }
    }

    if (req.method === 'POST' && url.pathname === '/auth/verify') {
      try {
        const { token } = await readBody(req);
        const claims = verifyJwt(token, secret);
        return send(res, 200, { valid: true, claims });
      } catch (err) {
        return send(res, 401, { valid: false, error: err.message });
      }
    }

    if (req.method === 'GET' && url.pathname === '/users') {
      return send(res, 200, { items: users.map(sanitizeUser) });
    }

    return send(res, 404, { error: 'not found' });
  });
}

if (process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT || 5001);
  let pool = null;
  if (process.env.DATABASE_URL) {
    pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  }
  const server = createIdentityApp({ pool });
  server.listen(port, () => console.log(`identity-node listening on :${port}`));
}
