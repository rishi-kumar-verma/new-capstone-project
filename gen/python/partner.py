# AUTO-GENERATED FROM contracts/thrift/partner.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

@dataclass
class PartnerTask:
    id: str
    transactionId: str
    providerType: str
    providerName: str
    status: str
    assignedAt: str
    completedAt: Optional[str] = None

@dataclass
class PartnerStatus:
    id: str
    taskId: str
    status: str
    comments: Optional[str] = None
    updatedAt: str
