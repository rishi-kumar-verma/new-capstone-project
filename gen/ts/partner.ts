// AUTO-GENERATED FROM contracts/thrift/partner.thrift — DO NOT EDIT

export interface PartnerTask {
  id: string;
  transactionId: string;
  providerType: string;
  providerName: string;
  status: string;
  assignedAt: string;
  completedAt?: string;
}

export interface PartnerStatus {
  id: string;
  taskId: string;
  status: string;
  comments?: string;
  updatedAt: string;
}
