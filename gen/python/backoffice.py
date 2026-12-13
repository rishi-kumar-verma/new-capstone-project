# AUTO-GENERATED FROM contracts/thrift/backoffice.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

@dataclass
class Office:
    id: str
    officeCode: str
    name: str
    region: str
    status: str
    createdAt: str

@dataclass
class Team:
    id: str
    officeId: str
    teamName: str
    leaderId: Optional[str] = None
    status: str
    createdAt: str

@dataclass
class Agent:
    id: str
    officeId: str
    teamId: Optional[str] = None
    firstName: str
    lastName: str
    email: str
    phone: Optional[str] = None
    hireDate: str
    status: str
    createdAt: str

@dataclass
class License:
    id: str
    agentId: str
    licenseNumber: str
    stateCode: str
    issueDate: str
    expirationDate: str
    status: str

@dataclass
class CreateAgentRequest:
    officeId: str
    teamId: Optional[str] = None
    firstName: str
    lastName: str
    email: str
    phone: Optional[str] = None
    hireDate: str

@dataclass
class RegisterLicenseRequest:
    agentId: str
    licenseNumber: str
    stateCode: str
    issueDate: str
    expirationDate: str
