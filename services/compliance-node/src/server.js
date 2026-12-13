import http from 'node:http';
import crypto from 'node:crypto';
import pg from 'pg';

export function computeChecksum(content) {
  return crypto.createHash('sha256').update(String(content)).digest('hex');
}

export function canApproveCompliance(checklistItems, documents) {
  const incomplete = checklistItems.filter((i) => i.required && !i.completed);
  if (incomplete.length > 0) {
    return { ok: false, reason: `Required checklist items incomplete: ${incomplete.map((i) => i.itemName).join(', ')}` };
  }
  const unsigned = documents.filter((d) => d.esignStatus !== 'SIGNED');
  if (unsigned.length > 0) {
    return { ok: false, reason: `Documents awaiting e-signature: ${unsigned.map((d) => d.fileName).join(', ')}` };
  }
  return { ok: true };
}

export function createComplianceApp({ pool = null } = {}) {
  let reqCount = 0;
  const documents = [];
  const checklists = [];
  const reviews = [];
  const auditEvents = [];

  const seedTx = '99999999-9999-9999-9999-999999999901';
  documents.push({
    id: 'ddddddd1-dddd-dddd-dddd-ddddddddddd1',
    transactionId: seedTx,
    documentType: 'Purchase Agreement',
    version: 1,
    fileName: 'purchase-agreement-v1.pdf',
    checksum: computeChecksum('purchase-agreement-v1.pdf'),
    storagePath: 's3://brokerflow-documents/tx-2026-0001/purchase-agreement-v1.pdf',
    uploadedBy: '22222222-2222-2222-2222-222222222202',
    esignStatus: 'SIGNED',
    createdAt: new Date().toISOString()
  });
  checklists.push(
    { id: 'ccccccc1-cccc-cccc-cccc-ccccccccccc1', transactionId: seedTx, itemName: 'Executed Purchase Agreement', required: true, completed: true, completedAt: new Date().toISOString() },
    { id: 'ccccccc1-cccc-cccc-cccc-ccccccccccc2', transactionId: seedTx, itemName: 'Seller Property Disclosures', required: true, completed: false, completedAt: null }
  );
  auditEvents.push({
    id: crypto.randomUUID(),
    transactionId: seedTx,
    actorId: '22222222-2222-2222-2222-222222222202',
    eventType: 'DOCUMENT_UPLOADED',
    details: { fileName: 'purchase-agreement-v1.pdf', version: 1 },
    createdAt: new Date().toISOString()
  });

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

  const recordAudit = async (ev) => {
    auditEvents.unshift(ev);
    if (pool) {
      try {
        await pool.query(
          `INSERT INTO audit_events (id, transaction_id, actor_id, event_type, details) VALUES ($1,$2,NULLIF($3,'')::uuid,$4,$5)`,
          [ev.id, ev.transactionId, ev.actorId || '', ev.eventType, JSON.stringify(ev.details)]
        );
      } catch { /* fallback */ }
    }
  };

  return http.createServer(async (req, res) => {
    reqCount += 1;
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/healthz') {
      return send(res, 200, { service: 'compliance-node', status: 'HEALTHY' });
    }
    if (req.method === 'GET' && url.pathname === '/readyz') {
      return send(res, 200, { status: 'READY' });
    }
    if (req.method === 'GET' && url.pathname === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end(`compliance_node_requests_total ${reqCount}\n`);
    }

    if (req.method === 'GET' && url.pathname === '/documents') {
      const txId = url.searchParams.get('transactionId');
      const items = txId ? documents.filter((d) => d.transactionId === txId) : documents;
      return send(res, 200, { items });
    }

    if (req.method === 'POST' && url.pathname === '/documents') {
      const body = await readBody(req);
      const existing = documents.filter((d) => d.transactionId === body.transactionId && d.documentType === body.documentType);
      const version = existing.length + 1;
      const doc = {
        id: crypto.randomUUID(),
        transactionId: body.transactionId,
        documentType: body.documentType || 'Disclosure',
        version,
        fileName: body.fileName || `doc-v${version}.pdf`,
        checksum: body.checksum || computeChecksum(`${body.transactionId}-${body.fileName}-${version}`),
        storagePath: `s3://brokerflow-documents/${body.transactionId}/${body.fileName || `doc-v${version}.pdf`}`,
        uploadedBy: body.uploadedBy || '22222222-2222-2222-2222-222222222202',
        esignStatus: 'PENDING',
        createdAt: new Date().toISOString()
      };
      documents.push(doc);
      if (pool) {
        try {
          await pool.query(
            `INSERT INTO documents (id, transaction_id, document_type, version, file_name, checksum, storage_path, uploaded_by, esign_status) VALUES ($1,$2,$3,$4,$5,$6,$7,NULLIF($8,'')::uuid,$9)`,
            [doc.id, doc.transactionId, doc.documentType, doc.version, doc.fileName, doc.checksum, doc.storagePath, doc.uploadedBy, doc.esignStatus]
          );
        } catch { /* fallback */ }
      }
      await recordAudit({
        id: crypto.randomUUID(),
        transactionId: doc.transactionId,
        actorId: doc.uploadedBy,
        eventType: 'DOCUMENT_UPLOADED',
        details: { documentId: doc.id, documentType: doc.documentType, version: doc.version, checksum: doc.checksum },
        createdAt: new Date().toISOString()
      });
      return send(res, 201, doc);
    }

    const esignMatch = url.pathname.match(/^\/documents\/([^/]+)\/esign$/);
    if (req.method === 'POST' && esignMatch) {
      const doc = documents.find((d) => d.id === esignMatch[1]);
      if (!doc) return send(res, 404, { error: 'document not found' });
      const body = await readBody(req);
      if (body.simulateFailure) {
        doc.esignStatus = 'DECLINED';
        return send(res, 502, { error: 'simulated e-sign provider failure', document: doc });
      }
      doc.esignStatus = 'SIGNED';
      await recordAudit({
        id: crypto.randomUUID(),
        transactionId: doc.transactionId,
        actorId: body.actorId || doc.uploadedBy,
        eventType: 'ESIGN_COMPLETED',
        details: { documentId: doc.id, fileName: doc.fileName },
        createdAt: new Date().toISOString()
      });
      return send(res, 200, doc);
    }

    if (req.method === 'GET' && url.pathname === '/checklists') {
      const txId = url.searchParams.get('transactionId');
      return send(res, 200, { items: txId ? checklists.filter((c) => c.transactionId === txId) : checklists });
    }

    if (req.method === 'POST' && url.pathname === '/checklists/generate') {
      const { transactionId } = await readBody(req);
      const defaults = ['Executed Purchase Agreement', 'Seller Property Disclosures', 'Natural Hazard Disclosure', 'Agency Confirmation'];
      const created = defaults.map((itemName) => ({
        id: crypto.randomUUID(),
        transactionId,
        itemName,
        required: true,
        completed: false,
        completedAt: null
      }));
      checklists.push(...created);
      return send(res, 201, { items: created });
    }

    const checkMatch = url.pathname.match(/^\/checklists\/([^/]+)\/complete$/);
    if (req.method === 'POST' && checkMatch) {
      const item = checklists.find((c) => c.id === checkMatch[1]);
      if (!item) return send(res, 404, { error: 'checklist item not found' });
      item.completed = true;
      item.completedAt = new Date().toISOString();
      return send(res, 200, item);
    }

    if (req.method === 'GET' && url.pathname === '/reviews') {
      const txId = url.searchParams.get('transactionId');
      return send(res, 200, { items: txId ? reviews.filter((r) => r.transactionId === txId) : reviews });
    }

    if (req.method === 'POST' && url.pathname === '/reviews') {
      const body = await readBody(req);
      const txDocs = documents.filter((d) => d.transactionId === body.transactionId);
      const txChecks = checklists.filter((c) => c.transactionId === body.transactionId);
      if (body.reviewStatus === 'APPROVED') {
        const check = canApproveCompliance(txChecks, txDocs);
        if (!check.ok) return send(res, 409, { error: check.reason });
      }
      const review = {
        id: crypto.randomUUID(),
        transactionId: body.transactionId,
        reviewerId: body.reviewerId || '22222222-2222-2222-2222-222222222203',
        reviewStatus: body.reviewStatus || 'APPROVED',
        comments: body.comments || '',
        reviewedAt: new Date().toISOString()
      };
      reviews.push(review);
      await recordAudit({
        id: crypto.randomUUID(),
        transactionId: review.transactionId,
        actorId: review.reviewerId,
        eventType: `COMPLIANCE_${review.reviewStatus}`,
        details: { reviewId: review.id, comments: review.comments },
        createdAt: new Date().toISOString()
      });
      return send(res, 201, review);
    }

    if (req.method === 'GET' && url.pathname === '/audit-events') {
      const txId = url.searchParams.get('transactionId');
      return send(res, 200, { items: txId ? auditEvents.filter((a) => a.transactionId === txId) : auditEvents });
    }

    return send(res, 404, { error: 'not found' });
  });
}

if (process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT || 5003);
  const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL }) : null;
  createComplianceApp({ pool }).listen(port, () => console.log(`compliance-node listening on :${port}`));
}
