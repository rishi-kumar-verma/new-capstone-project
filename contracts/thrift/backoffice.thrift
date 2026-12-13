include "common.thrift"

namespace go brokerflow.backoffice
namespace js brokerflow.backoffice
namespace py brokerflow.backoffice

struct Office {
  1: required common.UUID id,
  2: required string officeCode,
  3: required string name,
  4: required string region,
  5: required string status,
  6: required common.ISOTimestamp createdAt
}

struct Team {
  1: required common.UUID id,
  2: required common.UUID officeId,
  3: required string teamName,
  4: optional common.UUID leaderId,
  5: required string status,
  6: required common.ISOTimestamp createdAt
}

struct Agent {
  1: required common.UUID id,
  2: required common.UUID officeId,
  3: optional common.UUID teamId,
  4: required string firstName,
  5: required string lastName,
  6: required string email,
  7: optional string phone,
  8: required common.ISODate hireDate,
  9: required string status,
  10: required common.ISOTimestamp createdAt
}

struct License {
  1: required common.UUID id,
  2: required common.UUID agentId,
  3: required string licenseNumber,
  4: required string stateCode,
  5: required common.ISODate issueDate,
  6: required common.ISODate expirationDate,
  7: required string status
}

struct CreateAgentRequest {
  1: required common.UUID officeId,
  2: optional common.UUID teamId,
  3: required string firstName,
  4: required string lastName,
  5: required string email,
  6: optional string phone,
  7: required common.ISODate hireDate
}

struct RegisterLicenseRequest {
  1: required common.UUID agentId,
  2: required string licenseNumber,
  3: required string stateCode,
  4: required common.ISODate issueDate,
  5: required common.ISODate expirationDate
}

service BackOfficeService {
  list<Office> listOffices() throws (1: common.ServiceException err),
  Office createOffice(1: string officeCode, 2: string name, 3: string region) throws (1: common.ServiceException err),
  list<Agent> listAgents(1: optional common.UUID officeId) throws (1: common.ServiceException err),
  Agent onboardAgent(1: CreateAgentRequest req) throws (1: common.ServiceException err),
  License registerLicense(1: RegisterLicenseRequest req) throws (1: common.ServiceException err),
  list<License> getAgentLicenses(1: common.UUID agentId) throws (1: common.ServiceException err),
  common.HealthResponse health()
}
