-- BrokerFlow Nexus: Multi-Database Schema & Seed Bootstrap
-- Runs after init-dbs.sql in PostgreSQL 16 container entrypoint.

\connect identity_db;
CREATE TABLE IF NOT EXISTS roles (
    id UUID PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role_id UUID NOT NULL,
    office_id UUID,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    last_login TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role_id);

INSERT INTO roles (id, name, description) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Administrator', 'Platform administration'),
  ('11111111-1111-1111-1111-111111111102', 'Transaction Coordinator', 'Transaction execution'),
  ('11111111-1111-1111-1111-111111111103', 'Compliance Broker', 'Compliance reviews'),
  ('11111111-1111-1111-1111-111111111104', 'Finance User', 'Commission and payout processing'),
  ('11111111-1111-1111-1111-111111111105', 'Office Manager', 'Brokerage operations'),
  ('11111111-1111-1111-1111-111111111106', 'Managing Broker', 'Governance and supervision'),
  ('11111111-1111-1111-1111-111111111107', 'Agent', 'Listings and transactions')
ON CONFLICT (name) DO NOTHING;

-- Demo users (password for all demo accounts: BrokerFlow2026!)
-- PBKDF2/scrypt hash verified by identity-node; seeded with deterministic salt+hash
INSERT INTO users (id, username, first_name, last_name, email, password_hash, role_id, office_id, status) VALUES
  ('22222222-2222-2222-2222-222222222201', 'admin', 'Alex', 'Morgan', 'admin@brokerflow.dev', 'scrypt:brokerflow_salt:e9f9d4c2c9d8b8c1f8a2a1e4d5c6b7a8', '11111111-1111-1111-1111-111111111101', '33333333-3333-3333-3333-333333333301', 'ACTIVE'),
  ('22222222-2222-2222-2222-222222222202', 'tc.elena', 'Elena', 'Rostova', 'tc@brokerflow.dev', 'scrypt:brokerflow_salt:e9f9d4c2c9d8b8c1f8a2a1e4d5c6b7a8', '11111111-1111-1111-1111-111111111102', '33333333-3333-3333-3333-333333333301', 'ACTIVE'),
  ('22222222-2222-2222-2222-222222222203', 'broker.marcus', 'Marcus', 'Vance', 'compliance@brokerflow.dev', 'scrypt:brokerflow_salt:e9f9d4c2c9d8b8c1f8a2a1e4d5c6b7a8', '11111111-1111-1111-1111-111111111103', '33333333-3333-3333-3333-333333333301', 'ACTIVE'),
  ('22222222-2222-2222-2222-222222222204', 'finance.priya', 'Priya', 'Nair', 'finance@brokerflow.dev', 'scrypt:brokerflow_salt:e9f9d4c2c9d8b8c1f8a2a1e4d5c6b7a8', '11111111-1111-1111-1111-111111111104', '33333333-3333-3333-3333-333333333301', 'ACTIVE'),
  ('22222222-2222-2222-2222-222222222205', 'office.daniel', 'Daniel', 'Cho', 'office@brokerflow.dev', 'scrypt:brokerflow_salt:e9f9d4c2c9d8b8c1f8a2a1e4d5c6b7a8', '11111111-1111-1111-1111-111111111105', '33333333-3333-3333-3333-333333333301', 'ACTIVE'),
  ('22222222-2222-2222-2222-222222222206', 'agent.sophia', 'Sophia', 'Alvarez', 'agent@brokerflow.dev', 'scrypt:brokerflow_salt:e9f9d4c2c9d8b8c1f8a2a1e4d5c6b7a8', '11111111-1111-1111-1111-111111111107', '33333333-3333-3333-3333-333333333301', 'ACTIVE')
ON CONFLICT (email) DO NOTHING;

