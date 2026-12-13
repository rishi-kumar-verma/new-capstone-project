-- +goose Up
CREATE TABLE IF NOT EXISTS transactions (
    id UUID PRIMARY KEY,
    transaction_number VARCHAR(50) UNIQUE NOT NULL,
    property_id UUID NOT NULL,
    listing_id UUID NOT NULL,
    coordinator_id UUID,
    office_id UUID,
    accepted_offer_amount NUMERIC(18,2) NOT NULL,
    contract_date DATE NOT NULL,
    target_close_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS milestones (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    milestone_type VARCHAR(100) NOT NULL,
    due_date DATE NOT NULL,
    completed_date DATE,
    owner_id UUID,
    status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    notes TEXT
);

CREATE TABLE IF NOT EXISTS timeline_events (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    description TEXT,
    created_by UUID,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- +goose Down
DROP TABLE IF EXISTS timeline_events;
DROP TABLE IF EXISTS milestones;
DROP TABLE IF EXISTS transactions;
