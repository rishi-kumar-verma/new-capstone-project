-- Alembic baseline migration for partner_db
CREATE TABLE IF NOT EXISTS partner_tasks (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    provider_type VARCHAR(50) NOT NULL,
    provider_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ASSIGNED',
    idempotency_key VARCHAR(255),
    assigned_at TIMESTAMP NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS partner_statuses (
    id UUID PRIMARY KEY,
    task_id UUID NOT NULL,
    status VARCHAR(50) NOT NULL,
    comments TEXT,
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
