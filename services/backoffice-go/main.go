package main

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"os"
	"sync"
	"sync/atomic"
	"time"

	_ "github.com/lib/pq"
)

type Office struct {
	ID         string `json:"id"`
	OfficeCode string `json:"officeCode"`
	Name       string `json:"name"`
	Region     string `json:"region"`
	Status     string `json:"status"`
}

type Agent struct {
	ID        string `json:"id"`
	OfficeID  string `json:"officeId"`
	TeamID    string `json:"teamId,omitempty"`
	FirstName string `json:"firstName"`
	LastName  string `json:"lastName"`
	Email     string `json:"email"`
	Phone     string `json:"phone,omitempty"`
	HireDate  string `json:"hireDate"`
	Status    string `json:"status"`
}

type License struct {
	ID             string `json:"id"`
	AgentID        string `json:"agentId"`
	LicenseNumber  string `json:"licenseNumber"`
	StateCode      string `json:"stateCode"`
	IssueDate      string `json:"issueDate"`
	ExpirationDate string `json:"expirationDate"`
	Status         string `json:"status"`
}

func newUUID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:])
}

func IsLicenseValid(expirationDate string, now time.Time) bool {
	exp, err := time.Parse("2006-01-02", expirationDate)
	if err != nil {
		return false
	}
	return exp.After(now)
}

type backOfficeServer struct {
	mu       sync.RWMutex
	db       *sql.DB
	offices  []Office
	agents   []Agent
	licenses []License
	reqCount atomic.Int64
}

func newBackOfficeServer(db *sql.DB) *backOfficeServer {
	return &backOfficeServer{
		db: db,
		offices: []Office{
			{ID: "33333333-3333-3333-3333-333333333301", OfficeCode: "SF-HQ", Name: "San Francisco Flagship", Region: "West Coast", Status: "ACTIVE"},
			{ID: "33333333-3333-3333-3333-333333333302", OfficeCode: "NYC-SOHO", Name: "Manhattan SoHo Brokerage", Region: "Northeast", Status: "ACTIVE"},
		},
		agents: []Agent{
			{ID: "55555555-5555-5555-5555-555555555501", OfficeID: "33333333-3333-3333-3333-333333333301", FirstName: "Sophia", LastName: "Alvarez", Email: "agent@brokerflow.dev", HireDate: "2024-03-15", Status: "ACTIVE"},
			{ID: "55555555-5555-5555-5555-555555555502", OfficeID: "33333333-3333-3333-3333-333333333302", FirstName: "Liam", LastName: "Kowalski", Email: "liam.k@brokerflow.dev", HireDate: "2023-11-01", Status: "ACTIVE"},
		},
		licenses: []License{
			{ID: "66666666-6666-6666-6666-666666666601", AgentID: "55555555-5555-5555-5555-555555555501", LicenseNumber: "DRE-02198452", StateCode: "CA", IssueDate: "2024-01-10", ExpirationDate: "2028-01-10", Status: "ACTIVE"},
		},
	}
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func (s *backOfficeServer) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"service": "backoffice-go", "status": "HEALTHY"})
	})
	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, _ *http.Request) {
		if s.db != nil && s.db.Ping() != nil {
			writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "NOT_READY"})
			return
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "READY"})
	})
	mux.HandleFunc("GET /metrics", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/plain")
		fmt.Fprintf(w, "backoffice_go_requests_total %d\n", s.reqCount.Load())
	})
	mux.HandleFunc("GET /offices", s.listOffices)
	mux.HandleFunc("GET /agents", s.listAgents)
	mux.HandleFunc("POST /agents", s.onboardAgent)
	mux.HandleFunc("GET /licenses", s.listLicenses)
	mux.HandleFunc("POST /licenses", s.registerLicense)

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		s.reqCount.Add(1)
		mux.ServeHTTP(w, r)
	})
}

