-- +goose Up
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

-- +goose Down
DROP TABLE IF EXISTS offers;
DROP TABLE IF EXISTS showings;
DROP TABLE IF EXISTS listings;
DROP TABLE IF EXISTS properties;
