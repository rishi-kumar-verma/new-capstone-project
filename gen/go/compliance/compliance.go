// AUTO-GENERATED FROM contracts/thrift/compliance.thrift — DO NOT EDIT
package compliancecontract

type Document struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	DocumentType string `json:"documentType"`
	Version int32 `json:"version"`
	FileName string `json:"fileName"`
	Checksum string `json:"checksum"`
	StoragePath string `json:"storagePath"`
	UploadedBy string `json:"uploadedBy"`
	EsignStatus string `json:"esignStatus"`
	CreatedAt string `json:"createdAt"`
}

type ChecklistItem struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	ItemName string `json:"itemName"`
	Required bool `json:"required"`
	Completed bool `json:"completed"`
	CompletedAt string `json:"completedAt"`
}

type Review struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	ReviewerId string `json:"reviewerId"`
	ReviewStatus string `json:"reviewStatus"`
	Comments string `json:"comments"`
	ReviewedAt string `json:"reviewedAt"`
}

type AuditEvent struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	ActorId string `json:"actorId"`
	EventType string `json:"eventType"`
	DetailsJson string `json:"detailsJson"`
	CreatedAt string `json:"createdAt"`
}
