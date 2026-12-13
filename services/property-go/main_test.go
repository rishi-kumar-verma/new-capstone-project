package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestValidateOffer(t *testing.T) {
	if err := ValidateOffer(0); err == nil {
		t.Fatal("expected error for zero offer")
	}
	if err := ValidateOffer(1500000); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
}

func TestOfferLifecycleHTTP(t *testing.T) {
	s := newStoreState(nil)
	handler := s.routes()

	body, _ := json.Marshal(map[string]any{
		"listingId":   "88888888-8888-8888-8888-888888888802",
		"offerAmount": 1850000,
	})
	req := httptest.NewRequest(http.MethodPost, "/offers", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}

	var created Offer
	_ = json.Unmarshal(rec.Body.Bytes(), &created)
	acceptReq := httptest.NewRequest(http.MethodPost, "/offers/"+created.ID+"/accept", nil)
	acceptRec := httptest.NewRecorder()
	handler.ServeHTTP(acceptRec, acceptReq)
	if acceptRec.Code != http.StatusOK {
		t.Fatalf("expected 200 on accept, got %d", acceptRec.Code)
	}
}
