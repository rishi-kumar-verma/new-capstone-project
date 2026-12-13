package domain

import (
	"crypto/rand"
	"errors"
	"fmt"
	"time"
)

type TransactionStatus string

const (
	StatusDraft        TransactionStatus = "DRAFT"
	StatusOpen         TransactionStatus = "OPEN"
	StatusPending      TransactionStatus = "PENDING"
	StatusInReview     TransactionStatus = "IN_REVIEW"
	StatusReadyToClose TransactionStatus = "READY_TO_CLOSE"
	StatusClosed       TransactionStatus = "CLOSED"
	StatusCancelled    TransactionStatus = "CANCELLED"
)

type MilestoneStatus string

const (
	MilestonePending    MilestoneStatus = "PENDING"
	MilestoneInProgress MilestoneStatus = "IN_PROGRESS"
	MilestoneBlocked    MilestoneStatus = "BLOCKED"
	MilestoneCompleted  MilestoneStatus = "COMPLETED"
	MilestoneWaived     MilestoneStatus = "WAIVED"
)

type Transaction struct {
	ID                  string            `json:"id"`
	TransactionNumber   string            `json:"transactionNumber"`
	PropertyID          string            `json:"propertyId"`
	ListingID           string            `json:"listingId"`
	CoordinatorID       string            `json:"coordinatorId"`
	OfficeID            string            `json:"officeId"`
	AcceptedOfferAmount float64           `json:"acceptedOfferAmount"`
	ContractDate        string            `json:"contractDate"`
	TargetCloseDate     string            `json:"targetCloseDate"`
	Status              TransactionStatus `json:"status"`
	CreatedAt           string            `json:"createdAt"`
}

type Milestone struct {
	ID            string          `json:"id"`
	TransactionID string          `json:"transactionId"`
	MilestoneType string          `json:"milestoneType"`
	DueDate       string          `json:"dueDate"`
	CompletedDate string          `json:"completedDate,omitempty"`
	OwnerID       string          `json:"ownerId,omitempty"`
	Status        MilestoneStatus `json:"status"`
	Notes         string          `json:"notes,omitempty"`
}

type TimelineEvent struct {
	ID            string `json:"id"`
	TransactionID string `json:"transactionId"`
	EventType     string `json:"eventType"`
	Description   string `json:"description"`
	CreatedBy     string `json:"createdBy"`
	CreatedAt     string `json:"createdAt"`
}

func NewUUID() string {
	b := make([]byte, 16)
	_, _ = rand.Read(b)
	b[6] = (b[6] & 0x0f) | 0x40
	b[8] = (b[8] & 0x3f) | 0x80
	return fmt.Sprintf("%x-%x-%x-%x-%x", b[0:4], b[4:6], b[6:8], b[8:10], b[10:])
}

func ValidateNewTransaction(offerAmount float64, targetCloseDate string) error {
	if offerAmount <= 0 {
		return errors.New("acceptedOfferAmount must be greater than zero")
	}
	if _, err := time.Parse("2006-01-02", targetCloseDate); err != nil {
		return errors.New("targetCloseDate must be YYYY-MM-DD")
	}
	return nil
}

func CanCloseTransaction(milestones []Milestone) error {
	for _, m := range milestones {
		if m.Status != MilestoneCompleted && m.Status != MilestoneWaived {
			return fmt.Errorf("milestone %q is still %s", m.MilestoneType, m.Status)
		}
	}
	return nil
}

func DefaultMilestones(txID string, contractDate time.Time) []Milestone {
	defs := []struct {
		name string
		days int
	}{
		{"Earnest Money Deposit", 3},
		{"Property Inspection Contingency", 10},
		{"Appraisal & Financing Clearance", 21},
		{"Broker Compliance Sign-Off", 25},
		{"Closing & Commission Disbursement", 30},
	}
	out := make([]Milestone, 0, len(defs))
	for _, d := range defs {
		out = append(out, Milestone{
			ID:            NewUUID(),
			TransactionID: txID,
			MilestoneType: d.name,
			DueDate:       contractDate.AddDate(0, 0, d.days).Format("2006-01-02"),
			Status:        MilestonePending,
		})
	}
	return out
}
