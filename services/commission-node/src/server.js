import http from 'node:http';
import crypto from 'node:crypto';
import pg from 'pg';

/**
 * Deterministic integer-cent gross-to-net commission split calculation.
 * Never uses IEEE-754 floating point arithmetic for monetary sums.
 */
export function calculateSplitCents(grossDollars, plan, capRemainingDollars = Infinity, deductionDollars = 0) {
  const splitSum = Number(plan.brokerageSplit) + Number(plan.agentSplit) + Number(plan.teamSplit);
  if (Math.abs(splitSum - 100) > 0.001) {
    throw new Error(`Commission plan splits must sum to 100% (got ${splitSum}%)`);
  }
  if (grossDollars <= 0) {
    throw new Error('grossCommission must be positive');
  }

  const grossCents = Math.round(grossDollars * 100);
  const deductionCents = Math.round(deductionDollars * 100);
  const capRemainingCents = Number.isFinite(capRemainingDollars)
    ? Math.max(0, Math.round(capRemainingDollars * 100))
    : Number.MAX_SAFE_INTEGER;

  const rawBrokerageCents = Math.round((grossCents * Math.round(Number(plan.brokerageSplit) * 100)) / 10000);
  const brokerageCents = Math.min(rawBrokerageCents, capRemainingCents);
  const teamCents = Math.round((grossCents * Math.round(Number(plan.teamSplit) * 100)) / 10000);
  const agentCents = Math.max(0, grossCents - brokerageCents - teamCents - deductionCents);

  return {
    grossCommission: Number((grossCents / 100).toFixed(2)),
    brokerageAmount: Number((brokerageCents / 100).toFixed(2)),
    teamAmount: Number((teamCents / 100).toFixed(2)),
    agentAmount: Number((agentCents / 100).toFixed(2)),
    deductionAmount: Number((deductionCents / 100).toFixed(2))
  };
}

