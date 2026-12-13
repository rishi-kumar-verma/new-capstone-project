include "common.thrift"

namespace go brokerflow.partner
namespace js brokerflow.partner
namespace py brokerflow.partner

struct PartnerTask {
  1: required common.UUID id,
  2: required common.UUID transactionId,
  3: required string providerType,
  4: required string providerName,
  5: required string status,
  6: required common.ISOTimestamp assignedAt,
  7: optional common.ISOTimestamp completedAt
}

struct PartnerStatus {
  1: required common.UUID id,
  2: required common.UUID taskId,
  3: required string status,
  4: optional string comments,
  5: required common.ISOTimestamp updatedAt
}

service PartnerService {
  PartnerTask assignPartnerTask(1: common.UUID transactionId, 2: string providerType, 3: string providerName) throws (1: common.ServiceException err),
  PartnerTask handleStatusCallback(1: common.UUID taskId, 2: string status, 3: string idempotencyKey, 4: optional string comments) throws (1: common.ServiceException err),
  list<PartnerTask> listTasks(1: common.UUID transactionId) throws (1: common.ServiceException err),
  common.HealthResponse health()
}
