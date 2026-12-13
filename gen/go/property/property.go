// AUTO-GENERATED FROM contracts/thrift/property.thrift — DO NOT EDIT
package propertycontract

type Property struct {
	Id string `json:"id"`
	MlsNumber string `json:"mlsNumber"`
	StreetAddress string `json:"streetAddress"`
	City string `json:"city"`
	State string `json:"state"`
	PostalCode string `json:"postalCode"`
	PropertyType string `json:"propertyType"`
	Bedrooms int32 `json:"bedrooms"`
	Bathrooms float64 `json:"bathrooms"`
	SquareFeet int32 `json:"squareFeet"`
	ListingPrice float64 `json:"listingPrice"`
	CreatedAt string `json:"createdAt"`
}

type Listing struct {
	Id string `json:"id"`
	PropertyId string `json:"propertyId"`
	ListingAgentId string `json:"listingAgentId"`
	SellerId string `json:"sellerId"`
	ListDate string `json:"listDate"`
	ExpirationDate string `json:"expirationDate"`
	Status string `json:"status"`
	CreatedAt string `json:"createdAt"`
}

type Showing struct {
	Id string `json:"id"`
	ListingId string `json:"listingId"`
	ScheduledAt string `json:"scheduledAt"`
	BuyerName string `json:"buyerName"`
	Status string `json:"status"`
	Feedback string `json:"feedback"`
}

type Offer struct {
	Id string `json:"id"`
	ListingId string `json:"listingId"`
	BuyerId string `json:"buyerId"`
	OfferAmount float64 `json:"offerAmount"`
	SubmittedAt string `json:"submittedAt"`
	Status string `json:"status"`
}
