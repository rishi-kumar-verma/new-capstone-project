// AUTO-GENERATED FROM contracts/thrift/backoffice.thrift — DO NOT EDIT

export interface Office {
  id: string;
  officeCode: string;
  name: string;
  region: string;
  status: string;
  createdAt: string;
}

export interface Team {
  id: string;
  officeId: string;
  teamName: string;
  leaderId?: string;
  status: string;
  createdAt: string;
}

export interface Agent {
  id: string;
  officeId: string;
  teamId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  hireDate: string;
  status: string;
  createdAt: string;
}

export interface License {
  id: string;
  agentId: string;
  licenseNumber: string;
  stateCode: string;
  issueDate: string;
  expirationDate: string;
  status: string;
}

export interface CreateAgentRequest {
  officeId: string;
  teamId?: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  hireDate: string;
}

export interface RegisterLicenseRequest {
  agentId: string;
  licenseNumber: string;
  stateCode: string;
  issueDate: string;
  expirationDate: string;
}
