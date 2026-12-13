package main

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	_ "github.com/lib/pq"
)

type Property struct {
	ID            string  `json:"id"`
	MLSNumber     string  `json:"mlsNumber"`
	StreetAddress string  `json:"streetAddress"`
	City          string  `json:"city"`
	State         string  `json:"state"`
	PostalCode    string  `json:"postalCode"`
	PropertyType  string  `json:"propertyType"`
	Bedrooms      int     `json:"bedrooms"`
	Bathrooms     float64 `json:"bathrooms"`
	SquareFeet    int     `json:"squareFeet"`
	ListingPrice  float64 `json:"listingPrice"`
	CreatedAt     string  `json:"createdAt"`
}

type Listing struct {
	ID             string `json:"id"`
	PropertyID     string `json:"propertyId"`
	ListingAgentID string `json:"listingAgentId"`
	ListDate       string `json:"listDate"`
	ExpirationDate string `json:"expirationDate"`
	Status         string `json:"status"`
}

type Offer struct {
	ID          string  `json:"id"`
	ListingID   string  `json:"listingId"`
	BuyerID     string  `json:"buyerId"`
	OfferAmount float64 `json:"offerAmount"`
	SubmittedAt string  `json:"submittedAt"`
	Status      string  `json:"status"`
}

func newUUID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:])
}

func ValidateOffer(amount float64) error {
	if amount <= 0 {
		return errors.New("offerAmount must be positive")
	}
	return nil
}

type storeState struct {
	mu         sync.RWMutex
	db         *sql.DB
	properties map[string]Property
	listings   map[string]Listing
	offers     map[string]Offer
	reqCount   atomic.Int64
}

func newStoreState(db *sql.DB) *storeState {
	p1 := "77777777-7777-7777-7777-777777777701"
	p2 := "77777777-7777-7777-7777-777777777702"
	l1 := "88888888-8888-8888-8888-888888888801"
	l2 := "88888888-8888-8888-8888-888888888802"
	return &storeState{
		db: db,
		properties: map[string]Property{
			p1: {ID: p1, MLSNumber: "MLS-884120", StreetAddress: "2140 Pacific Heights Blvd", City: "San Francisco", State: "CA", PostalCode: "94115", PropertyType: "Single Family", Bedrooms: 4, Bathrooms: 3.5, SquareFeet: 3150, ListingPrice: 2450000, CreatedAt: time.Now().UTC().Format(time.RFC3339)},
			p2: {ID: p2, MLSNumber: "MLS-992310", StreetAddress: "455 Mercer Street Apt 8B", City: "New York", State: "NY", PostalCode: "10013", PropertyType: "Condominium", Bedrooms: 2, Bathrooms: 2.0, SquareFeet: 1680, ListingPrice: 1890000, CreatedAt: time.Now().UTC().Format(time.RFC3339)},
		},
		listings: map[string]Listing{
			l1: {ID: l1, PropertyID: p1, ListingAgentID: "55555555-5555-5555-5555-555555555501", ListDate: "2026-11-01", ExpirationDate: "2027-05-01", Status: "UNDER_CONTRACT"},
			l2: {ID: l2, PropertyID: p2, ListingAgentID: "55555555-5555-5555-5555-555555555502", ListDate: "2026-11-15", ExpirationDate: "2027-05-15", Status: "ACTIVE"},
		},
		offers: map[string]Offer{},
	}
}

func writeJSON(w http.ResponseWriter, code int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(v)
}

