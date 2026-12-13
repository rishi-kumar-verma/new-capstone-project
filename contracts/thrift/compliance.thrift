include "common.thrift"

namespace go brokerflow.compliance
namespace js brokerflow.compliance
namespace py brokerflow.compliance

struct Document {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required string documentType,
  4: required i32 version,
  5: required string fileName,
  6: required string checksum,
  7: required string storagePath,
  8: required common.UUID uploadedBy,
  9: optional string esignStatus,
  10: required common.ISOTimestamp createdAt
}

struct ChecklistItem {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required string itemName,
  4: required bool required,
  5: required bool completed,
  6: optional common.ISOTimestamp completedAt
}

struct Review {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required common.UUID reviewerId,
  4: required string reviewStatus,
  5: optional string comments,
  6: required common.ISOTimestamp reviewedAt
}

struct AuditEvent {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required common.UUID actorId,
  4: required string eventType,
  5: required string detailsJson,
  6: required common.ISOTimestamp createdAt
}

service ComplianceService {
  Document uploadDocument(1: common.UUID transactionId, 2: string documentType, 3: string fileName, 4: string checksum, 5: common.UUID uploadedBy) throws (1: common.ServiceException err),
  Document triggerESign(1: common.UUID documentId, 2: common.UUID actorId) throws (1: common.ServiceException err),
  list<ChecklistItem> generateChecklist(1: common.UUID transactionId) throws (1: common.ServiceException err),
  Review submitReview(1: common.UUID transactionId, 2: common.UUID reviewerId, 3: string status, 4: optional string comments) throws (1: common.ServiceException err),
  list<AuditEvent> getAuditTrail(1: common.UUID transactionId) throws (1: common.ServiceException err),
  common.HealthResponse health()
}
