// AUTO-GENERATED FROM contracts/thrift/transaction.thrift — DO NOT EDIT

export type TransactionStatus = 'DRAFT' | 'OPEN' | 'PENDING' | 'IN_REVIEW' | 'READY_TO_CLOSE' | 'CLOSED' | 'CANCELLED';

export type MilestoneStatus = 'PENDING' | 'IN_PROGRESS' | 'BLOCKED' | 'COMPLETED' | 'WAIVED';

export interface Transaction {
  id: string;
  transactionNumber: string;
  propertyId: string;
  listingId: string;
  coordinatorId: string;
  officeId: string;
  acceptedOfferAmount: number;
  contractDate: string;
  targetCloseDate: string;
  status: string;
  createdAt: string;
}

export interface Milestone {
  id: string;
  transactionId: string;
  milestoneType: string;
  dueDate: string;
  completedDate?: string;
  ownerId?: string;
  status: string;
  notes?: string;
}

export interface TimelineEvent {
  id: string;
  transactionId: string;
  eventType: string;
  description: string;
  createdBy: string;
  createdAt: string;
}

export interface CreateTransactionRequest {
  propertyId: string;
  listingId: string;
  coordinatorId: string;
  officeId: string;
  acceptedOfferAmount: number;
  targetCloseDate: string;
}
