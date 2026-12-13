// AUTO-GENERATED FROM contracts/thrift/compliance.thrift — DO NOT EDIT

export interface Document {
  id: string;
  transactionId: string;
  documentType: string;
  version: number;
  fileName: string;
  checksum: string;
  storagePath: string;
  uploadedBy: string;
  esignStatus?: string;
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  transactionId: string;
  itemName: string;
  required: boolean;
  completed: boolean;
  completedAt?: string;
}

export interface Review {
  id: string;
  transactionId: string;
  reviewerId: string;
  reviewStatus: string;
  comments?: string;
  reviewedAt: string;
}

export interface AuditEvent {
  id: string;
  transactionId: string;
  actorId: string;
  eventType: string;
  detailsJson: string;
  createdAt: string;
}
