package httpapi

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strings"
	"sync/atomic"
	"time"

	"brokerflow/transaction-go/internal/domain"
	"brokerflow/transaction-go/internal/store"
)

type Server struct {
	repo         store.Repository
	requestCount atomic.Int64
}

func NewServer(repo store.Repository) *Server {
	return &Server{repo: repo}
}

func (s *Server) Routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", s.handleHealth)
	mux.HandleFunc("GET /readyz", s.handleReady)
	mux.HandleFunc("GET /metrics", s.handleMetrics)
	mux.HandleFunc("GET /transactions", s.handleListTransactions)
	mux.HandleFunc("POST /transactions", s.handleCreateTransaction)
	mux.HandleFunc("GET /transactions/{id}", s.handleGetTransaction)
	mux.HandleFunc("POST /transactions/{id}/close", s.handleCloseTransaction)
	mux.HandleFunc("GET /transactions/{id}/milestones", s.handleListMilestones)
	mux.HandleFunc("GET /milestones", s.handleListAllMilestones)
	mux.HandleFunc("PATCH /milestones/{id}", s.handleUpdateMilestone)
	mux.HandleFunc("GET /transactions/{id}/timeline", s.handleListTimeline)

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		s.requestCount.Add(1)
		corr := r.Header.Get("X-Correlation-Id")
		if corr == "" {
			corr = domain.NewUUID()
		}
		w.Header().Set("X-Correlation-Id", corr)
		mux.ServeHTTP(w, r)
	})
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func (s *Server) handleHealth(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"service":   "transaction-go",
		"status":    "HEALTHY",
		"timestamp": time.Now().UTC().Format(time.RFC3339),
	})
}

func (s *Server) handleReady(w http.ResponseWriter, _ *http.Request) {
	if err := s.repo.Ping(); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "NOT_READY", "error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "READY"})
}

func (s *Server) handleMetrics(w http.ResponseWriter, _ *http.Request) {
	w.Header().Set("Content-Type", "text/plain; version=0.0.4")
	fmt.Fprintf(w, "# HELP transaction_go_requests_total Total HTTP requests\n")
	fmt.Fprintf(w, "# TYPE transaction_go_requests_total counter\n")
	fmt.Fprintf(w, "transaction_go_requests_total %d\n", s.requestCount.Load())
}

func (s *Server) handleListTransactions(w http.ResponseWriter, r *http.Request) {
	status := r.URL.Query().Get("status")
	items, err := s.repo.ListTransactions(status)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "count": len(items)})
}

func (s *Server) handleGetTransaction(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	tx, err := s.repo.GetTransaction(id)
	if err != nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "transaction not found"})
		return
	}
	milestones, _ := s.repo.ListMilestones(id)
	writeJSON(w, http.StatusOK, map[string]any{"transaction": tx, "milestones": milestones})
}

func (s *Server) handleCreateTransaction(w http.ResponseWriter, r *http.Request) {
	var req struct {
		PropertyID          string  `json:"propertyId"`
		ListingID           string  `json:"listingId"`
		CoordinatorID       string  `json:"coordinatorId"`
		OfficeID            string  `json:"officeId"`
		AcceptedOfferAmount float64 `json:"acceptedOfferAmount"`
		TargetCloseDate     string  `json:"targetCloseDate"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json payload"})
		return
	}
	if err := domain.ValidateNewTransaction(req.AcceptedOfferAmount, req.TargetCloseDate); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	now := time.Now().UTC()
	txID := domain.NewUUID()
	tx := domain.Transaction{
		ID:                  txID,
		TransactionNumber:   fmt.Sprintf("TX-%d-%s", now.Year(), strings.ToUpper(txID[0:4])),
		PropertyID:          req.PropertyID,
		ListingID:           req.ListingID,
		CoordinatorID:       req.CoordinatorID,
		OfficeID:            req.OfficeID,
		AcceptedOfferAmount: req.AcceptedOfferAmount,
		ContractDate:        now.Format("2006-01-02"),
		TargetCloseDate:     req.TargetCloseDate,
		Status:              domain.StatusOpen,
		CreatedAt:           now.Format(time.RFC3339),
	}
	milestones := domain.DefaultMilestones(txID, now)
	if err := s.repo.CreateTransaction(tx, milestones); err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	_ = s.repo.AddTimelineEvent(domain.TimelineEvent{
		ID:            domain.NewUUID(),
		TransactionID: txID,
		EventType:     "TRANSACTION_CREATED",
		Description:   fmt.Sprintf("Transaction %s opened for offer %.2f", tx.TransactionNumber, tx.AcceptedOfferAmount),
		CreatedBy:     req.CoordinatorID,
		CreatedAt:     now.Format(time.RFC3339),
	})
	writeJSON(w, http.StatusCreated, map[string]any{"transaction": tx, "milestones": milestones})
}

func (s *Server) handleListMilestones(w http.ResponseWriter, r *http.Request) {
	items, err := s.repo.ListMilestones(r.PathValue("id"))
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}

func (s *Server) handleListAllMilestones(w http.ResponseWriter, _ *http.Request) {
	txs, err := s.repo.ListTransactions("")
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	var all []domain.Milestone
	for _, tx := range txs {
		ms, err := s.repo.ListMilestones(tx.ID)
		if err == nil {
			all = append(all, ms...)
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": all})
}

func (s *Server) handleUpdateMilestone(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Status domain.MilestoneStatus `json:"status"`
		Notes  string                 `json:"notes"`
	}
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	m, err := s.repo.UpdateMilestone(r.PathValue("id"), req.Status, req.Notes)
	if err != nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, m)
}

func (s *Server) handleCloseTransaction(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	milestones, err := s.repo.ListMilestones(id)
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if err := domain.CanCloseTransaction(milestones); err != nil {
		writeJSON(w, http.StatusConflict, map[string]string{"error": err.Error()})
		return
	}
	if err := s.repo.UpdateTransactionStatus(id, domain.StatusClosed); err != nil {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": err.Error()})
		return
	}
	tx, _ := s.repo.GetTransaction(id)
	writeJSON(w, http.StatusOK, tx)
}

func (s *Server) handleListTimeline(w http.ResponseWriter, r *http.Request) {
	items, err := s.repo.ListTimelineEvents(r.PathValue("id"))
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items})
}
