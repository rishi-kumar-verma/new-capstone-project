# AUTO-GENERATED FROM contracts/thrift/property.thrift — DO NOT EDIT
from dataclasses import dataclass
from enum import Enum
from typing import Optional

@dataclass
class Property:
    id: str
    mlsNumber: str
    streetAddress: str
    city: str
    state: str
    postalCode: str
    propertyType: str
    bedrooms: int
    bathrooms: float
    squareFeet: int
    listingPrice: float
    createdAt: str

@dataclass
class Listing:
    id: str
    propertyId: str
    listingAgentId: str
    sellerId: Optional[str] = None
    listDate: str
    expirationDate: str
    status: str
    createdAt: str

@dataclass
class Showing:
    id: str
    listingId: str
    scheduledAt: str
    buyerName: str
    status: str
    feedback: Optional[str] = None

@dataclass
class Offer:
    id: str
    listingId: str
    buyerId: str
    offerAmount: float
    submittedAt: str
    status: str
