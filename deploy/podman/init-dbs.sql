-- BrokerFlow Nexus: Database-Per-Service Initialization (PostgreSQL 16)
-- Creates 7 isolated databases owned by their respective bounded microservices.

CREATE DATABASE identity_db;
CREATE DATABASE transaction_db;
CREATE DATABASE compliance_db;
CREATE DATABASE property_db;
CREATE DATABASE partner_db;
CREATE DATABASE commission_db;
CREATE DATABASE backoffice_db;
