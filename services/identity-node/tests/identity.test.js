import test from 'node:test';
import assert from 'node:assert/strict';
import { signJwt, verifyJwt } from '../src/jwt.js';
import { createIdentityApp } from '../src/server.js';

test('JWT sign and verify roundtrip', () => {
  const token = signJwt({ sub: 'user-1', role: 'Compliance Broker' }, 'test-secret', 60);
  const claims = verifyJwt(token, 'test-secret');
  assert.equal(claims.sub, 'user-1');
  assert.equal(claims.role, 'Compliance Broker');
});

test('Identity login succeeds for demo coordinator', async () => {
  const server = createIdentityApp();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const res = await fetch(`http://127.0.0.1:${port}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'tc@brokerflow.dev', password: 'BrokerFlow2026!' })
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.accessToken);
  assert.equal(data.user.roleName, 'Transaction Coordinator');
  server.close();
});

test('Identity register creates new user with hashed password and allows subsequent login', async () => {
  const server = createIdentityApp();
  await new Promise((resolve) => server.listen(0, resolve));
  const { port } = server.address();

  const regRes = await fetch(`http://127.0.0.1:${port}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      firstName: 'Nina',
      lastName: 'Kapoor',
      email: 'nina.kapoor@example.com',
      password: 'SecurePassword99',
      roleName: 'Finance User'
    })
  });
  assert.equal(regRes.status, 201);
  const regData = await regRes.json();
  assert.ok(regData.accessToken);
  assert.equal(regData.user.roleName, 'Finance User');

  const loginRes = await fetch(`http://127.0.0.1:${port}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'nina.kapoor@example.com', password: 'SecurePassword99' })
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.equal(loginData.user.email, 'nina.kapoor@example.com');
  server.close();
});
