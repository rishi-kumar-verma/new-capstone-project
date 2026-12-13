import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createGatewayApp } from '../src/server.js';

function makeToken(payload, secret) {
  const b64 = (v) => Buffer.from(JSON.stringify(v)).toString('base64url');
  const head = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}`;
  const sig = crypto.createHmac('sha256', secret).update(head).digest('base64url');
  return `${head}.${sig}`;
}

test('API Gateway enforces JWT and RBAC permissions', async () => {
  const secret = 'gw-test-secret';
  const app = createGatewayApp({
    secret,
    fetchImpl: async () => new Response(JSON.stringify({ ok: true }), { status: 200 })
  });
  await new Promise((r) => app.listen(0, r));
  const { port } = app.address();

  const noAuth = await fetch(`http://127.0.0.1:${port}/api/v3/transactions`);
  assert.equal(noAuth.status, 401);

  const agentToken = makeToken({ sub: 'u1', role: 'Agent', exp: Math.floor(Date.now() / 1000) + 300 }, secret);
  const forbidden = await fetch(`http://127.0.0.1:${port}/api/v3/payouts/p1/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${agentToken}` }
  });
  assert.equal(forbidden.status, 403);

  const financeToken = makeToken({ sub: 'u2', role: 'Finance User', exp: Math.floor(Date.now() / 1000) + 300 }, secret);
  const allowed = await fetch(`http://127.0.0.1:${port}/api/v3/payouts/p1/approve`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${financeToken}` }
  });
  assert.equal(allowed.status, 200);
  app.close();
});
