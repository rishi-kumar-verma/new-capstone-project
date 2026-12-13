// AUTO-GENERATED FROM contracts/thrift/partner.thrift — DO NOT EDIT
package partnercontract

type PartnerTask struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	ProviderType string `json:"providerType"`
	ProviderName string `json:"providerName"`
	Status string `json:"status"`
	AssignedAt string `json:"assignedAt"`
	CompletedAt string `json:"completedAt"`
}

type PartnerStatus struct {
	Id string `json:"id"`
	TaskId string `json:"taskId"`
	Status string `json:"status"`
	Comments string `json:"comments"`
	UpdatedAt string `json:"updatedAt"`
}