func (s *storeState) routes() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, _ *http.Request) {
		writeJSON(w, http.StatusOK, map[string]string{"service": "property-go", "status": "HEALTHY"})
	})
	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, _ *http.Request) {
		if s.db != nil {
			if err := s.db.Ping(); err != nil {
				writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "NOT_READY"})
				return
			}
		}
		writeJSON(w, http.StatusOK, map[string]string{"status": "READY"})
	})
	mux.HandleFunc("GET /metrics", func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "text/plain")
		fmt.Fprintf(w, "property_go_requests_total %d\n", s.reqCount.Load())
	})
	mux.HandleFunc("GET /properties", s.listProperties)
	mux.HandleFunc("POST /properties", s.createProperty)
	mux.HandleFunc("GET /listings", s.listListings)
	mux.HandleFunc("POST /listings", s.createListing)
	mux.HandleFunc("GET /offers", s.listOffers)
	mux.HandleFunc("POST /offers", s.createOffer)
	mux.HandleFunc("POST /offers/{id}/accept", s.acceptOffer)

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		s.reqCount.Add(1)
		mux.ServeHTTP(w, r)
	})
}

func (s *storeState) listProperties(w http.ResponseWriter, r *http.Request) {
	city := strings.ToLower(r.URL.Query().Get("city"))
	if s.db != nil {
		rows, err := s.db.Query(`SELECT id::text, COALESCE(mls_number,''), street_address, city, state, COALESCE(postal_code,''), property_type, COALESCE(bedrooms,0), COALESCE(bathrooms::float8,0), COALESCE(square_feet,0), listing_price::float8, created_at::text FROM properties ORDER BY created_at DESC`)
		if err == nil {
			defer rows.Close()
			var items []Property
			for rows.Next() {
				var p Property
				if err := rows.Scan(&p.ID, &p.MLSNumber, &p.StreetAddress, &p.City, &p.State, &p.PostalCode, &p.PropertyType, &p.Bedrooms, &p.Bathrooms, &p.SquareFeet, &p.ListingPrice, &p.CreatedAt); err == nil {
					if city == "" || strings.Contains(strings.ToLower(p.City), city) {
						items = append(items, p)
					}
				}
			}
			writeJSON(w, http.StatusOK, map[string]any{"items": items, "count": len(items)})
			return
		}
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	var items []Property
	for _, p := range s.properties {
		if city == "" || strings.Contains(strings.ToLower(p.City), city) {
			items = append(items, p)
		}
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "count": len(items)})
}

