// AUTO-GENERATED FROM contracts/thrift/common.thrift — DO NOT EDIT

export type HealthStatus = 'HEALTHY' | 'DEGRADED' | 'UNHEALTHY';

export interface PageRequest {
  page?: number;
  pageSize?: number;
  sortBy?: string;
  sortOrder?: string;
}

export interface PageMeta {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface HealthResponse {
  service: string;
  status: string;
  version: string;
  timestamp: string;
}
