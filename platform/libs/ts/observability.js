import crypto from 'node:crypto';

export function ensureCorrelationId(req, res) {
  const cid = req.headers['x-correlation-id'] || crypto.randomUUID();
  res?.setHeader?.('X-Correlation-Id', cid);
  return cid;
}

export function logStructured(service, event, correlationId, extra = {}) {
  console.log(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      service,
      event,
      correlationId: correlationId || crypto.randomUUID(),
      ...extra
    })
  );
}

