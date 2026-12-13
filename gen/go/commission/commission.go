// AUTO-GENERATED FROM contracts/thrift/commission.thrift — DO NOT EDIT
package commissioncontract

type CommissionPlan struct {
	Id string `json:"id"`
	PlanName string `json:"planName"`
	EffectiveStart string `json:"effectiveStart"`
	EffectiveEnd string `json:"effectiveEnd"`
	BrokerageSplit float64 `json:"brokerageSplit"`
	AgentSplit float64 `json:"agentSplit"`
	TeamSplit float64 `json:"teamSplit"`
	CapAmount float64 `json:"capAmount"`
}

type Calculation struct {
	Id string `json:"id"`
	TransactionId string `json:"transactionId"`
	GrossCommission float64 `json:"grossCommission"`
	BrokerageAmount float64 `json:"brokerageAmount"`
	AgentAmount float64 `json:"agentAmount"`
	TeamAmount float64 `json:"teamAmount"`
	CalculatedAt string `json:"calculatedAt"`
}

type Payout struct {
	Id string `json:"id"`
	CalculationId string `json:"calculationId"`
	RecipientId string `json:"recipientId"`
	Amount float64 `json:"amount"`
	ApprovalStatus string `json:"approvalStatus"`
	ApprovedBy string `json:"approvedBy"`
	ApprovedAt string `json:"approvedAt"`
	PayoutReference string `json:"payoutReference"`
}