\connect backoffice_db;
CREATE TABLE IF NOT EXISTS offices (
    id UUID PRIMARY KEY,
    office_code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    region VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
    id UUID PRIMARY KEY,
    office_id UUID NOT NULL,
    team_name VARCHAR(255) NOT NULL,
    leader_id UUID,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agents (
    id UUID PRIMARY KEY,
    office_id UUID NOT NULL,
    team_id UUID,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(50),
    hire_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS licenses (
    id UUID PRIMARY KEY,
    agent_id UUID NOT NULL,
    license_number VARCHAR(100) NOT NULL,
    state_code VARCHAR(20) NOT NULL,
    issue_date DATE NOT NULL,
    expiration_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE'
);

INSERT INTO offices (id, office_code, name, region, status) VALUES
  ('33333333-3333-3333-3333-333333333301', 'SF-HQ', 'San Francisco Flagship', 'West Coast', 'ACTIVE'),
  ('33333333-3333-3333-3333-333333333302', 'NYC-SOHO', 'Manhattan SoHo Brokerage', 'Northeast', 'ACTIVE')
ON CONFLICT (office_code) DO NOTHING;

INSERT INTO teams (id, office_id, team_name, status) VALUES
  ('44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 'Bay Area Luxury Group', 'ACTIVE'),
  ('44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333301', 'Peninsula Residential Team', 'ACTIVE'),
  ('44444444-4444-4444-4444-444444444403', '33333333-3333-3333-3333-333333333302', 'Downtown Penthouse Advisors', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

INSERT INTO agents (id, office_id, team_id, first_name, last_name, email, phone, hire_date, status) VALUES
  ('55555555-5555-5555-5555-555555555501', '33333333-3333-3333-3333-333333333301', '44444444-4444-4444-4444-444444444401', 'Sophia', 'Alvarez', 'agent@brokerflow.dev', '+1-415-555-0101', '2024-03-15', 'ACTIVE'),
  ('55555555-5555-5555-5555-555555555502', '33333333-3333-3333-3333-333333333302', '44444444-4444-4444-4444-444444444403', 'Liam', 'Kowalski', 'liam.k@brokerflow.dev', '+1-212-555-0144', '2023-11-01', 'ACTIVE')
ON CONFLICT (email) DO NOTHING;

INSERT INTO licenses (id, agent_id, license_number, state_code, issue_date, expiration_date, status) VALUES
  ('66666666-6666-6666-6666-666666666601', '55555555-5555-5555-5555-555555555501', 'DRE-02198452', 'CA', '2024-01-10', '2028-01-10', 'ACTIVE'),
  ('66666666-6666-6666-6666-666666666602', '55555555-5555-5555-5555-555555555502', 'NY-1040138821', 'NY', '2023-06-01', '2027-06-01', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

\connect property_db;
CREATE TABLE IF NOT EXISTS properties (
    id UUID PRIMARY KEY,
    mls_number VARCHAR(50),
    street_address TEXT NOT NULL,
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(25),
    property_type VARCHAR(100) NOT NULL,
    bedrooms INTEGER,
    bathrooms NUMERIC(5,2),
    square_feet INTEGER,
    listing_price NUMERIC(18,2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_properties_city ON properties(city);
CREATE INDEX IF NOT EXISTS idx_properties_mls ON properties(mls_number);

CREATE TABLE IF NOT EXISTS listings (
    id UUID PRIMARY KEY,
    property_id UUID NOT NULL,
    listing_agent_id UUID,
    seller_id UUID,
    list_date DATE,
    expiration_date DATE,
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS showings (
    id UUID PRIMARY KEY,
    listing_id UUID NOT NULL,
    scheduled_at TIMESTAMP NOT NULL,
    buyer_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'SCHEDULED',
    feedback TEXT
);

CREATE TABLE IF NOT EXISTS offers (
    id UUID PRIMARY KEY,
    listing_id UUID NOT NULL,
    buyer_id UUID,
    offer_amount NUMERIC(18,2) NOT NULL,
    submitted_at TIMESTAMP NOT NULL DEFAULT NOW(),
    status VARCHAR(50) NOT NULL DEFAULT 'SUBMITTED'
);

INSERT INTO properties (id, mls_number, street_address, city, state, postal_code, property_type, bedrooms, bathrooms, square_feet, listing_price) VALUES
  ('77777777-7777-7777-7777-777777777701', 'MLS-884120', '2140 Pacific Heights Blvd', 'San Francisco', 'CA', '94115', 'Single Family', 4, 3.5, 3150, 2450000.00),
  ('77777777-7777-7777-7777-777777777702', 'MLS-992310', '455 Mercer Street Apt 8B', 'New York', 'NY', '10013', 'Condominium', 2, 2.0, 1680, 1890000.00)
ON CONFLICT (id) DO NOTHING;

INSERT INTO listings (id, property_id, listing_agent_id, list_date, expiration_date, status) VALUES
  ('88888888-8888-8888-8888-888888888801', '77777777-7777-7777-7777-777777777701', '55555555-5555-5555-5555-555555555501', '2026-11-01', '2027-05-01', 'UNDER_CONTRACT'),
  ('88888888-8888-8888-8888-888888888802', '77777777-7777-7777-7777-777777777702', '55555555-5555-5555-5555-555555555502', '2026-11-15', '2027-05-15', 'ACTIVE')
ON CONFLICT (id) DO NOTHING;

\connect transaction_db;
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

INSERT INTO transactions (id, transaction_number, property_id, listing_id, coordinator_id, office_id, accepted_offer_amount, contract_date, target_close_date, status) VALUES
  ('99999999-9999-9999-9999-999999999901', 'TX-2026-0001', '77777777-7777-7777-7777-777777777701', '88888888-8888-8888-8888-888888888801', '22222222-2222-2222-2222-222222222202', '33333333-3333-3333-3333-333333333301', 2425000.00, '2026-12-01', '2027-01-15', 'IN_REVIEW')
ON CONFLICT (transaction_number) DO NOTHING;

INSERT INTO milestones (id, transaction_id, milestone_type, due_date, status, notes) VALUES
  ('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '99999999-9999-9999-9999-999999999901', 'Earnest Money Deposit', '2026-12-04', 'COMPLETED', 'Wire verified by escrow'),
  ('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '99999999-9999-9999-9999-999999999901', 'Property Inspection Contingency', '2026-12-14', 'IN_PROGRESS', 'Inspector scheduled'),
  ('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '99999999-9999-9999-9999-999999999901', 'Broker Compliance Sign-Off', '2027-01-05', 'PENDING', 'Awaiting signed disclosures'),
  ('aaaaaaa1-aaaa-aaaa-aaaa-aaaaaaaaaaa4', '99999999-9999-9999-9999-999999999901', 'Closing & Commission Disbursement', '2027-01-15', 'PENDING', 'Target closing date')
ON CONFLICT (id) DO NOTHING;

\connect compliance_db;
CREATE TABLE IF NOT EXISTS documents (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    document_type VARCHAR(100) NOT NULL,
    version INTEGER NOT NULL DEFAULT 1,
    file_name VARCHAR(255) NOT NULL,
    checksum VARCHAR(255) NOT NULL,
    storage_path TEXT NOT NULL,
    uploaded_by UUID,
    esign_status VARCHAR(50) DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    reviewer_id UUID,
    review_status VARCHAR(50) NOT NULL,
    comments TEXT,
    reviewed_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS checklists (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    required BOOLEAN NOT NULL DEFAULT TRUE,
    completed BOOLEAN NOT NULL DEFAULT FALSE,
    completed_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS audit_events (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    actor_id UUID,
    event_type VARCHAR(100) NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

\connect partner_db;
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

\connect commission_db;
CREATE TABLE IF NOT EXISTS commission_plans (
    id UUID PRIMARY KEY,
    plan_name VARCHAR(255) NOT NULL,
    effective_start DATE NOT NULL,
    effective_end DATE,
    brokerage_split NUMERIC(10,2) NOT NULL,
    agent_split NUMERIC(10,2) NOT NULL,
    team_split NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    cap_amount NUMERIC(18,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS calculations (
    id UUID PRIMARY KEY,
    transaction_id UUID NOT NULL,
    gross_commission NUMERIC(18,2) NOT NULL,
    brokerage_amount NUMERIC(18,2) NOT NULL,
    agent_amount NUMERIC(18,2) NOT NULL,
    team_amount NUMERIC(18,2) NOT NULL,
    calculated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payouts (
    id UUID PRIMARY KEY,
    calculation_id UUID NOT NULL,
    recipient_id UUID NOT NULL,
    amount NUMERIC(18,2) NOT NULL,
    approval_status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
    approved_by UUID,
    approved_at TIMESTAMP,
    payout_reference VARCHAR(255)
);

INSERT INTO commission_plans (id, plan_name, effective_start, effective_end, brokerage_split, agent_split, team_split, cap_amount) VALUES
  ('bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 'Standard 80/20 Split', '2026-01-01', '2027-12-31', 20.00, 80.00, 0.00, 25000.00),
  ('bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'Top Producer 90/10 Split', '2026-01-01', '2027-12-31', 10.00, 90.00, 0.00, 35000.00),
  ('bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb3', 'Team Cap 70/20/10 Split', '2026-01-01', '2027-12-31', 20.00, 70.00, 10.00, 20000.00)
ON CONFLICT (id) DO NOTHING;
