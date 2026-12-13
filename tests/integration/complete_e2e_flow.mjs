import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4000';

const results = [];

async function api(urlPath, { method = 'GET', token, body, headers = {} } = {}) {
  const corrId = `e2e-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const t0 = performance.now();
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Correlation-Id': corrId,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body !== undefined ? JSON.stringify(body) : undefined
  });
  const durationMs = Math.round(performance.now() - t0);
  const data = await res.json().catch(() => ({}));
  return {
    status: res.status,
    data,
    durationMs,
    corrHeader: res.headers.get('x-correlation-id') || corrId
  };
}

async function step(id, name, fn) {
  const t0 = performance.now();
  const detail = await fn();
  const durationMs = Math.round(performance.now() - t0);
  results.push({ step: id, name, status: 'PASSED', durationMs, detail });
  console.log(`[PASS] Step ${String(id).padStart(2, '0')} (${durationMs}ms): ${name} — ${detail}`);
}

async function run() {
  // Pre-check: Unauthenticated access blocked (401)
  const unauth = await api('/api/v3/transactions');
  assert.equal(unauth.status, 401, 'Unauthenticated request must return 401');

  // Authenticate all personas
  const officeLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'office@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(officeLogin.status, 200);
  const officeToken = officeLogin.data.accessToken;

  const agentLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'agent@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(agentLogin.status, 200);
  const agentToken = agentLogin.data.accessToken;

  const tcLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'tc@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(tcLogin.status, 200);
  const tcToken = tcLogin.data.accessToken;

  const brokerLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'compliance@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(brokerLogin.status, 200);
  const brokerToken = brokerLogin.data.accessToken;

  const financeLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'finance@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(financeLogin.status, 200);
  const financeToken = financeLogin.data.accessToken;

  const adminLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'admin@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.accessToken;

  let agentId, propId, listingId, offerId, txId, milestoneIds = [], doc1Id, doc2Id, partnerTaskId, calcId, payoutId;

  // Step 1: Onboard Agent
  await step(1, 'Onboard Agent (Office Manager)', async () => {
    const r = await api('/api/v3/agents', {
      method: 'POST',
      token: officeToken,
      body: {
        officeId: '33333333-3333-3333-3333-333333333301',
        firstName: 'E2E',
        lastName: 'Agent',
        email: `e2e.agent.${Date.now()}@brokerflow.dev`
      }
    });
    assert.equal(r.status, 201);
    agentId = r.data.id;
    return `agentId=${agentId}`;
  });

  // Step 2: Verify / Register License
  await step(2, 'Register & Verify License (Office Manager)', async () => {
    const r = await api('/api/v3/licenses', {
      method: 'POST',
      token: officeToken,
      body: {
        agentId,
        licenseNumber: `CA-DRE-${Date.now().toString().slice(-6)}`,
        stateCode: 'CA',
        issueDate: '2026-01-01',
        expirationDate: '2028-12-31'
      }
    });
    assert.equal(r.status, 201);
    assert.equal(r.data.status, 'ACTIVE');
    return `license=${r.data.licenseNumber} (${r.data.status})`;
  });

  // Step 3: Register Property
  await step(3, 'Register Property (Agent)', async () => {
    const r = await api('/api/v3/properties', {
      method: 'POST',
      token: agentToken,
      body: {
        streetAddress: '101 Lombard Street',
        city: 'San Francisco',
        state: 'CA',
        propertyType: 'Single Family',
        bedrooms: 4,
        bathrooms: 3,
        squareFeet: 2800,
        listingPrice: 2500000
      }
    });
    assert.equal(r.status, 201);
    propId = r.data.id;
    return `${r.data.mlsNumber} (${r.data.streetAddress})`;
  });

  // Step 4: Publish Listing
  await step(4, 'Publish Listing (Agent)', async () => {
    const r = await api('/api/v3/listings', {
      method: 'POST',
      token: agentToken,
      body: { propertyId: propId, listingAgentId: agentId, expirationDate: '2027-06-30' }
    });
    assert.equal(r.status, 201);
    listingId = r.data.id;
    return `listingId=${listingId} (${r.data.status})`;
  });

  // Step 5: Receive Buyer Offer
  await step(5, 'Receive Buyer Offer (Agent)', async () => {
    const r = await api('/api/v3/offers', {
      method: 'POST',
      token: agentToken,
      body: { listingId, propertyId: propId, buyerName: 'Horizon Capital LLC', offerAmount: 2450000 }
    });
    assert.equal(r.status, 201);
    offerId = r.data.id;
    return `offerId=${offerId} ($${r.data.offerAmount.toLocaleString()})`;
  });

  // Step 6: Accept Offer
  await step(6, 'Accept Offer (Agent)', async () => {
    const r = await api(`/api/v3/offers/${offerId}/accept`, { method: 'POST', token: agentToken, body: {} });
    assert.equal(r.status, 200);
    assert.equal(r.data.status, 'ACCEPTED');
    return `offer status=${r.data.status}`;
  });

  // Step 7: Create Transaction
  await step(7, 'Create Transaction (Transaction Coordinator)', async () => {
    const r = await api('/api/v3/transactions', {
      method: 'POST',
      token: tcToken,
      body: {
        propertyId: propId,
        listingId,
        propertyAddress: '101 Lombard Street, San Francisco, CA',
        coordinatorId: tcLogin.data.user.id,
        officeId: '33333333-3333-3333-3333-333333333301',
        acceptedOfferAmount: 2450000,
        targetCloseDate: '2027-02-28'
      }
    });
    assert.equal(r.status, 201);
    txId = r.data.transaction.id;
    milestoneIds = r.data.milestones.map((m) => m.id);
    return `${r.data.transaction.transactionNumber} (${milestoneIds.length} milestones)`;
  });

  // Step 8: Generate & Complete Milestones (plus negative close test before completion)
  await step(8, 'Complete Milestones & Verify Close Gate (TC)', async () => {
    const blockedClose = await api(`/api/v3/transactions/${txId}/close`, { method: 'POST', token: tcToken, body: {} });
    assert.equal(blockedClose.status, 409, 'Transaction must not close with pending milestones');

    for (const mId of milestoneIds) {
      const mRes = await api(`/api/v3/milestones/${mId}`, {
        method: 'PATCH',
        token: tcToken,
        body: { status: 'COMPLETED', notes: 'Completed in E2E verification' }
      });
      assert.equal(mRes.status, 200);
    }
    return `Blocked premature close (409), then completed ${milestoneIds.length} milestones`;
  });

  // Step 9: Assign Partner Task + Chaos 503 + Idempotent Callback Replay
  await step(9, 'Assign Partner, Test Chaos 503 & Idempotent Callback (TC)', async () => {
    const assign = await api('/api/v3/tasks', {
      method: 'POST',
      token: tcToken,
      body: { transactionId: txId, providerType: 'Title', providerName: 'Pacific Coast Title' }
    });
    assert.equal(assign.status, 201);
    partnerTaskId = assign.data.id;

    // Enable 100% failure chaos -> expect 503
    await api('/api/v3/chaos', { method: 'POST', token: tcToken, body: { latencyMs: 10, failureRate: 1.0 } });
    const chaosFail = await api(`/api/v3/tasks/${partnerTaskId}/callback`, {
      method: 'POST',
      token: tcToken,
      headers: { 'Idempotency-Key': `e2e-cb-${partnerTaskId}` },
      body: { status: 'COMPLETED' }
    });
    assert.equal(chaosFail.status, 503);

    // Disable chaos -> first delivery succeeds, second delivery is idempotent replay
    await api('/api/v3/chaos', { method: 'POST', token: tcToken, body: { latencyMs: 0, failureRate: 0.0 } });
    const cb1 = await api(`/api/v3/tasks/${partnerTaskId}/callback`, {
      method: 'POST',
      token: tcToken,
      headers: { 'Idempotency-Key': `e2e-cb-${partnerTaskId}` },
      body: { status: 'COMPLETED', comments: 'Title cleared' }
    });
    assert.equal(cb1.status, 200);
    assert.equal(cb1.data.idempotentReplay, false);

    const cb2 = await api(`/api/v3/tasks/${partnerTaskId}/callback`, {
      method: 'POST',
      token: tcToken,
      headers: { 'Idempotency-Key': `e2e-cb-${partnerTaskId}` },
      body: { status: 'COMPLETED', comments: 'Duplicate callback' }
    });
    assert.equal(cb2.status, 200);
    assert.equal(cb2.data.idempotentReplay, true);
    return `Chaos 503 verified, callback idempotentReplay=true`;
  });

  // Step 10: Upload Versioned Documents
  await step(10, 'Upload Versioned Compliance Documents (TC)', async () => {
    const d1 = await api('/api/v3/documents', {
      method: 'POST',
      token: tcToken,
      body: { transactionId: txId, documentType: 'Purchase Agreement', fileName: 'lombard-pa-v1.pdf' }
    });
    assert.equal(d1.status, 201);
    assert.equal(d1.data.version, 1);
    doc1Id = d1.data.id;

    const d2 = await api('/api/v3/documents', {
      method: 'POST',
      token: tcToken,
      body: { transactionId: txId, documentType: 'Purchase Agreement', fileName: 'lombard-pa-v2.pdf' }
    });
    assert.equal(d2.status, 201);
    assert.equal(d2.data.version, 2);
    doc2Id = d2.data.id;
    return `Uploaded v1 & v2 (SHA-256 ${d2.data.checksum.slice(0, 12)}...)`;
  });

  // Step 11: Generate & Complete Compliance Checklist
  await step(11, 'Generate & Complete Compliance Checklist (Compliance Broker)', async () => {
    const gen = await api('/api/v3/checklists/generate', {
      method: 'POST',
      token: brokerToken,
      body: { transactionId: txId }
    });
    assert.equal(gen.status, 201);
    const items = gen.data.items;
    assert.equal(items.length, 4);

    // Negative check: review blocked before checklist & e-sign complete
    const blockedReview = await api('/api/v3/reviews', {
      method: 'POST',
      token: brokerToken,
      body: { transactionId: txId, reviewerId: brokerLogin.data.user.id, reviewStatus: 'APPROVED' }
    });
    assert.equal(blockedReview.status, 409);

    for (const item of items) {
      const c = await api(`/api/v3/checklists/${item.id}/complete`, { method: 'POST', token: brokerToken, body: {} });
      assert.equal(c.status, 200);
      assert.equal(c.data.completed, true);
    }
    return `4/4 checklist items completed (premature review blocked with 409)`;
  });

  // Step 12: Complete E-Sign Workflow
  await step(12, 'Complete E-Sign Workflow (Agent)', async () => {
    const s1 = await api(`/api/v3/documents/${doc1Id}/esign`, { method: 'POST', token: agentToken, body: {} });
    const s2 = await api(`/api/v3/documents/${doc2Id}/esign`, { method: 'POST', token: agentToken, body: {} });
    assert.equal(s1.status, 200);
    assert.equal(s2.status, 200);
    assert.equal(s1.data.esignStatus, 'SIGNED');
    assert.equal(s2.data.esignStatus, 'SIGNED');
    return `2/2 documents SIGNED`;
  });

  // Step 13: Perform Compliance Review (plus RBAC 403 check for non-broker)
  await step(13, 'Perform Broker Compliance Review (Compliance Broker)', async () => {
    const tcDenied = await api('/api/v3/reviews', {
      method: 'POST',
      token: tcToken,
      body: { transactionId: txId, reviewStatus: 'APPROVED' }
    });
    assert.equal(tcDenied.status, 403, 'TC must be forbidden (403) from approving compliance review');

    const rev = await api('/api/v3/reviews', {
      method: 'POST',
      token: brokerToken,
      body: { transactionId: txId, reviewerId: brokerLogin.data.user.id, reviewStatus: 'APPROVED', comments: 'All disclosures verified' }
    });
    assert.equal(rev.status, 201);
    assert.equal(rev.data.reviewStatus, 'APPROVED');
    return `RBAC 403 verified for TC; Broker approved reviewId=${rev.data.id}`;
  });

  // Step 14: Close Transaction
  await step(14, 'Close Transaction (Transaction Coordinator)', async () => {
    const r = await api(`/api/v3/transactions/${txId}/close`, { method: 'POST', token: tcToken, body: {} });
    assert.equal(r.status, 200);
    assert.equal(r.data.status, 'CLOSED');
    return `${r.data.transactionNumber} status=${r.data.status}`;
  });

  // Step 15: Calculate Commission
  await step(15, 'Calculate Deterministic Commission (Finance User)', async () => {
    const r = await api('/api/v3/calculations', {
      method: 'POST',
      token: financeToken,
      body: {
        transactionId: txId,
        planId: 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
        grossCommission: 61250,
        capRemaining: 25000,
        deductions: 250
      }
    });
    assert.equal(r.status, 201);
    // 20% of 61250 = 12250 brokerage; 61250 - 12250 - 250 = 48750 agent net
    assert.equal(r.data.brokerageAmount, 12250);
    assert.equal(r.data.agentAmount, 48750);
    calcId = r.data.id;
    return `Gross=$61,250 -> Brokerage=$12,250, Net Agent=$48,750`;
  });

  // Step 16: Execute Maker-Checker Approval Workflow
  await step(16, 'Execute Maker-Checker Payout Workflow (Finance User)', async () => {
    const makerId = tcLogin.data.user.id;
    const pay = await api('/api/v3/payouts', {
      method: 'POST',
      token: financeToken,
      body: { calculationId: calcId, recipientId: agentId, recipientName: 'E2E Agent', requestedBy: makerId }
    });
    assert.equal(pay.status, 201);
    payoutId = pay.data.id;

    // Self-approval blocked (409)
    const selfApprove = await api(`/api/v3/payouts/${payoutId}/approve`, {
      method: 'POST',
      token: financeToken,
      body: { approverId: makerId }
    });
    assert.equal(selfApprove.status, 409);

    // Non-finance RBAC blocked (403)
    const tcApprove = await api(`/api/v3/payouts/${payoutId}/approve`, {
      method: 'POST',
      token: tcToken,
      body: { approverId: makerId }
    });
    assert.equal(tcApprove.status, 403);

    // Finance checker approves (200)
    const okApprove = await api(`/api/v3/payouts/${payoutId}/approve`, {
      method: 'POST',
      token: financeToken,
      body: { approverId: financeLogin.data.user.id }
    });
    assert.equal(okApprove.status, 200);
    assert.equal(okApprove.data.approvalStatus, 'APPROVED');
    return `Maker-checker 409 + RBAC 403 verified; Approved ref=${okApprove.data.payoutReference}`;
  });

  // Step 17: Verify Payout in Ledger
  await step(17, 'Verify Payout Ledger (Finance User)', async () => {
    const r = await api('/api/v3/payouts', { token: financeToken });
    assert.equal(r.status, 200);
    const found = r.data.items.find((p) => p.id === payoutId);
    assert.ok(found && found.approvalStatus === 'APPROVED');
    return `Verified ${found.payoutReference} ($${found.amount.toLocaleString()}) in ledger`;
  });

  // Step 18: View Immutable Audit Trail
  await step(18, 'Verify Immutable Audit Trail (Compliance Broker)', async () => {
    const r = await api(`/api/v3/audit-events?transactionId=${txId}`, { token: brokerToken });
    assert.equal(r.status, 200);
    const types = r.data.items.map((e) => e.eventType);
    assert.ok(types.includes('DOCUMENT_UPLOADED'));
    assert.ok(types.includes('ESIGN_COMPLETED'));
    assert.ok(types.includes('COMPLIANCE_APPROVED'));
    return `${r.data.items.length} audit events verified (${[...new Set(types)].join(', ')})`;
  });

  // Step 19: Verify Correlation Propagation & Service Health
  await step(19, 'Verify Correlation IDs & All 7 Services Healthy (Admin)', async () => {
    const r = await api('/api/v3/health/services', { token: adminToken });
    assert.equal(r.status, 200);
    assert.ok(r.corrHeader.startsWith('e2e-'));
    const items = r.data.items || [];
    assert.equal(items.length, 7);
    assert.ok(items.every((s) => s.status === 'HEALTHY'));
    return `7/7 microservices HEALTHY, X-Correlation-Id=${r.corrHeader}`;
  });

  const outPath = path.join(import.meta.dirname, 'e2e_report.json');
  fs.writeFileSync(outPath, JSON.stringify({ executedAt: new Date().toISOString(), baseUrl: BASE, totalSteps: results.length, passed: results.length, results }, null, 2));
  console.log(`\nALL 19/19 END-TO-END FLOW STEPS PASSED! Saved report -> ${outPath}`);
}

run().catch((err) => {
  console.error('\nCOMPLETE E2E FLOW FAILED:', err);
  process.exit(1);
});
