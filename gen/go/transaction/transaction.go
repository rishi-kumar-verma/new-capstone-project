// AUTO-GENERATED FROM contracts/thrift/transaction.thrift — DO NOT EDIT
package transactioncontract

type TransactionStatus string
const (
	TransactionStatus_DRAFT TransactionStatus = "DRAFT"
	TransactionStatus_OPEN TransactionStatus = "OPEN"
	TransactionStatus_PENDING TransactionStatus = "PENDING"
	TransactionStatus_IN_REVIEW TransactionStatus = "IN_REVIEW"
	TransactionStatus_READY_TO_CLOSE TransactionStatus = "READY_TO_CLOSE"
	TransactionStatus_CLOSED TransactionStatus = "CLOSED"
	TransactionStatus_CANCELLED TransactionStatus = "CANCELLED"
)

type MilestoneStatus string
const (
	MilestoneStatus_PENDING MilestoneStatus = "PENDING"
	MilestoneStatus_IN_PROGRESS MilestoneStatus = "IN_PROGRESS"
	MilestoneStatus_BLOCKED MilestoneStatus = "BLOCKED"
	MilestoneStatus_COMPLETED MilestoneStatus = "COMPLETED"
	MilestoneStatus_WAIVED MilestoneStatus = "WAIVED"
)

type Transaction struct {
	Id string `json:"id"`
	TransactionNumber string `json:"transactionNumber"`
	PropertyId string `json:"propertyId"`
	ListingId string `json:"listingId"`
	CoordinatorId string `json:"coordinatorId"`
	OfficeId string `json:"officeId"`
	AcceptedOfferAmount float64 `json:"acceptedOfferAmount"`
	ContractDate string `json:"contractDate"`
	TargetCloseDate string `json:"targetCloseDate"`
	Status string `json:"status"`
	CreatedAt string `json:"createdAt"`
}

type Milestone struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	MilestoneType string `json:"milestoneType"`
	DueDate string `json:"dueDate"`
	CompletedDate string `json:"completedDate"`
	OwnerId string `json:"ownerId"`
	Status string `json:"status"`
	Notes string `json:"notes"`
}

type TimelineEvent struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	EventType string `json:"eventType"`
	Description string `json:"description"`
	CreatedBy string `json:"createdBy"`
	CreatedAt string `json:"createdAt"`
}

type CreateTransactionRequest struct {
	PropertyId string `json:"propertyId"`
	ListingId string `json:"listingId"`
	CoordinatorId string `json:"coordinatorId"`
	OfficeId string `json:"officeId"`
	AcceptedOfferAmount float64 `json:"acceptedOfferAmount"`
	TargetCloseDate string `json:"targetCloseDate"`
}