func (s *storeState) createProperty(w http.ResponseWriter, r *http.Request) {
	var p Property
	if err := json.NewDecoder(r.Body).Decode(&p); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	p.ID = newUUID()
	p.CreatedAt = time.Now().UTC().Format(time.RFC3339)
	if p.MLSNumber == "" {
		p.MLSNumber = "MLS-" + strings.ToUpper(p.ID[0:6])
	}
	if s.db != nil {
		_, err := s.db.Exec(`INSERT INTO properties (id, mls_number, street_address, city, state, postal_code, property_type, bedrooms, bathrooms, square_feet, listing_price) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
			p.ID, p.MLSNumber, p.StreetAddress, p.City, p.State, p.PostalCode, p.PropertyType, p.Bedrooms, p.Bathrooms, p.SquareFeet, p.ListingPrice)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
	} else {
		s.mu.Lock()
		s.properties[p.ID] = p
		s.mu.Unlock()
	}
	writeJSON(w, http.StatusCreated, p)
}

func (s *storeState) listListings(w http.ResponseWriter, _ *http.Request) {
	if s.db != nil {
		rows, err := s.db.Query(`SELECT id::text, property_id::text, COALESCE(listing_agent_id::text,''), COALESCE(list_date::text,''), COALESCE(expiration_date::text,''), status FROM listings ORDER BY created_at DESC`)
		if err == nil {
			defer rows.Close()
			var items []Listing
			for rows.Next() {
				var l Listing
				if err := rows.Scan(&l.ID, &l.PropertyID, &l.ListingAgentID, &l.ListDate, &l.ExpirationDate, &l.Status); err == nil {
					items = append(items, l)
				}
			}
			writeJSON(w, http.StatusOK, map[string]any{"items": items, "count": len(items)})
			return
		}
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	var items []Listing
	for _, l := range s.listings {
		items = append(items, l)
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "count": len(items)})
}

func (s *storeState) createListing(w http.ResponseWriter, r *http.Request) {
	var l Listing
	if err := json.NewDecoder(r.Body).Decode(&l); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	l.ID = newUUID()
	if l.ListDate == "" {
		l.ListDate = time.Now().UTC().Format("2006-01-02")
	}
	if l.Status == "" {
		l.Status = "ACTIVE"
	}
	if s.db != nil {
		_, err := s.db.Exec(`INSERT INTO listings (id, property_id, listing_agent_id, list_date, expiration_date, status) VALUES ($1,$2,NULLIF($3,'')::uuid,$4,$5,$6)`,
			l.ID, l.PropertyID, l.ListingAgentID, l.ListDate, l.ExpirationDate, l.Status)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
	} else {
		s.mu.Lock()
		s.listings[l.ID] = l
		s.mu.Unlock()
	}
	writeJSON(w, http.StatusCreated, l)
}

func (s *storeState) listOffers(w http.ResponseWriter, _ *http.Request) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	var items []Offer
	for _, o := range s.offers {
		items = append(items, o)
	}
	writeJSON(w, http.StatusOK, map[string]any{"items": items, "count": len(items)})
}

func (s *storeState) createOffer(w http.ResponseWriter, r *http.Request) {
	var o Offer
	if err := json.NewDecoder(r.Body).Decode(&o); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
		return
	}
	if err := ValidateOffer(o.OfferAmount); err != nil {
		writeJSON(w, http.StatusBadRequest, map[string]string{"error": err.Error()})
		return
	}
	o.ID = newUUID()
	o.SubmittedAt = time.Now().UTC().Format(time.RFC3339)
	o.Status = "SUBMITTED"
	if s.db != nil {
		_, err := s.db.Exec(`INSERT INTO offers (id, listing_id, buyer_id, offer_amount, status) VALUES ($1,$2,NULLIF($3,'')::uuid,$4,$5)`,
			o.ID, o.ListingID, o.BuyerID, o.OfferAmount, o.Status)
		if err != nil {
			writeJSON(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
			return
		}
	} else {
		s.mu.Lock()
		s.offers[o.ID] = o
		s.mu.Unlock()
	}
	writeJSON(w, http.StatusCreated, o)
}

func (s *storeState) acceptOffer(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if s.db != nil {
		var o Offer
		err := s.db.QueryRow(`UPDATE offers SET status = 'ACCEPTED' WHERE id = $1 RETURNING id::text, listing_id::text, COALESCE(buyer_id::text,''), offer_amount::float8, submitted_at::text, status`, id).Scan(
			&o.ID, &o.ListingID, &o.BuyerID, &o.OfferAmount, &o.SubmittedAt, &o.Status)
		if err != nil {
			writeJSON(w, http.StatusNotFound, map[string]string{"error": "offer not found"})
			return
		}
		_, _ = s.db.Exec(`UPDATE listings SET status = 'UNDER_CONTRACT' WHERE id = $1`, o.ListingID)
		writeJSON(w, http.StatusOK, o)
		return
	}
	s.mu.Lock()
	defer s.mu.Unlock()
	o, ok := s.offers[id]
	if !ok {
		writeJSON(w, http.StatusNotFound, map[string]string{"error": "offer not found"})
		return
	}
	o.Status = "ACCEPTED"
	s.offers[id] = o
	if l, ok := s.listings[o.ListingID]; ok {
		l.Status = "UNDER_CONTRACT"
		s.listings[o.ListingID] = l
	}
	writeJSON(w, http.StatusOK, o)
}

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "5004"
	}
	var db *sql.DB
	if dbURL := os.Getenv("DATABASE_URL"); dbURL != "" {
		if conn, err := sql.Open("postgres", dbURL); err == nil && conn.Ping() == nil {
			db = conn
		}
	}
	s := newStoreState(db)
	log.Printf("property-go listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, s.routes()))
}
