package store

import (
	"database/sql"
	"errors"
	"fmt"
	"sync"
	"time"

	"brokerflow/transaction-go/internal/domain"
)

type Repository interface {
	ListTransactions(status string) ([]domain.Transaction, error)
	GetTransaction(id string) (*domain.Transaction, error)
	CreateTransaction(tx domain.Transaction, milestones []domain.Milestone) error
	UpdateTransactionStatus(id string, status domain.TransactionStatus) error
	ListMilestones(txID string) ([]domain.Milestone, error)
	UpdateMilestone(id string, status domain.MilestoneStatus, notes string) (*domain.Milestone, error)
	AddTimelineEvent(ev domain.TimelineEvent) error
	ListTimelineEvents(txID string) ([]domain.TimelineEvent, error)
	Ping() error
}

type MemoryRepo struct {
	mu           sync.RWMutex
	transactions map[string]domain.Transaction
	milestones   map[string]domain.Milestone
	events       []domain.TimelineEvent
}

func NewMemoryRepo() *MemoryRepo {
	txID := "99999999-9999-9999-9999-999999999901"
	m := &MemoryRepo{
		transactions: map[string]domain.Transaction{
			txID: {
				ID:                  txID,
				TransactionNumber:   "TX-2026-0001",
				PropertyID:          "77777777-7777-7777-7777-777777777701",
				ListingID:           "88888888-8888-8888-8888-888888888801",
				CoordinatorID:       "22222222-2222-2222-2222-222222222202",
				OfficeID:            "33333333-3333-3333-3333-333333333301",
				AcceptedOfferAmount: 2425000,
				ContractDate:        "2026-12-01",
				TargetCloseDate:     "2027-01-15",
				Status:              domain.StatusInReview,
				CreatedAt:           time.Now().UTC().Format(time.RFC3339),
			},
		},
		milestones: map[string]domain.Milestone{
			"aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa1": {
				ID: "aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa1", TransactionID: txID,
				MilestoneType: "Earnest Money Deposit", DueDate: "2026-12-04",
				Status: domain.MilestoneCompleted, Notes: "Wire verified by escrow",
			},
			"aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa2": {
				ID: "aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa2", TransactionID: txID,
				MilestoneType: "Property Inspection Contingency", DueDate: "2026-12-14",
				Status: domain.MilestoneInProgress, Notes: "Inspector scheduled",
			},
		},
	}
	return m
}

func (r *MemoryRepo) Ping() error { return nil }

func (r *MemoryRepo) ListTransactions(status string) ([]domain.Transaction, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	out := make([]domain.Transaction, 0, len(r.transactions))
	for _, t := range r.transactions {
		if status == "" || string(t.Status) == status {
			out = append(out, t)
		}
	}
	return out, nil
}

func (r *MemoryRepo) GetTransaction(id string) (*domain.Transaction, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	t, ok := r.transactions[id]
	if !ok {
		return nil, errors.New("transaction not found")
	}
	return &t, nil
}

func (r *MemoryRepo) CreateTransaction(tx domain.Transaction, milestones []domain.Milestone) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.transactions[tx.ID] = tx
	for _, m := range milestones {
		r.milestones[m.ID] = m
	}
	return nil
}

func (r *MemoryRepo) UpdateTransactionStatus(id string, status domain.TransactionStatus) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	t, ok := r.transactions[id]
	if !ok {
		return errors.New("transaction not found")
	}
	t.Status = status
	r.transactions[id] = t
	return nil
}

func (r *MemoryRepo) ListMilestones(txID string) ([]domain.Milestone, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	var out []domain.Milestone
	for _, m := range r.milestones {
		if m.TransactionID == txID {
			out = append(out, m)
		}
	}
	return out, nil
}