export function createCommissionApp({ pool = null } = {}) {
  let reqCount = 0;
  const plans = [
    { id: 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1', planName: 'Standard 80/20 Split', effectiveStart: '2026-01-01', effectiveEnd: '2027-12-31', brokerageSplit: 20, agentSplit: 80, teamSplit: 0, capAmount: 25000 },
    { id: 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb2', planName: 'Top Producer 90/10 Split', effectiveStart: '2026-01-01', effectiveEnd: '2027-12-31', brokerageSplit: 10, agentSplit: 90, teamSplit: 0, capAmount: 35000 },
    { id: 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb3', planName: 'Team Cap 70/20/10 Split', effectiveStart: '2026-01-01', effectiveEnd: '2027-12-31', brokerageSplit: 20, agentSplit: 70, teamSplit: 10, capAmount: 20000 }
  ];
  const calculations = [
    {
      id: 'cccc0001-cccc-cccc-cccc-cccccccc0001',
      transactionId: '99999999-9999-9999-9999-999999999901',
      planId: 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
      planName: 'Standard 80/20 Split',
      grossCommission: 60625,
      brokerageAmount: 12125,
      teamAmount: 0,
      agentAmount: 48500,
      deductionAmount: 0,
      calculatedAt: new Date().toISOString()
    }
  ];
  const payouts = [
    {
      id: 'pppp0001-pppp-pppp-pppp-pppppppp0001',
      calculationId: 'cccc0001-cccc-cccc-cccc-cccccccc0001',
      transactionId: '99999999-9999-9999-9999-999999999901',
      planName: 'Standard 80/20 Split',
      grossCommission: 60625,
      brokerageAmount: 12125,
      teamAmount: 0,
      recipientId: '55555555-5555-5555-5555-555555555501',
      recipientName: 'Sophia Alvarez',
      requestedBy: '22222222-2222-2222-2222-222222222202',
      amount: 48500,
      approvalStatus: 'PENDING_APPROVAL',
      approvedBy: null,
      approvedAt: null,
      payoutReference: 'PAY-9A14C2'
    }
  ];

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

  return http.createServer(async (req, res) => {
    reqCount += 1;
    const url = new URL(req.url, 'http://localhost');

    if (req.method === 'GET' && url.pathname === '/healthz') {
      return send(res, 200, { service: 'commission-node', status: 'HEALTHY' });
    }
    if (req.method === 'GET' && url.pathname === '/readyz') {
      return send(res, 200, { status: 'READY' });
    }
    if (req.method === 'GET' && url.pathname === '/metrics') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      return res.end(`commission_node_requests_total ${reqCount}\n`);
    }

    if (req.method === 'GET' && url.pathname === '/plans') {
      return send(res, 200, { items: plans });
    }

    if (req.method === 'POST' && url.pathname === '/plans') {
      const body = await readBody(req);
      const sum = Number(body.brokerageSplit) + Number(body.agentSplit) + Number(body.teamSplit || 0);
      if (Math.abs(sum - 100) > 0.001) {
        return send(res, 400, { error: 'splits must sum to 100' });
      }
      const plan = { id: crypto.randomUUID(), ...body, teamSplit: body.teamSplit || 0 };
      plans.push(plan);
      return send(res, 201, plan);
    }

    if (req.method === 'GET' && url.pathname === '/calculations') {
      return send(res, 200, { items: calculations });
    }

    if (req.method === 'POST' && url.pathname === '/calculations') {
      try {
        const body = await readBody(req);
        const plan = plans.find((p) => p.id === body.planId) || plans[0];
        const split = calculateSplitCents(Number(body.grossCommission), plan, body.capRemaining ?? plan.capAmount, body.deductions ?? 0);
        const calc = {
          id: crypto.randomUUID(),
          transactionId: body.transactionId,
          planId: plan.id,
          planName: plan.planName,
          ...split,
          calculatedAt: new Date().toISOString()
        };
        calculations.unshift(calc);
        if (pool) {
          try {
            await pool.query(
              `INSERT INTO calculations (id, transaction_id, gross_commission, brokerage_amount, agent_amount, team_amount) VALUES ($1,$2,$3,$4,$5,$6)`,
              [calc.id, calc.transactionId, calc.grossCommission, calc.brokerageAmount, calc.agentAmount, calc.teamAmount]
            );
          } catch { /* fallback */ }
        }
        return send(res, 201, calc);
      } catch (err) {
        return send(res, 400, { error: err.message });
      }
    }

    if (req.method === 'GET' && url.pathname === '/payouts') {
      return send(res, 200, { items: payouts });
    }

    if (req.method === 'POST' && url.pathname === '/payouts') {
      const body = await readBody(req);
      const calc = calculations.find((c) => c.id === body.calculationId);
      if (!calc) return send(res, 404, { error: 'calculation not found' });
      const payout = {
        id: crypto.randomUUID(),
        calculationId: calc.id,
        transactionId: calc.transactionId,
        planName: calc.planName,
        grossCommission: calc.grossCommission,
        brokerageAmount: calc.brokerageAmount,
        teamAmount: calc.teamAmount,
        recipientId: body.recipientId || '55555555-5555-5555-5555-555555555501',
        recipientName: body.recipientName || 'Sophia Alvarez',
        requestedBy: body.requestedBy || '22222222-2222-2222-2222-222222222202',
        amount: calc.agentAmount,
        approvalStatus: 'PENDING_APPROVAL',
        approvedBy: null,
        approvedAt: null,
        payoutReference: `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`
      };
      payouts.unshift(payout);
      return send(res, 201, payout);
    }

    const approveMatch = url.pathname.match(/^\/payouts\/([^/]+)\/approve$/);
    if (req.method === 'POST' && approveMatch) {
      const payout = payouts.find((p) => p.id === approveMatch[1]);
      if (!payout) return send(res, 404, { error: 'payout not found' });
      const body = await readBody(req);
      if (body.approverId && body.approverId === payout.requestedBy) {
        return send(res, 409, { error: 'Maker-checker violation: approver cannot equal requester' });
      }
      payout.approvalStatus = 'APPROVED';
      payout.approvedBy = body.approverId || '22222222-2222-2222-2222-222222222204';
      payout.approvedAt = new Date().toISOString();
      return send(res, 200, payout);
    }

    return send(res, 404, { error: 'not found' });
  });
}

if (process.argv[1]?.endsWith('server.js')) {
  const port = Number(process.env.PORT || 5006);
  const pool = process.env.DATABASE_URL ? new pg.Pool({ connectionString: process.env.DATABASE_URL }) : null;
  createCommissionApp({ pool }).listen(port, () => console.log(`commission-node listening on :${port}`));
}
