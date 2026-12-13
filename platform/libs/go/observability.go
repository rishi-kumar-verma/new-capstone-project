package platform

import (
	"encoding/json"
	"log"
	"net/http"
	"time"
)

type StructuredLog struct {
	Timestamp     string `json:"timestamp"`
	Service       string `json:"service"`
	CorrelationID string `json:"correlationId"`
	Method        string `json:"method"`
	Path          string `json:"path"`
	Status        int    `json:"status"`
	DurationMs    int64  `json:"durationMs"`
}

func LogRequest(service, corrID, method, path string, status int, started time.Time) {
	b, _ := json.Marshal(StructuredLog{
		Timestamp:     time.Now().UTC().Format(time.RFC3339),
		Service:       service,
		CorrelationID: corrID,
		Method:        method,
		Path:          path,
		Status:        status,
		DurationMs:    time.Since(started).Milliseconds(),
	})
	log.Println(string(b))
}

func EnsureCorrelationID(r *http.Request, w http.ResponseWriter) string {
	cid := r.Header.Get("X-Correlation-Id")
	if cid == "" {
		cid = time.Now().UTC().Format("20060102150405.000")
	}
	w.Header().Set("X-Correlation-Id", cid)
	return cid
}

