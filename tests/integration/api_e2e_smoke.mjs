import assert from 'node:assert/strict';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4000';

async function api(path, { method = 'GET', token, body, headers = {} } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function run() {
  // 1. Register a brand-new Finance User
  const uniqueEmail = `finance.${Date.now()}@brokerflow.dev`;
  const reg = await api('/api/v3/auth/register', {
    method: 'POST',
    body: {
      firstName: 'Jordan',
      lastName: 'Lee',
      email: uniqueEmail,
      password: 'Password123!',
      roleName: 'Finance User'
    }
  });
  assert.equal(reg.status, 201, `Expected 201 register, got ${reg.status}`);
  const finToken = reg.data.accessToken;

  // 2. Login as Transaction Coordinator & Administrator
  const tcLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'tc@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(tcLogin.status, 200);
  const tcToken = tcLogin.data.accessToken;

  const adminLogin = await api('/api/v3/auth/login', {
    method: 'POST',
    body: { email: 'admin@brokerflow.dev', password: 'BrokerFlow2026!' }
  });
  assert.equal(adminLogin.status, 200);
  const adminToken = adminLogin.data.accessToken;

  // 3. Check all 7 microservices healthy via Gateway
  const health = await api('/api/v3/health/services', { token: adminToken });
  assert.equal(health.status, 200);
  const unhealthy = (health.data.items || []).filter((s) => s.status !== 'HEALTHY');
  assert.equal(unhealthy.length, 0, `Unhealthy services: ${JSON.stringify(unhealthy)}`);

  // 4. TC creates transaction -> milestones created
  const txRes = await api('/api/v3/transactions', {
    method: 'POST',
    token: tcToken,
    body: {
      propertyAddress: '900 Pine St, San Francisco, CA',
      acceptedOfferAmount: 2100000,
      targetCloseDate: '2027-03-01'
    }
  });
  assert.equal(txRes.status, 201);
  const txId = txRes.data.transaction.id;

  // 5. TC uploads doc and simulates e-sign
  const docRes = await api('/api/v3/documents', {
    method: 'POST',
    token: tcToken,
    body: { transactionId: txId, documentType: 'Disclosure', fileName: 'pine-disclosure.pdf' }
  });
  assert.equal(docRes.status, 201);
  const signRes = await api(`/api/v3/documents/${docRes.data.id}/esign`, {
    method: 'POST',
    token: tcToken,
    body: {}
  });
  assert.equal(signRes.status, 200);
  assert.equal(signRes.data.esignStatus, 'SIGNED');

  // 6. RBAC check: TC cannot approve payouts (403), Finance User CAN (200)
  const calcRes = await api('/api/v3/calculations', {
    method: 'POST',
    token: finToken,
    body: { transactionId: txId, planId: 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1', grossCommission: 52500 }
  });
  assert.equal(calcRes.status, 201);

  const payRes = await api('/api/v3/payouts', {
    method: 'POST',
    token: finToken,
    body: { calculationId: calcRes.data.id, requestedBy: tcLogin.data.user.id }
  });
  assert.equal(payRes.status, 201);

  const tcForbidden = await api(`/api/v3/payouts/${payRes.data.id}/approve`, {
    method: 'POST',
    token: tcToken,
    body: { approverId: tcLogin.data.user.id }
  });
  assert.equal(tcForbidden.status, 403);

  const finApprove = await api(`/api/v3/payouts/${payRes.data.id}/approve`, {
    method: 'POST',
    token: finToken,
    body: { approverId: reg.data.user.id }
  });
  assert.equal(finApprove.status, 200);
  assert.equal(finApprove.data.approvalStatus, 'APPROVED');

  console.log('E2E Live API Integration Smoke Test PASSED across all 7 microservices!');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
