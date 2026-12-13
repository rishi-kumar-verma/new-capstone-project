// AUTO-GENERATED FROM contracts/thrift/commission.thrift — DO NOT EDIT

export interface CommissionPlan {
  id: string;
  planName: string;
  effectiveStart: string;
  effectiveEnd?: string;
  brokerageSplit: number;
  agentSplit: number;
  teamSplit: number;
  capAmount: number;
}

export interface Calculation {
  id: string;
  transactionId: string;
  grossCommission: number;
  brokerageAmount: number;
  agentAmount: number;
  teamAmount: number;
  calculatedAt: string;
}

export interface Payout {
  id: string;
  calculationId: string;
  recipientId: string;
  amount: number;
  approvalStatus: string;
  approvedBy?: string;
  approvedAt?: string;
  payoutReference?: string;
}
