include "common.thrift"

namespace go brokerflow.property
namespace js brokerflow.property
namespace py brokerflow.property

struct Property {
  1: required common.UUID id,
  2: required string mlsNumber,
  3: required string streetAddress,
  4: required string city,
  5: required string state,
  6: required string postalCode,
  7: required string propertyType,
  8: required i32 bedrooms,
  9: required double bathrooms,
  10: required i32 squareFeet,
  11: required double listingPrice,
  12: required common.ISOTimestamp createdAt
}

struct Listing {
  1: required common.UUID id,
  2: required common.UUID propertyId,
  3: required common.UUID listingAgentId,
  4: optional common.UUID sellerId,
  5: required common.ISODate listDate,
  6: required common.ISODate expirationDate,
  7: required string status,
  8: required common.ISOTimestamp createdAt
}

struct Showing {
  1: required common.UUID id,
  2: required common.UUID listingId,
  3: required common.ISOTimestamp scheduledAt,
  4: required string buyerName,
  5: required string status,
  6: optional string feedback
}

struct Offer {
  1: required common.UUID id,
  2: required common.UUID listingId,
  3: required common.UUID buyerId,
  4: required double offerAmount,
  5: required common.ISOTimestamp submittedAt,
  6: required string status
}

service PropertyService {
  list<Property> searchProperties(1: optional string city, 2: optional string mlsNumber) throws (1: common.ServiceException err),
  Property registerProperty(1: Property prop) throws (1: common.ServiceException err),
  Listing publishListing(1: common.UUID propertyId, 2: common.UUID listingAgentId, 3: common.ISODate expirationDate) throws (1: common.ServiceException err),
  Offer submitOffer(1: common.UUID listingId, 2: common.UUID buyerId, 3: double offerAmount) throws (1: common.ServiceException err),
  Offer acceptOffer(1: common.UUID offerId) throws (1: common.ServiceException err),
  common.HealthResponse health()
}
