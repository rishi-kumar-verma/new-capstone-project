include "common.thrift"

namespace go brokerflow.identity
namespace js brokerflow.identity
namespace py brokerflow.identity

enum UserStatus {
  ACTIVE = 1,
  INACTIVE = 2,
  SUSPENDED = 3
}

struct Role {
  1: required common.UUID id,
  2: required string name,
  3: optional string description,
  4: required common.ISOTimestamp createdAt
}

struct User {
  1: required common.UUID id,
  2: required string username,
  3: optional string firstName,
  4: optional string lastName,
  5: required string email,
  6: required common.UUID roleId,
  7: optional string roleName,
  8: optional common.UUID officeId,
  9: required UserStatus status,
  10: optional common.ISOTimestamp lastLogin,
  11: required common.ISOTimestamp createdAt,
  12: required common.ISOTimestamp updatedAt
}

struct LoginRequest {
  1: required string email,
  2: required string password
}

struct AuthResponse {
  1: required string accessToken,
  2: required string refreshToken,
  3: required User user
}

service IdentityService {
  AuthResponse login(1: LoginRequest req) throws (1: common.ServiceException err),
  User verifyToken(1: string token) throws (1: common.ServiceException err),
  list<Role> listRoles() throws (1: common.ServiceException err),
  list<User> listUsers(1: common.PageRequest page) throws (1: common.ServiceException err),
  common.HealthResponse health()
}
