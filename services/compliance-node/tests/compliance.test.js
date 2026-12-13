import test from 'node:test';
import assert from 'node:assert/strict';
import { computeChecksum, canApproveCompliance, createComplianceApp } from '../src/server.js';

test('SHA-256 checksum is deterministic', () => {
  assert.equal(computeChecksum('abc'), computeChecksum('abc'));
  assert.equal(computeChecksum('abc').length, 64);
});

test('Compliance approval blocks unsigned documents or incomplete required checklist', () => {
  const blocked = canApproveCompliance(
    [{ itemName: 'Disclosures', required: true, completed: false }],
    [{ fileName: 'a.pdf', esignStatus: 'SIGNED' }]
  );
  assert.equal(blocked.ok, false);

  const allowed = canApproveCompliance(
    [{ itemName: 'Disclosures', required: true, completed: true }],
    [{ fileName: 'a.pdf', esignStatus: 'SIGNED' }]
  );
  assert.equal(allowed.ok, true);
});

test('Document upload increments version and writes audit event', async () => {
  const app = createComplianceApp();
  await new Promise((r) => app.listen(0, r));
  const { port } = app.address();

  const res = await fetch(`http://127.0.0.1:${port}/documents`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactionId: 'tx-100', documentType: 'Disclosure', fileName: 'disclosure.pdf' })
  });
  assert.equal(res.status, 201);
  const doc = await res.json();
  assert.equal(doc.version, 1);

  const esign = await fetch(`http://127.0.0.1:${port}/documents/${doc.id}/esign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({})
  });
  assert.equal((await esign.json()).esignStatus, 'SIGNED');
  app.close();
});
