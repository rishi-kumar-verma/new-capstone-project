// AUTO-GENERATED FROM contracts/thrift/property.thrift — DO NOT EDIT

export interface Property {
  id: string;
  mlsNumber: string;
  streetAddress: string;
  city: string;
  state: string;
  postalCode: string;
  propertyType: string;
  bedrooms: number;
  bathrooms: number;
  squareFeet: number;
  listingPrice: number;
  createdAt: string;
}

export interface Listing {
  id: string;
  propertyId: string;
  listingAgentId: string;
  sellerId?: string;
  listDate: string;
  expirationDate: string;
  status: string;
  createdAt: string;
}

export interface Showing {
  id: string;
  listingId: string;
  scheduledAt: string;
  buyerName: string;
  status: string;
  feedback?: string;
}

export interface Offer {
  id: string;
  listingId: string;
  buyerId: string;
  offerAmount: number;
  submittedAt: string;
  status: string;
}
