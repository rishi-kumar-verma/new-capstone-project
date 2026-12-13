import http from 'node:http';
import crypto from 'node:crypto';
import { hasPermission } from '../../security/rbac.js';

const DEFAULT_SECRET = process.env.JWT_SECRET || 'brokerflow_local_jwt_signing_secret_change_in_prod';

export function verifyJwtToken(token, secret = DEFAULT_SECRET) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Malformed JWT');
  const [headerB64, payloadB64, sigB64] = parts;
  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  if (!crypto.timingSafeEqual(Buffer.from(sigB64), Buffer.from(expected))) {
    throw new Error('Invalid signature');
  }
  const payload = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
  if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
    throw new Error('Token expired');
  }
  return payload;
}

export function resolveRouteTarget(pathname, method, upstreams) {
  if (pathname.startsWith('/api/v3/auth')) {
    return { base: upstreams.identity, path: pathname.replace('/api/v3', ''), public: true };
  }
  if (pathname.startsWith('/api/v3/users')) {
    return { base: upstreams.identity, path: pathname.replace('/api/v3', ''), perm: 'backoffice:read' };
  }
  if (pathname.startsWith('/api/v3/transactions')) {
    return { base: upstreams.transaction, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'transactions:read' : 'transactions:write' };
  }
  if (pathname.startsWith('/api/v3/milestones')) {
    return { base: upstreams.transaction, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'transactions:read' : 'milestones:write' };
  }
  if (pathname.startsWith('/api/v3/documents') || pathname.startsWith('/api/v3/checklists')) {
    return { base: upstreams.compliance, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'documents:read' : 'documents:write' };
  }
  if (pathname.startsWith('/api/v3/reviews')) {
    return { base: upstreams.compliance, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'transactions:read' : 'reviews:write' };
  }
  if (pathname.startsWith('/api/v3/audit-events')) {
    return { base: upstreams.compliance, path: pathname.replace('/api/v3', ''), perm: 'audit:read' };
  }
  if (pathname.startsWith('/api/v3/properties') || pathname.startsWith('/api/v3/listings') || pathname.startsWith('/api/v3/offers')) {
    return { base: upstreams.property, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'properties:read' : 'properties:write' };
  }
  if (pathname.startsWith('/api/v3/tasks') || pathname.startsWith('/api/v3/chaos')) {
    return { base: upstreams.partner, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'partners:read' : 'partners:write' };
  }
  if (pathname.startsWith('/api/v3/plans') || pathname.startsWith('/api/v3/calculations')) {
    return { base: upstreams.commission, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'commissions:read' : 'commissions:write' };
  }
  if (pathname.startsWith('/api/v3/payouts')) {
    const isApprove = pathname.endsWith('/approve');
    return {
      base: upstreams.commission,
      path: pathname.replace('/api/v3', ''),
      perm: isApprove ? 'payouts:approve' : method === 'GET' ? 'commissions:read' : 'commissions:write'
    };
  }
  if (pathname.startsWith('/api/v3/offices') || pathname.startsWith('/api/v3/agents') || pathname.startsWith('/api/v3/licenses')) {
    return { base: upstreams.backoffice, path: pathname.replace('/api/v3', ''), perm: method === 'GET' ? 'backoffice:read' : 'backoffice:write' };
  }
  return null;
}

export function createGatewayApp({ upstreams, secret = DEFAULT_SECRET, fetchImpl = fetch } = {}) {
  const targets = upstreams || {
    identity: process.env.IDENTITY_URL || 'http://127.0.0.1:5001',
    transaction: process.env.TRANSACTION_URL || 'http://127.0.0.1:5002',
    compliance: process.env.COMPLIANCE_URL || 'http://127.0.0.1:5003',
    property: process.env.PROPERTY_URL || 'http://127.0.0.1:5004',
    partner: process.env.PARTNER_URL || 'http://127.0.0.1:5005',
    commission: process.env.COMMISSION_URL || 'http://127.0.0.1:5006',
    backoffice: process.env.BACKOFFICE_URL || 'http://127.0.0.1:5007'
  };
  let reqCount = 0;

  const send = (res, status, data, headers = {}) => {
    res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
    res.end(JSON.stringify(data));
  };

  return http.createServer(async (req, res) => {
    reqCount += 1;
    const correlationId = req.headers['x-correlation-id'] || crypto.randomUUID();
    const experimentBucket = req.headers['x-experiment-bucket'] || 'control';
    const baseHeaders = {
      'X-Correlation-Id': correlationId,
      'X-Experiment-Bucket': experimentBucket,
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Correlation-Id, Idempotency-Key, X-Experiment-Bucket',
      'Access-Control-Allow-Methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS'
    };

    if (req.method === 'OPTIONS') {
      res.writeHead(204, baseHeaders);
      return res.end();
    }

    const url = new URL(req.url, 'http://localhost');
    if (url.pathname === '/healthz') {
      return send(res, 200, { service: 'api-gateway', status: 'HEALTHY', experimentBucket }, baseHeaders);
    }
    if (url.pathname === '/api/v3/health/services') {
      const checks = await Promise.all(
        Object.entries(targets).map(async ([name, base]) => {
          try {
            const r = await fetchImpl(`${base}/healthz`);
            return { service: name, url: base, status: r.ok ? 'HEALTHY' : 'DEGRADED', code: r.status };
          } catch {
            return { service: name, url: base, status: 'OFFLINE', code: 503 };
          }
        })
      );
      return send(res, 200, { items: checks }, baseHeaders);
    }
    if (url.pathname === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'text/plain', ...baseHeaders });
      return res.end(`api_gateway_requests_total ${reqCount}\n`);
    }

    const route = resolveRouteTarget(url.pathname, req.method, targets);
    if (!route) {
      return send(res, 404, { error: 'Unknown APIv3 route', correlationId }, baseHeaders);
    }

    let claims = null;
    if (!route.public) {
      const auth = req.headers.authorization || '';
      const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
      if (!token) {
        return send(res, 401, { error: 'Authorization Bearer token required', correlationId }, baseHeaders);
      }
      try {
        claims = verifyJwtToken(token, secret);
      } catch (err) {
        return send(res, 401, { error: err.message, correlationId }, baseHeaders);
      }
      if (route.perm && !hasPermission(claims.role, route.perm)) {
        return send(res, 403, { error: `Forbidden for role ${claims.role}: missing ${route.perm}`, correlationId }, baseHeaders);
      }
    }

    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const bodyBuf = Buffer.concat(chunks);

    try {
      const upstreamRes = await fetchImpl(`${route.base}${route.path}${url.search}`, {
        method: req.method,
        headers: {
          'Content-Type': req.headers['content-type'] || 'application/json',
          'X-Correlation-Id': correlationId,
          'X-Experiment-Bucket': experimentBucket,
          ...(claims ? { 'X-User-Id': claims.sub, 'X-User-Role': claims.role } : {}),
          ...(req.headers['idempotency-key'] ? { 'Idempotency-Key': req.headers['idempotency-key'] } : {})
        },
        body: ['GET', 'HEAD'].includes(req.method) ? undefined : bodyBuf
      });
      const text = await upstreamRes.text();
      res.writeHead(upstreamRes.status, {
        'Content-Type': upstreamRes.headers.get('content-type') || 'application/json',
        ...baseHeaders
      });
      return res.end(text);
    } catch (err) {
      return send(res, 502, { error: 'Upstream service unreachable', detail: err.message, correlationId }, baseHeaders);
    }
  });
}

if (process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT || 8080);
  createGatewayApp().listen(port, () => console.log(`api-gateway listening on :${port}`));
}
