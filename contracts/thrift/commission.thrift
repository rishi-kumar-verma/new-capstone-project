include "common.thrift"

namespace go brokerflow.commission
namespace js brokerflow.commission
namespace py brokerflow.commission

struct CommissionPlan {
  1: required common.UUID id,
  2: required string planName,
  3: required common.ISODate effectiveStart,
  4: optional common.ISODate effectiveEnd,
  5: required double brokerageSplit,
  6: required double agentSplit,
  7: required double teamSplit,
  8: required double capAmount
}

struct Calculation {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required double grossCommission,
  4: required double brokerageAmount,
  5: required double agentAmount,
  6: required double teamAmount,
  7: required common.ISOTimestamp calculatedAt
}

struct Payout {
  1: required common.UUID id,
  2: required common.UUID calculationId,
  3: required common.UUID recipientId,
  4: required double amount,
  5: required string approvalStatus,
  6: optional common.UUID approvedBy,
  7: optional common.ISOTimestamp approvedAt,
  8: optional string payoutReference
}

service CommissionService {
  list<CommissionPlan> listPlans() throws (1: common.ServiceException err),
  Calculation calculateCommission(1: common.UUID transactionId, 2: common.UUID planId, 3: double grossCommission) throws (1: common.ServiceException err),
  Payout generatePayout(1: common.UUID calculationId, 2: common.UUID recipientId) throws (1: common.ServiceException err),
  Payout approvePayout(1: common.UUID payoutId, 2: common.UUID approverId) throws (1: common.ServiceException err),
  common.HealthResponse health()
}
