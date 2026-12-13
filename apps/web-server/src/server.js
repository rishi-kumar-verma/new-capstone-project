import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import Koa from 'koa';
import serve from 'koa-static';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = process.env.WEB_DIST_DIR || path.resolve(__dirname, '../../web-hydra/dist');
const GATEWAY_URL = process.env.GATEWAY_URL || 'http://127.0.0.1:8080';

export function createKoaServer({ gatewayUrl = GATEWAY_URL, distDir = DIST_DIR, fetchImpl = fetch } = {}) {
  const app = new Koa();

  app.use(async (ctx, next) => {
    if (ctx.path === '/healthz') {
      ctx.status = 200;
      ctx.body = { service: 'web-server-koa', status: 'HEALTHY', gatewayUrl };
      return;
    }

    if (ctx.path.startsWith('/api/v3')) {
      const chunks = [];
      for await (const c of ctx.req) chunks.push(c);
      const bodyBuf = Buffer.concat(chunks);
      try {
        const res = await fetchImpl(`${gatewayUrl}${ctx.originalUrl}`, {
          method: ctx.method,
          headers: {
            'Content-Type': ctx.get('content-type') || 'application/json',
            ...(ctx.get('authorization') ? { Authorization: ctx.get('authorization') } : {}),
            ...(ctx.get('x-correlation-id') ? { 'X-Correlation-Id': ctx.get('x-correlation-id') } : {}),
            ...(ctx.get('idempotency-key') ? { 'Idempotency-Key': ctx.get('idempotency-key') } : {})
          },
          body: ['GET', 'HEAD'].includes(ctx.method) ? undefined : bodyBuf
        });
        ctx.status = res.status;
        ctx.type = res.headers.get('content-type') || 'application/json';
        ctx.body = await res.text();
      } catch (err) {
        ctx.status = 502;
        ctx.body = { error: 'Gateway unreachable from Koa BFF', detail: err.message };
      }
      return;
    }

    await next();
  });

  if (fs.existsSync(distDir)) {
    app.use(serve(distDir));
    app.use(async (ctx) => {
      if (ctx.method === 'GET' && !ctx.path.startsWith('/api')) {
        ctx.type = 'html';
        ctx.body = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
      }
    });
  } else {
    app.use(async (ctx) => {
      ctx.status = 200;
      ctx.body = { message: 'BrokerFlow Koa BFF running. Build apps/web-hydra for SPA assets.' };
    });
  }

  return app;
}

if (process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT || 4000);
  const app = createKoaServer();
  app.listen(port, () => console.log(`web-server (Koa) listening on :${port}`));
}
