package main

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestIsLicenseValid(t *testing.T) {
	now := time.Date(2026, 12, 13, 0, 0, 0, 0, time.UTC)
	if IsLicenseValid("2025-01-01", now) {
		t.Fatal("expected expired license to be invalid")
	}
	if !IsLicenseValid("2028-01-01", now) {
		t.Fatal("expected future license to be valid")
	}
}

func TestOnboardAgentHTTP(t *testing.T) {
	srv := newBackOfficeServer(nil)
	body, _ := json.Marshal(map[string]string{
		"officeId":  "33333333-3333-3333-3333-333333333301",
		"firstName": "Maya",
		"lastName":  "Patel",
		"email":     "maya@brokerflow.dev",
	})
	req := httptest.NewRequest(http.MethodPost, "/agents", bytes.NewReader(body))
	rec := httptest.NewRecorder()
	srv.routes().ServeHTTP(rec, req)
	if rec.Code != http.StatusCreated {
		t.Fatalf("expected 201, got %d", rec.Code)
	}
}
