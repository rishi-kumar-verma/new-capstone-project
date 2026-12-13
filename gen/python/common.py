# AUTO-GENERATED FROM contracts/thrift/common.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

class HealthStatus(str, Enum):
    HEALTHY = "HEALTHY"
    DEGRADED = "DEGRADED"
    UNHEALTHY = "UNHEALTHY"

@dataclass
class PageRequest:
    page: Optional[int] = None
    pageSize: Optional[int] = None
    sortBy: Optional[str] = None
    sortOrder: Optional[str] = None

@dataclass
class PageMeta:
    page: int
    pageSize: int
    totalItems: int
    totalPages: int

@dataclass
class HealthResponse:
    service: str
    status: str
    version: str
    timestamp: str
