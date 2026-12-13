# AUTO-GENERATED FROM contracts/thrift/commission.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

@dataclass
class CommissionPlan:
    id: str
    planName: str
    effectiveStart: str
    effectiveEnd: Optional[str] = None
    brokerageSplit: float
    agentSplit: float
    teamSplit: float
    capAmount: float

@dataclass
class Calculation:
    id: str
    transactionId: str
    grossCommission: float
    brokerageAmount: float
    agentAmount: float
    teamAmount: float
    calculatedAt: str

@dataclass
class Payout:
    id: str
    calculationId: str
    recipientId: str
    amount: float
    approvalStatus: str
    approvedBy: Optional[str] = None
    approvedAt: Optional[str] = None
    payoutReference: Optional[str] = None
