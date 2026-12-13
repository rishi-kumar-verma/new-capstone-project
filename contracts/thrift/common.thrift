// Common domain primitives shared across BrokerFlow Nexus Thrift contracts.
namespace go brokerflow.common
namespace js brokerflow.common
namespace py brokerflow.common

typedef string UUID
typedef string ISODate
typedef string ISOTimestamp

exception ServiceException {
  1: required string code,
  2: required string message,
  3: optional string correlationId,
  4: optional map<string, string> details
}

struct PageRequest {
  1: optional i32 page = 1,
  2: optional i32 pageSize = 20,
  3: optional string sortBy,
  4: optional string sortOrder = "desc"
}

struct PageMeta {
  1: required i32 page,
  2: required i32 pageSize,
  3: required i64 totalItems,
  4: required i32 totalPages
}

enum HealthStatus {
  HEALTHY = 1,
  DEGRADED = 2,
  UNHEALTHY = 3
}

struct HealthResponse {
  1: required string service,
  2: required HealthStatus status,
  3: required string version,
  4: required ISOTimestamp timestamp
}
