import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateSplitCents, createCommissionApp } from '../src/server.js';

test('Integer-cent split respects cap remaining and deductions', () => {
  const res = calculateSplitCents(
    72750,
    { brokerageSplit: 20, agentSplit: 80, teamSplit: 0 },
    10000,
    250
  );
  // 20% of 72,750 = 14,550, capped at 10,000 -> agent = 72,750 - 10,000 - 250 = 62,500
  assert.equal(res.brokerageAmount, 10000);
  assert.equal(res.agentAmount, 62500);
  assert.equal(res.deductionAmount, 250);
});

test('Maker-checker prevents self-approval of payout', async () => {
  const app = createCommissionApp();
  await new Promise((r) => app.listen(0, r));
  const { port } = app.address();

  const calcRes = await fetch(`http://127.0.0.1:${port}/calculations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transactionId: 'tx-1', planId: 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1', grossCommission: 50000 })
  });
  const calc = await calcRes.json();

  const payRes = await fetch(`http://127.0.0.1:${port}/payouts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ calculationId: calc.id, requestedBy: 'maker-1' })
  });
  const payout = await payRes.json();

  const selfApprove = await fetch(`http://127.0.0.1:${port}/payouts/${payout.id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approverId: 'maker-1' })
  });
  assert.equal(selfApprove.status, 409);

  const validApprove = await fetch(`http://127.0.0.1:${port}/payouts/${payout.id}/approve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ approverId: 'checker-2' })
  });
  assert.equal(validApprove.status, 200);
  assert.equal((await validApprove.json()).approvalStatus, 'APPROVED');
  app.close();
});
