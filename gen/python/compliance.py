# AUTO-GENERATED FROM contracts/thrift/compliance.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

@dataclass
class Document:
    id: str
    transactionId: str
    documentType: str
    version: int
    fileName: str
    checksum: str
    storagePath: str
    uploadedBy: str
    esignStatus: Optional[str] = None
    createdAt: str

@dataclass
class ChecklistItem:
    id: str
    transactionId: str
    itemName: str
    required: bool
    completed: bool
    completedAt: Optional[str] = None

@dataclass
class Review:
    id: str
    transactionId: str
    reviewerId: str
    reviewStatus: str
    comments: Optional[str] = None
    reviewedAt: str

@dataclass
class AuditEvent:
    id: str
    transactionId: str
    actorId: str
    eventType: str
    detailsJson: str
    createdAt: str
