// AUTO-GENERATED FROM contracts/thrift/backoffice.thrift — DO NOT EDIT
package backofficecontract

type Office struct {
	Id string `json:"id"`
	OfficeCode string `json:"officeCode"`
	Name string `json:"name"`
	Region string `json:"region"`
	Status string `json:"status"`
	CreatedAt string `json:"createdAt"`
}

type Team struct {
	Id string `json:"id"`
	OfficeId string `json:"officeId"`
	TeamName string `json:"teamName"`
	LeaderId string `json:"leaderId"`
	Status string `json:"status"`
	CreatedAt string `json:"createdAt"`
}

type Agent struct {
	Id string `json:"id"`
	OfficeId string `json:"officeId"`
	TeamId string `json:"teamId"`
	FirstName string `json:"firstName"`
	LastName string `json:"lastName"`
	Email string `json:"email"`
	Phone string `json:"phone"`
	HireDate string `json:"hireDate"`
	Status string `json:"status"`
	CreatedAt string `json:"createdAt"`
}

type License struct {
	Id string `json:"id"`
	AgentId string `json:"agentId"`
	LicenseNumber string `json:"licenseNumber"`
	StateCode string `json:"stateCode"`
	IssueDate string `json:"issueDate"`
	ExpirationDate string `json:"expirationDate"`
	Status string `json:"status"`
}

type CreateAgentRequest struct {
	OfficeId string `json:"officeId"`
	TeamId string `json:"teamId"`
	FirstName string `json:"firstName"`
	LastName string `json:"lastName"`
	Email string `json:"email"`
	Phone string `json:"phone"`
	HireDate string `json:"hireDate"`
}

type RegisterLicenseRequest struct {
	AgentId string `json:"agentId"`
	LicenseNumber string `json:"licenseNumber"`
	StateCode string `json:"stateCode"`
	IssueDate string `json:"issueDate"`
	ExpirationDate string `json:"expirationDate"`
}
