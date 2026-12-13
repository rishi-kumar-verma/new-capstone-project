// AUTO-GENERATED FROM contracts/thrift/common.thrift — DO NOT EDIT
package commoncontract

type HealthStatus string
const (
	HealthStatus_HEALTHY HealthStatus = "HEALTHY"
	HealthStatus_DEGRADED HealthStatus = "DEGRADED"
	HealthStatus_UNHEALTHY HealthStatus = "UNHEALTHY"
)

type PageRequest struct {
	Page int32 `json:"page"`
	PageSize int32 `json:"pageSize"`
	SortBy string `json:"sortBy"`
	SortOrder string `json:"sortOrder"`
}

type PageMeta struct {
	Page int32 `json:"page"`
	PageSize int32 `json:"pageSize"`
	TotalItems int64 `json:"totalItems"`
	TotalPages int32 `json:"totalPages"`
}

type HealthResponse struct {
	Service string `json:"service"`
	Status string `json:"status"`
	Version string `json:"version"`
	Timestamp string `json:"timestamp"`
}
