# AUTO-GENERATED FROM contracts/thrift/transaction.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

class TransactionStatus(str, Enum):
    DRAFT = "DRAFT"
    OPEN = "OPEN"
    PENDING = "PENDING"
    IN_REVIEW = "IN_REVIEW"
    READY_TO_CLOSE = "READY_TO_CLOSE"
    CLOSED = "CLOSED"
    CANCELLED = "CANCELLED"

class MilestoneStatus(str, Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    BLOCKED = "BLOCKED"
    COMPLETED = "COMPLETED"
    WAIVED = "WAIVED"

@dataclass
class Transaction:
    id: str
    transactionNumber: str
    propertyId: str
    listingId: str
    coordinatorId: str
    officeId: str
    acceptedOfferAmount: float
    contractDate: str
    targetCloseDate: str
    status: str
    createdAt: str

@dataclass
class Milestone:
    id: str
    transactionId: str
    milestoneType: str
    dueDate: str
    completedDate: Optional[str] = None
    ownerId: Optional[str] = None
    status: str
    notes: Optional[str] = None

@dataclass
class TimelineEvent:
    id: str
    transactionId: str
    eventType: str
    description: str
    createdBy: str
    createdAt: str

@dataclass
class CreateTransactionRequest:
    propertyId: str
    listingId: str
    coordinatorId: str
    officeId: str
    acceptedOfferAmount: float
    targetCloseDate: str
