# BrokerFlow Nexus — Database Schema Design

> Enterprise Multi-Database Architecture for Real Estate Brokerage Transaction Management

This document defines the logical and physical database design for **BrokerFlow Nexus**.

The platform follows a **Database-Per-Service** architecture to support domain isolation, independent deployments, service autonomy, scalability, and contract-driven communication across bounded contexts.

*(Zero-Java Stack: PostgreSQL 16 + Goose (Go), Prisma Migrate (Node.js), Alembic (Python))*

---

## Table of Contents

- [Overview](#overview)
- [Database Architecture](#database-architecture)
- [Database Design Principles](#database-design-principles)
- [Service Data Ownership](#service-data-ownership)
- [Identity Service Schema](#identity-service-schema)
- [Back Office Service Schema](#back-office-service-schema)
- [Property Service Schema](#property-service-schema)
- [Transaction Service Schema](#transaction-service-schema)
- [Compliance Service Schema](#compliance-service-schema)
- [Partner Service Schema](#partner-service-schema)
- [Commission Service Schema](#commission-service-schema)
- [Common Database Standards](#common-database-standards)
- [Indexing Strategy](#indexing-strategy)
- [Audit Strategy](#audit-strategy)
- [Data Retention Policy](#data-retention-policy)
- [Migration Strategy](#migration-strategy)
- [Seed Data Strategy](#seed-data-strategy)
- [Future Enhancements](#future-enhancements)
- [Vision](#vision)

---

## Overview

BrokerFlow Nexus uses PostgreSQL as the primary data store.

Each microservice owns its own database schema and data lifecycle.

All communication between services is performed through:

- Apache Thrift RPC
- HTTP APIs
- Event-driven integration (future enhancement)

No service directly accesses another service's database.

---

## Database Architecture

```text
PostgreSQL Cluster
│
├── identity_db
│
├── transaction_db
│
├── compliance_db
│
├── property_db
│
├── partner_db
│
├── commission_db
│
└── backoffice_db
```

---

## Database Design Principles

### Domain Ownership

Each service owns:

- Tables
- Migrations
- Indexes
- Constraints
- Data Lifecycle

### Service Independence

Rules:

- No cross-service table joins
- No shared database schemas
- No direct cross-service reads
- No shared repositories

### Integration Rules

All integrations occur through:

- Apache Thrift Contracts
- API Gateway
- Published Events (future)

### Reliability Requirements

- Idempotent Writes
- Transaction Safety
- Immutable Audit History
- Optimistic Concurrency Control
- Soft Delete Support

---

## Service Data Ownership

| Service | Database |
| :--- | :--- |
| Identity Service | `identity_db` |
| Transaction Service | `transaction_db` |
| Compliance Service | `compliance_db` |
| Property Service | `property_db` |
| Partner Service | `partner_db` |
| Commission Service | `commission_db` |
| Back Office Service | `backoffice_db` |

---

## Identity Service Schema

### Purpose

Provides:

- Authentication
- Authorization
- Role Management
- User Lifecycle

### `users`

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY,

    username VARCHAR(100) UNIQUE NOT NULL,
    first_name VARCHAR(100),
    last_name VARCHAR(100),

    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,

    role_id UUID NOT NULL,
    office_id UUID,

    status VARCHAR(50) NOT NULL,

    last_login TIMESTAMP,

    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);
```

#### Indexes

```sql
CREATE INDEX idx_users_email
ON users(email);

CREATE INDEX idx_users_role
ON users(role_id);
```

### `roles`

```sql
CREATE TABLE roles (
    id UUID PRIMARY KEY,

    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,

    created_at TIMESTAMP NOT NULL
);
```

#### Example Roles

```text
Administrator
Agent
Transaction Coordinator
Compliance Broker
Finance User
Managing Broker
Office Manager
```

---

## Back Office Service Schema

### Purpose

Manages brokerage organizational structure.

### `offices`

```sql
CREATE TABLE offices (
    id UUID PRIMARY KEY,

    office_code VARCHAR(50),
    name VARCHAR(255),

    region VARCHAR(100),
    status VARCHAR(50),

    created_at TIMESTAMP
);
```

### `teams`

```sql
CREATE TABLE teams (
    id UUID PRIMARY KEY,

    office_id UUID,
    team_name VARCHAR(255),

    leader_id UUID,

    status VARCHAR(50),

    created_at TIMESTAMP
);
```

### `agents`

```sql
CREATE TABLE agents (
    id UUID PRIMARY KEY,

    office_id UUID,
    team_id UUID,

    first_name VARCHAR(100),
    last_name VARCHAR(100),

    email VARCHAR(255),
    phone VARCHAR(50),

    hire_date DATE,

    status VARCHAR(50),

    created_at TIMESTAMP
);
```

### `licenses`

```sql
CREATE TABLE licenses (
    id UUID PRIMARY KEY,

    agent_id UUID,

    license_number VARCHAR(100),
    state_code VARCHAR(20),

    issue_date DATE,
    expiration_date DATE,

    status VARCHAR(50)
);
```

---

## Property Service Schema

### Purpose

Manages properties, listings, showings, and offers.

### `properties`

```sql
CREATE TABLE properties (
    id UUID PRIMARY KEY,

    mls_number VARCHAR(50),

    street_address TEXT,

    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(25),

    property_type VARCHAR(100),

    bedrooms INTEGER,
    bathrooms NUMERIC(5,2),

    square_feet INTEGER,

    listing_price NUMERIC(18,2),

    created_at TIMESTAMP
);
```

#### Indexes

```sql
CREATE INDEX idx_properties_city
ON properties(city);

CREATE INDEX idx_properties_mls
ON properties(mls_number);
```

### `listings`

```sql
CREATE TABLE listings (
    id UUID PRIMARY KEY,

    property_id UUID NOT NULL,

    listing_agent_id UUID,
    seller_id UUID,

    list_date DATE,
    expiration_date DATE,

    status VARCHAR(50),

    created_at TIMESTAMP
);
```

### `showings`

```sql
CREATE TABLE showings (
    id UUID PRIMARY KEY,

    listing_id UUID,

    scheduled_at TIMESTAMP,

    buyer_name VARCHAR(255),

    status VARCHAR(50),

    feedback TEXT
);
```

### `offers`

```sql
CREATE TABLE offers (
    id UUID PRIMARY KEY,

    listing_id UUID,

    buyer_id UUID,

    offer_amount NUMERIC(18,2),

    submitted_at TIMESTAMP,

    status VARCHAR(50)
);
```

---

## Transaction Service Schema

### Purpose

Manages transaction lifecycle execution.

### `transactions`

```sql
CREATE TABLE transactions (
    id UUID PRIMARY KEY,

    transaction_number VARCHAR(50) UNIQUE,

    property_id UUID,
    listing_id UUID,

    coordinator_id UUID,
    office_id UUID,

    accepted_offer_amount NUMERIC(18,2),

    contract_date DATE,
    target_close_date DATE,

    status VARCHAR(50),

    created_at TIMESTAMP
);
```

#### Transaction Status Examples

```text
Draft
Open
Pending
InReview
ReadyToClose
Closed
Cancelled
```

### `milestones`

```sql
CREATE TABLE milestones (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    milestone_type VARCHAR(100),

    due_date DATE,

    completed_date DATE,

    owner_id UUID,

    status VARCHAR(50),

    notes TEXT
);
```

### `timeline_events`

```sql
CREATE TABLE timeline_events (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    event_type VARCHAR(100),

    description TEXT,

    created_by UUID,

    created_at TIMESTAMP
);
```

---

## Compliance Service Schema

### Purpose

Tracks documents, reviews, approvals, and audit events.

### `documents`

```sql
CREATE TABLE documents (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    document_type VARCHAR(100),

    version INTEGER,

    file_name VARCHAR(255),

    checksum VARCHAR(255),

    storage_path TEXT,

    uploaded_by UUID,

    created_at TIMESTAMP
);
```

### `reviews`

```sql
CREATE TABLE reviews (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    reviewer_id UUID,

    review_status VARCHAR(50),

    comments TEXT,

    reviewed_at TIMESTAMP
);
```

### `checklists`

```sql
CREATE TABLE checklists (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    item_name VARCHAR(255),

    required BOOLEAN,

    completed BOOLEAN,

    completed_at TIMESTAMP
);
```

### `audit_events`

```sql
CREATE TABLE audit_events (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    actor_id UUID,

    event_type VARCHAR(100),

    details JSONB,

    created_at TIMESTAMP
);
```

---

## Partner Service Schema

### Purpose

Manages external transaction partners.

### `partner_tasks`

```sql
CREATE TABLE partner_tasks (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    provider_type VARCHAR(50),

    provider_name VARCHAR(255),

    status VARCHAR(50),

    assigned_at TIMESTAMP,

    completed_at TIMESTAMP
);
```

### `partner_statuses`

```sql
CREATE TABLE partner_statuses (
    id UUID PRIMARY KEY,

    task_id UUID,

    status VARCHAR(50),

    comments TEXT,

    updated_at TIMESTAMP
);
```

---

## Commission Service Schema

### Purpose

Handles commission calculations and payouts.

### `commission_plans`

```sql
CREATE TABLE commission_plans (
    id UUID PRIMARY KEY,

    plan_name VARCHAR(255),

    effective_start DATE,
    effective_end DATE,

    brokerage_split NUMERIC(10,2),
    agent_split NUMERIC(10,2),
    team_split NUMERIC(10,2),

    cap_amount NUMERIC(18,2)
);
```

### `calculations`

```sql
CREATE TABLE calculations (
    id UUID PRIMARY KEY,

    transaction_id UUID,

    gross_commission NUMERIC(18,2),

    brokerage_amount NUMERIC(18,2),
    agent_amount NUMERIC(18,2),
    team_amount NUMERIC(18,2),

    calculated_at TIMESTAMP
);
```

### `payouts`

```sql
CREATE TABLE payouts (
    id UUID PRIMARY KEY,

    calculation_id UUID,

    recipient_id UUID,

    amount NUMERIC(18,2),

    approval_status VARCHAR(50),

    approved_by UUID,

    approved_at TIMESTAMP,

    payout_reference VARCHAR(255)
);
```

---

## Common Database Standards

### Primary Keys

```sql
UUID PRIMARY KEY
```

### Timestamps

```sql
created_at TIMESTAMP
updated_at TIMESTAMP
```

### Soft Deletes

```sql
deleted_at TIMESTAMP NULL
```

### JSON Storage

Use PostgreSQL `JSONB` for Audit Details, Metadata, Integrations, and Settings.

---

## Indexing Strategy

Standard indexes:

- `PRIMARY KEY`
- `UNIQUE CONSTRAINTS`
- `FOREIGN REFERENCE FIELDS`
- `STATUS FIELDS`
- `SEARCHABLE ATTRIBUTES`

Examples: `email`, `transaction_number`, `mls_number`, `license_number`, `status`, `created_at`.

---

## Audit Strategy

Requirements:

- Immutable records
- Append-only audit events
- Actor tracking
- Timestamp tracking
- Event type classification

Every critical operation must produce an audit record.

---

## Data Retention Policy

| Data Type | Retention |
| :--- | :--- |
| Audit Logs | 7 Years |
| Transactions | Permanent |
| Documents | 7 Years |
| Commission Records | 7 Years |
| Authentication Logs | 2 Years |

---

## Migration Strategy

Each service owns its migrations.

| Service | Tool |
| :--- | :--- |
| Go | Goose |
| Node.js | Prisma Migrate |
| Python | Alembic |

All migrations are:

- Versioned
- Repeatable
- Automated
- CI/CD Validated

---

## Seed Data Strategy

Local development automatically loads:

| Data | Quantity |
| :--- | :--- |
| Offices | 2 |
| Teams | 3 |
| Agents | 20 |
| Properties | 500 |
| Transactions | 1000 |
| Listings | 500 |
| Commission Plans | 3 |

---

## Future Enhancements

- Read Replicas
- Event Sourcing
- CQRS Read Models
- Partitioned Transaction Tables
- Data Archiving Strategy
- Multi-Tenant Database Support
- Change Data Capture (CDC)
- Kafka Event Streaming
- AI Analytics Data Warehouse

---

## Vision

BrokerFlow Nexus uses a domain-driven database architecture that enforces strict service ownership, independent scaling, and contract-first integration.

The schema design supports:

- High scalability
- Service autonomy
- Operational auditability
- Regulatory compliance
- Secure brokerage operations
- Future cloud-native expansion

while maintaining complete separation between Property, Transaction, Compliance, Commission, Partner, Identity, and Back Office domains.
