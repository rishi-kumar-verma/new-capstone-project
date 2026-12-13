include "common.thrift"

namespace go brokerflow.transaction
namespace js brokerflow.transaction
namespace py brokerflow.transaction

enum TransactionStatus {
  DRAFT = 1,
  OPEN = 2,
  PENDING = 3,
  IN_REVIEW = 4,
  READY_TO_CLOSE = 5,
  CLOSED = 6,
  CANCELLED = 7
}

enum MilestoneStatus {
  PENDING = 1,
  IN_PROGRESS = 2,
  BLOCKED = 3,
  COMPLETED = 4,
  WAIVED = 5
}

struct Transaction {
  1: required common.UUID id,
  2: required string transactionNumber,
  3: required common.UUID propertyId,
  4: required common.UUID listingId,
  5: required common.UUID coordinatorId,
  6: required common.UUID officeId,
  7: required double acceptedOfferAmount,
  8: required common.ISODate contractDate,
  9: required common.ISODate targetCloseDate,
  10: required TransactionStatus status,
  11: required common.ISOTimestamp createdAt
}

struct Milestone {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required string milestoneType,
  4: required common.ISODate dueDate,
  5: optional common.ISODate completedDate,
  6: optional common.UUID ownerId,
  7: required MilestoneStatus status,
  8: optional string notes
}

struct TimelineEvent {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required string eventType,
  4: required string description,
  5: required common.UUID createdBy,
  6: required common.ISOTimestamp createdAt
}

struct CreateTransactionRequest {
  1: required common.UUID propertyId,
  2: required common.UUID listingId,
  3: required common.UUID coordinatorId,
  4: required common.UUID officeId,
  5: required double acceptedOfferAmount,
  6: required common.ISODate targetCloseDate
}

service TransactionService {
  Transaction createTransaction(1: CreateTransactionRequest req) throws (1: common.ServiceException err),
  Transaction getTransaction(1: common.UUID id) throws (1: common.ServiceException err),
  list<Transaction> listTransactions(1: optional TransactionStatus status) throws (1: common.ServiceException err),
  list<Milestone> generateDefaultMilestones(1: common.UUID transactionId) throws (1: common.ServiceException err),
  Milestone updateMilestoneStatus(1: common.UUID milestoneId, 2: MilestoneStatus status, 3: optional string notes) throws (1: common.ServiceException err),
  Transaction closeTransaction(1: common.UUID transactionId, 2: common.UUID actorId) throws (1: common.ServiceException err),
  common.HealthResponse health()
}