func (s *backOfficeServer) listOffices(w http.ResponseWriter, _ *http.Request) {
	if s.db != nil {
		rows, err := s.db.Query(`SELECT id::text, office_code, name, COALESCE(region,''), status FROM offices`)
		if err == nil {
			defer rows.Close()
			var out []Office
			for rows.Next() {
				var o Office
				if rows.Scan(&o.ID, &o.OfficeCode, &o.Name, &o.Region, &o.Status) == nil {
					out = append(out, o)
				}
			}
			writeJSON(w, http.StatusOK, map[string]any{"items": out})
			return
		}
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	writeJSON(w, http.StatusOK, map[string]any{"items": s.offices})
}

func (s *backOfficeServer) listAgents(w http.ResponseWriter, _ *http.Request) {
	if s.db != nil {
		rows, err := s.db.Query(`SELECT id::text, office_id::text, COALESCE(team_id::text,''), first_name, last_name, email, COALESCE(phone,''), hire_date::text, status FROM agents ORDER BY created_at DESC`)
		if err == nil {
			defer rows.Close()
			var out []Agent
			for rows.Next() {
				var a Agent
				if rows.Scan(&a.ID, &a.OfficeID, &a.TeamID, &a.FirstName, &a.LastName, &a.Email, &a.Phone, &a.HireDate, &a.Status) == nil {
					out = append(out, a)
				}
			}
			writeJSON(w, http.StatusOK, map[string]any{"items": out})
			return
		}
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	writeJSON(w, http.StatusOK, map[string]any{"items": s.agents})
}

func (s *backOfficeServer) onboardAgent(w http.ResponseWriter, r *http.Request) {
	var a Agent
	if err := json.NewDecoder(r.Body).Decode(&a); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	a.ID = newUUID()
	if a.HireDate == "" {
		a.HireDate = time.Now().UTC().Format("2006-01-02")
	}
	a.Status = "ACTIVE"
	if s.db != nil {
		_, err := s.db.Exec(`INSERT INTO agents (id, office_id, team_id, first_name, last_name, email, phone, hire_date, status) VALUES ($1,$2,NULLIF($3,'')::uuid,$4,$5,$6,$7,$8,$9)`,
			a.ID, a.OfficeID, a.TeamID, a.FirstName, a.LastName, a.Email, a.Phone, a.HireDate, a.Status)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
	} else {
		s.mu.Lock()
		s.agents = append(s.agents, a)
		s.mu.Unlock()
	}
	writeJSON(w, http.StatusCreated, a)
}

func (s *backOfficeServer) listLicenses(w http.ResponseWriter, _ *http.Request) {
	if s.db != nil {
		rows, err := s.db.Query(`SELECT id::text, agent_id::text, license_number, state_code, issue_date::text, expiration_date::text, status FROM licenses`)
		if err == nil {
			defer rows.Close()
			var out []License
			for rows.Next() {
				var l License
				if rows.Scan(&l.ID, &l.AgentID, &l.LicenseNumber, &l.StateCode, &l.IssueDate, &l.ExpirationDate, &l.Status) == nil {
					out = append(out, l)
				}
			}
			writeJSON(w, http.StatusOK, map[string]any{"items": out})
			return
		}
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	writeJSON(w, http.StatusOK, map[string]any{"items": s.licenses})
}

func (s *backOfficeServer) registerLicense(w http.ResponseWriter, r *http.Request) {
	var l License
	if err := json.NewDecoder(r.Body).Decode(&l); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	l.ID = newUUID()
	if IsLicenseValid(l.ExpirationDate, time.Now().UTC()) {
		l.Status = "ACTIVE"
	} else {
		l.Status = "EXPIRED"
	}
	if s.db != nil {
		_, err := s.db.Exec(`INSERT INTO licenses (id, agent_id, license_number, state_code, issue_date, expiration_date, status) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
			l.ID, l.AgentID, l.LicenseNumber, l.StateCode, l.IssueDate, l.ExpirationDate, l.Status)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
	} else {
		s.mu.Lock()
		s.licenses = append(s.licenses, l)
		s.mu.Unlock()
	}
	writeJSON(w, http.StatusCreated, l)
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "5007"
	}
	var db *sql.DB
	if dbURL := os.Getenv("DATABASE_URL"); dbURL != "" {
		if conn, err := sql.Open("postgres", dbURL); err == nil && conn.Ping() == nil {
			db = conn
		}
	}
	srv := newBackOfficeServer(db)
	log.Printf("backoffice-go listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, srv.routes()))
}
