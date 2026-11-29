-- 1. Tabel Tenants (Organisasi / Workspace)
CREATE TABLE IF NOT EXISTS tenants (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    -- [FIX] NFR-6.1: API Key disimpan sebagai hash (SHA-256), bukan plaintext
    -- Ini wajib sinkron dengan auth.routes.js yang sudah pakai api_key_hash
    api_key_hash VARCHAR(255) UNIQUE NOT NULL,
    telegram_chat_id VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Tabel Users (Autentikasi Dashboard)
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    -- [FIX] Tambah CHECK constraint untuk role
    role VARCHAR(50) NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'viewer')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Tabel Services (Target yang dipantau oleh Agent)
CREATE TABLE IF NOT EXISTS services (
    id SERIAL PRIMARY KEY,
    tenant_id INT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    -- [FIX] Tambah CHECK constraint untuk type
    type VARCHAR(50) NOT NULL CHECK (type IN ('HTTP', 'DOCKER')),
    endpoint_url TEXT,
    container_name VARCHAR(255),
    check_interval INT DEFAULT 30 CHECK (check_interval >= 10),
    -- [FIX] Tambah CHECK constraint untuk status (sesuai normalisasi di kode)
    status VARCHAR(20) NOT NULL DEFAULT 'UNKNOWN' CHECK (status IN ('HEALTHY', 'UNHEALTHY', 'UNKNOWN')),
    consecutive_failures INT NOT NULL DEFAULT 0,
    last_checked_at TIMESTAMPTZ,
    last_alerted_at TIMESTAMPTZ,
    -- [FIX] Tambah NOT NULL untuk konsistensi dengan tabel lain
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index untuk mempercepat query agent berdasarkan tenant
CREATE INDEX IF NOT EXISTS idx_services_tenant_id ON services(tenant_id);

-- [FIX] Index untuk query agregasi status di Dashboard Overview (US-009)
CREATE INDEX IF NOT EXISTS idx_services_tenant_status ON services(tenant_id, status);

-- 4. Tabel Service Logs
CREATE TABLE IF NOT EXISTS service_logs (
    id BIGSERIAL PRIMARY KEY,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
    -- [FIX] Tambah CHECK constraint untuk level
    level VARCHAR(20) NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'warn', 'error')),
    source VARCHAR(50) NOT NULL DEFAULT 'agent',
    message TEXT NOT NULL,
    meta JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index untuk query logs
CREATE INDEX IF NOT EXISTS idx_service_logs_tenant_created
    ON service_logs (tenant_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_service_logs_tenant_service_level
    ON service_logs (tenant_id, service_id, level, created_at DESC);

-- 5. [FIX] Tabel Audit Logs (FR-11 & SDD Section 3)
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    service_id INTEGER REFERENCES services(id) ON DELETE SET NULL,
    action_type VARCHAR(50) NOT NULL, -- Contoh: 'AUTO_RESTART', 'MANUAL_ROLLBACK', 'TENANT_CREATED'
    result VARCHAR(20) NOT NULL,      -- Contoh: 'SUCCESS', 'FAILED'
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_tenant_created ON audit_logs(tenant_id, created_at DESC);

-- 6. [FIX] Tabel Incidents (SDD Section 3 & US-009)
CREATE TABLE IF NOT EXISTS incidents (
    id SERIAL PRIMARY KEY,
    tenant_id INTEGER NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RESOLVED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_incidents_tenant_status ON incidents(tenant_id, status);
CREATE INDEX IF NOT EXISTS idx_incidents_tenant_service ON incidents(tenant_id, service_id, started_at DESC);