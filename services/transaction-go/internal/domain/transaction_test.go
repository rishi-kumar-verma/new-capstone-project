package domain_test

import (
	"testing"
	"time"

	"brokerflow/transaction-go/internal/domain"
)

func TestValidateNewTransaction(t *testing.T) {
	if err := domain.ValidateNewTransaction(0, "2027-01-15"); err == nil {
		t.Fatal("expected error for zero offer amount")
	}
	if err := domain.ValidateNewTransaction(500000, "invalid-date"); err == nil {
		t.Fatal("expected error for invalid close date")
	}
	if err := domain.ValidateNewTransaction(500000, "2027-01-15"); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
}

func TestCanCloseTransaction(t *testing.T) {
	pending := []domain.Milestone{
		{MilestoneType: "Inspection", Status: domain.MilestoneCompleted},
		{MilestoneType: "Compliance", Status: domain.MilestonePending},
	}
	if err := domain.CanCloseTransaction(pending); err == nil {
		t.Fatal("expected conflict when milestone is pending")
	}

	ready := []domain.Milestone{
		{MilestoneType: "Inspection", Status: domain.MilestoneCompleted},
		{MilestoneType: "Waived Fee", Status: domain.MilestoneWaived},
	}
	if err := domain.CanCloseTransaction(ready); err != nil {
		t.Fatalf("expected closeable transaction, got %v", err)
	}
}

func TestDefaultMilestones(t *testing.T) {
	ms := domain.DefaultMilestones("tx-123", time.Date(2026, 12, 1, 0, 0, 0, 0, time.UTC))
	if len(ms) != 5 {
		t.Fatalf("expected 5 default milestones, got %d", len(ms))
	}
	if ms[0].DueDate != "2026-12-04" {
		t.Fatalf("expected first due date 2026-12-04, got %s", ms[0].DueDate)
	}
}