func (r *MemoryRepo) UpdateMilestone(id string, status domain.MilestoneStatus, notes string) (*domain.Milestone, error) {
	r.mu.Lock()
	defer r.mu.Unlock()
	m, ok := r.milestones[id]
	if !ok {
		return nil, errors.New("milestone not found")
	}
	m.Status = status
	if notes != "" {
		m.Notes = notes
	}
	if status == domain.MilestoneCompleted {
		m.CompletedDate = time.Now().UTC().Format("2006-01-02")
	}
	r.milestones[id] = m
	return &m, nil
}

func (r *MemoryRepo) AddTimelineEvent(ev domain.TimelineEvent) error {
	r.mu.Lock()
	defer r.mu.Unlock()
	r.events = append(r.events, ev)
	return nil
}

func (r *MemoryRepo) ListTimelineEvents(txID string) ([]domain.TimelineEvent, error) {
	r.mu.RLock()
	defer r.mu.RUnlock()
	var out []domain.TimelineEvent
	for _, ev := range r.events {
		if ev.TransactionID == txID {
			out = append(out, ev)
		}
	}
	return out, nil
}

type PostgresRepo struct {
	db *sql.DB
}

func NewPostgresRepo(db *sql.DB) *PostgresRepo {
	return &PostgresRepo{db: db}
}

func (r *PostgresRepo) Ping() error { return r.db.Ping() }

