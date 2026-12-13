# AUTO-GENERATED FROM contracts/thrift/identity.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

class UserStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    SUSPENDED = "SUSPENDED"

@dataclass
class Role:
    id: str
    name: str
    description: Optional[str] = None
    createdAt: str

@dataclass
class User:
    id: str
    username: str
    firstName: Optional[str] = None
    lastName: Optional[str] = None
    email: str
    roleId: str
    roleName: Optional[str] = None
    officeId: Optional[str] = None
    status: str
    lastLogin: Optional[str] = None
    createdAt: str
    updatedAt: str

@dataclass
class LoginRequest:
    email: str
    password: str

@dataclass
class AuthResponse:
    accessToken: str
    refreshToken: str
    user: str
