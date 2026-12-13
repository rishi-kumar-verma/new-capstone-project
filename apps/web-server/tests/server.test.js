import test from 'node:test';
import assert from 'node:assert/strict';
import { createKoaServer } from '../src/server.js';

test('Koa BFF healthz and APIv3 proxy', async () => {
  const app = createKoaServer({
    gatewayUrl: 'http://mock-gateway:8080',
    distDir: '/non-existent-dist',
    fetchImpl: async (url) => new Response(JSON.stringify({ proxiedTo: url }), { status: 200 })
  });
  const server = app.listen(0);
  const { port } = server.address();

  const h = await fetch(`http://127.0.0.1:${port}/healthz`);
  assert.equal(h.status, 200);

  const api = await fetch(`http://127.0.0.1:${port}/api/v3/transactions`);
  assert.equal(api.status, 200);
  const json = await api.json();
  assert.equal(json.proxiedTo, 'http://mock-gateway:8080/api/v3/transactions');
  server.close();
});