func (r *PostgresRepo) ListTransactions(status string) ([]domain.Transaction, error) {
	query := `SELECT id::text, transaction_number, property_id::text, listing_id::text,
		COALESCE(coordinator_id::text,''), COALESCE(office_id::text,''),
		accepted_offer_amount::float8, contract_date::text, target_close_date::text, status, created_at::text
		FROM transactions`
	var rows *sql.Rows
	var err error
	if status != "" {
		rows, err = r.db.Query(query+` WHERE status = $1 ORDER BY created_at DESC`, status)
	} else {
		rows, err = r.db.Query(query + ` ORDER BY created_at DESC`)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []domain.Transaction{}
	for rows.Next() {
		var t domain.Transaction
		if err := rows.Scan(&t.ID, &t.TransactionNumber, &t.PropertyID, &t.ListingID,
			&t.CoordinatorID, &t.OfficeID, &t.AcceptedOfferAmount, &t.ContractDate,
			&t.TargetCloseDate, &t.Status, &t.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, t)
	}
	return out, rows.Err()
}

func (r *PostgresRepo) GetTransaction(id string) (*domain.Transaction, error) {
	var t domain.Transaction
	err := r.db.QueryRow(`SELECT id::text, transaction_number, property_id::text, listing_id::text,
		COALESCE(coordinator_id::text,''), COALESCE(office_id::text,''),
		accepted_offer_amount::float8, contract_date::text, target_close_date::text, status, created_at::text
		FROM transactions WHERE id = $1`, id).Scan(
		&t.ID, &t.TransactionNumber, &t.PropertyID, &t.ListingID,
		&t.CoordinatorID, &t.OfficeID, &t.AcceptedOfferAmount, &t.ContractDate,
		&t.TargetCloseDate, &t.Status, &t.CreatedAt,
	)
	if err != nil {
		return nil, err
	}
	return &t, nil
}

func (r *PostgresRepo) CreateTransaction(tx domain.Transaction, milestones []domain.Milestone) error {
	sqlTx, err := r.db.Begin()
	if err != nil {
		return err
	}
	defer sqlTx.Rollback()

	_, err = sqlTx.Exec(`INSERT INTO transactions (id, transaction_number, property_id, listing_id, coordinator_id, office_id, accepted_offer_amount, contract_date, target_close_date, status)
		VALUES ($1, $2, $3, $4, NULLIF($5,'')::uuid, NULLIF($6,'')::uuid, $7, $8, $9, $10)`,
		tx.ID, tx.TransactionNumber, tx.PropertyID, tx.ListingID, tx.CoordinatorID, tx.OfficeID,
		tx.AcceptedOfferAmount, tx.ContractDate, tx.TargetCloseDate, string(tx.Status),
	)
	if err != nil {
		return err
	}
	for _, m := range milestones {
		_, err = sqlTx.Exec(`INSERT INTO milestones (id, transaction_id, milestone_type, due_date, status, notes)
			VALUES ($1, $2, $3, $4, $5, $6)`,
			m.ID, m.TransactionID, m.MilestoneType, m.DueDate, string(m.Status), m.Notes,
		)
		if err != nil {
			return err
		}
	}
	return sqlTx.Commit()
}

func (r *PostgresRepo) UpdateTransactionStatus(id string, status domain.TransactionStatus) error {
	res, err := r.db.Exec(`UPDATE transactions SET status = $1 WHERE id = $2`, string(status), id)
	if err != nil {
		return err
	}
	n, _ := res.RowsAffected()
	if n == 0 {
		return fmt.Errorf("transaction %s not found", id)
	}
	return nil
}

func (r *PostgresRepo) ListMilestones(txID string) ([]domain.Milestone, error) {
	rows, err := r.db.Query(`SELECT id::text, transaction_id::text, milestone_type, due_date::text,
		COALESCE(completed_date::text,''), COALESCE(owner_id::text,''), status, COALESCE(notes,'')
		FROM milestones WHERE transaction_id = $1 ORDER BY due_date ASC`, txID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []domain.Milestone{}
	for rows.Next() {
		var m domain.Milestone
		if err := rows.Scan(&m.ID, &m.TransactionID, &m.MilestoneType, &m.DueDate, &m.CompletedDate, &m.OwnerID, &m.Status, &m.Notes); err != nil {
			return nil, err
		}
		out = append(out, m)
	}
	return out, rows.Err()
}

func (r *PostgresRepo) UpdateMilestone(id string, status domain.MilestoneStatus, notes string) (*domain.Milestone, error) {
	var completedDate sql.NullString
	if status == domain.MilestoneCompleted {
		completedDate = sql.NullString{String: time.Now().UTC().Format("2006-01-02"), Valid: true}
	}
	var m domain.Milestone
	err := r.db.QueryRow(`UPDATE milestones SET status = $1, notes = COALESCE(NULLIF($2,''), notes),
		completed_date = COALESCE($3::date, completed_date) WHERE id = $4
		RETURNING id::text, transaction_id::text, milestone_type, due_date::text, COALESCE(completed_date::text,''), COALESCE(owner_id::text,''), status, COALESCE(notes,'')`,
		string(status), notes, completedDate, id).Scan(
		&m.ID, &m.TransactionID, &m.MilestoneType, &m.DueDate, &m.CompletedDate, &m.OwnerID, &m.Status, &m.Notes,
	)
	if err != nil {
		return nil, err
	}
	return &m, nil
}

func (r *PostgresRepo) AddTimelineEvent(ev domain.TimelineEvent) error {
	_, err := r.db.Exec(`INSERT INTO timeline_events (id, transaction_id, event_type, description, created_by)
		VALUES ($1, $2, $3, $4, NULLIF($5,'')::uuid)`,
		ev.ID, ev.TransactionID, ev.EventType, ev.Description, ev.CreatedBy)
	return err
}

func (r *PostgresRepo) ListTimelineEvents(txID string) ([]domain.TimelineEvent, error) {
	rows, err := r.db.Query(`SELECT id::text, transaction_id::text, event_type, COALESCE(description,''), COALESCE(created_by::text,''), created_at::text
		FROM timeline_events WHERE transaction_id = $1 ORDER BY created_at DESC`, txID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []domain.TimelineEvent{}
	for rows.Next() {
		var ev domain.TimelineEvent
		if err := rows.Scan(&ev.ID, &ev.TransactionID, &ev.EventType, &ev.Description, &ev.CreatedBy, &ev.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, ev)
	}
	return out, rows.Err()
}
