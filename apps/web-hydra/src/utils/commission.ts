export interface CommissionSplitInput {
  grossCommission: number;
  brokerageSplit: number;
  agentSplit: number;
  teamSplit: number;
  capRemaining?: number;
  deductions?: number;
}

export interface CommissionSplitResult {
  grossCommission: number;
  brokerageAmount: number;
  teamAmount: number;
  agentAmount: number;
  deductionAmount: number;
}

export function calculateGrossToNet(input: CommissionSplitInput): CommissionSplitResult {
  const grossCents = Math.round(input.grossCommission * 100);
  const deductionCents = Math.round((input.deductions ?? 0) * 100);
  const capCents =
    input.capRemaining !== undefined ? Math.max(0, Math.round(input.capRemaining * 100)) : Number.MAX_SAFE_INTEGER;

  const rawBrokCents = Math.round((grossCents * Math.round(input.brokerageSplit * 100)) / 10000);
  const brokCents = Math.min(rawBrokCents, capCents);
  const teamCents = Math.round((grossCents * Math.round(input.teamSplit * 100)) / 10000);
  const agentCents = Math.max(0, grossCents - brokCents - teamCents - deductionCents);

  return {
    grossCommission: Number((grossCents / 100).toFixed(2)),
    brokerageAmount: Number((brokCents / 100).toFixed(2)),
    teamAmount: Number((teamCents / 100).toFixed(2)),
    agentAmount: Number((agentCents / 100).toFixed(2)),
    deductionAmount: Number((deductionCents / 100).toFixed(2)),
  };
}
