-- =====================================================
-- SCHEMA PRINCIPAL - ART'BEAU POINTAGE
-- Système de pointage multi-tenant avec Supabase
-- =====================================================

-- Extensions nécessaires
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements";

-- =====================================================
-- 1. TABLES SYSTÈME ET MULTI-TENANT
-- =====================================================

-- Table des entreprises (tenants)
CREATE TABLE companies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    logo_url TEXT,
    address JSONB,
    settings JSONB DEFAULT '{}',
    subscription_plan VARCHAR(50) DEFAULT 'free',
    subscription_status VARCHAR(20) DEFAULT 'active',
    max_users INTEGER DEFAULT 10,
    max_workspaces INTEGER DEFAULT 5,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    deleted_at TIMESTAMPTZ
);

-- Table des départements
CREATE TABLE departments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    color VARCHAR(7) DEFAULT '#1E40AF',
    manager_id UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(company_id, name)
);

-- Table des espaces de travail
CREATE TABLE workspaces (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    location VARCHAR(255),
    capacity INTEGER DEFAULT 1,
    current_occupancy INTEGER DEFAULT 0,
    qr_code TEXT UNIQUE NOT NULL,
    qr_code_url TEXT,
    is_active BOOLEAN DEFAULT true,
    last_activity TIMESTAMPTZ,
    settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(company_id, name)
);

-- Table des utilisateurs étendue (profile Supabase)
CREATE TABLE profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    employee_id VARCHAR(50),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'employee',
    avatar_url TEXT,
    phone VARCHAR(20),
    hire_date DATE,
    settings JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_role CHECK (role IN ('super_admin', 'admin', 'supervisor', 'employee')),
    UNIQUE(company_id, employee_id)
);

-- =====================================================
-- 2. TABLES DE POINTAGE ET SESSIONS
-- =====================================================

-- Table des sessions de travail
CREATE TABLE work_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    workspace_id UUID NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    
    -- Horaires
    start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_time TIMESTAMPTZ,
    
    -- Durées calculées (en secondes)
    total_duration INTEGER DEFAULT 0,
    pause_duration INTEGER DEFAULT 0,
    working_duration INTEGER DEFAULT 0,
    
    -- Status
    status VARCHAR(20) DEFAULT 'active',
    is_paused BOOLEAN DEFAULT false,
    pause_start_time TIMESTAMPTZ,
    
    -- Géolocalisation
    start_location JSONB,
    end_location JSONB,
    
    -- Mode de pointage
    check_in_method VARCHAR(20) DEFAULT 'qr_code',
    check_out_method VARCHAR(20),
    degraded_mode BOOLEAN DEFAULT false,
    justification TEXT,
    
    -- Métadonnées
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_status CHECK (status IN ('active', 'paused', 'completed', 'cancelled')),
    CONSTRAINT valid_check_method CHECK (check_in_method IN ('qr_code', 'manual', 'degraded', 'emergency'))
);

-- Table des pauses
CREATE TABLE session_breaks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    session_id UUID NOT NULL REFERENCES work_sessions(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    
    start_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    end_time TIMESTAMPTZ,
    duration INTEGER DEFAULT 0,
    break_type VARCHAR(20) DEFAULT 'manual',
    reason TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_break_type CHECK (break_type IN ('manual', 'lunch', 'automatic', 'emergency'))
);

-- Table des corrections de temps
CREATE TABLE time_corrections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    session_id UUID REFERENCES work_sessions(id) ON DELETE CASCADE,
    supervisor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    
    correction_type VARCHAR(20) NOT NULL,
    original_data JSONB NOT NULL,
    corrected_data JSONB NOT NULL,
    reason TEXT NOT NULL,
    
    status VARCHAR(20) DEFAULT 'pending',
    reviewed_at TIMESTAMPTZ,
    reviewer_notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_correction_type CHECK (correction_type IN ('time_adjust', 'missing_entry', 'break_adjust', 'workspace_change')),
    CONSTRAINT valid_status CHECK (status IN ('pending', 'approved', 'rejected', 'auto_approved'))
);

-- =====================================================
-- 3. TABLES DE GESTION ET OBJECTIFS
-- =====================================================

-- Table des objectifs départementaux
CREATE TABLE department_objectives (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    department_id UUID NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
    supervisor_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    
    title VARCHAR(255) NOT NULL,
    description TEXT,
    target_date DATE NOT NULL,
    priority VARCHAR(10) DEFAULT 'medium',
    status VARCHAR(20) DEFAULT 'active',
    progress INTEGER DEFAULT 0,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_priority CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    CONSTRAINT valid_status CHECK (status IN ('active', 'completed', 'cancelled', 'archived')),
    CONSTRAINT valid_progress CHECK (progress >= 0 AND progress <= 100)
);

-- Table des réponses aux questions d'initiative
CREATE TABLE initiative_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    
    question_text TEXT NOT NULL,
    response_text TEXT NOT NULL,
    week_start DATE NOT NULL,
    is_confidential BOOLEAN DEFAULT false,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(user_id, week_start)
);

-- =====================================================
-- 4. TABLES D'AUDIT ET NOTIFICATIONS
-- =====================================================

-- Table des logs d'audit
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    
    action VARCHAR(50) NOT NULL,
    resource_type VARCHAR(50) NOT NULL,
    resource_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address INET,
    user_agent TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Table des notifications
CREATE TABLE notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
    
    type VARCHAR(30) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    data JSONB DEFAULT '{}',
    
    is_read BOOLEAN DEFAULT false,
    read_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT valid_notification_type CHECK (type IN ('info', 'warning', 'error', 'success', 'approval', 'reminder'))
);

-- Table des webhooks
CREATE TABLE webhooks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    
    name VARCHAR(100) NOT NULL,
    url TEXT NOT NULL,
    events TEXT[] NOT NULL,
    secret_key TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    
    retry_count INTEGER DEFAULT 0,
    last_success_at TIMESTAMPTZ,
    last_error_at TIMESTAMPTZ,
    last_error TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 5. INDEXES POUR PERFORMANCE
-- =====================================================

-- Index principaux
CREATE INDEX idx_profiles_company_id ON profiles(company_id);
CREATE INDEX idx_profiles_department_id ON profiles(department_id);
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_role ON profiles(role);

CREATE INDEX idx_workspaces_company_id ON workspaces(company_id);
CREATE INDEX idx_workspaces_department_id ON workspaces(department_id);
CREATE INDEX idx_workspaces_qr_code ON workspaces(qr_code);
CREATE INDEX idx_workspaces_active ON workspaces(is_active);

CREATE INDEX idx_work_sessions_company_id ON work_sessions(company_id);
CREATE INDEX idx_work_sessions_user_id ON work_sessions(user_id);
CREATE INDEX idx_work_sessions_workspace_id ON work_sessions(workspace_id);
CREATE INDEX idx_work_sessions_status ON work_sessions(status);
CREATE INDEX idx_work_sessions_date ON work_sessions(DATE(start_time));
CREATE INDEX idx_work_sessions_active ON work_sessions(user_id, status) WHERE status IN ('active', 'paused');

CREATE INDEX idx_session_breaks_session_id ON session_breaks(session_id);
CREATE INDEX idx_session_breaks_user_id ON session_breaks(user_id);
CREATE INDEX idx_session_breaks_date ON session_breaks(DATE(start_time));

CREATE INDEX idx_time_corrections_company_id ON time_corrections(company_id);
CREATE INDEX idx_time_corrections_user_id ON time_corrections(user_id);
CREATE INDEX idx_time_corrections_status ON time_corrections(status);
CREATE INDEX idx_time_corrections_pending ON time_corrections(supervisor_id, status) WHERE status = 'pending';

CREATE INDEX idx_audit_logs_company_id ON audit_logs(company_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_action ON audit_logs(action);
CREATE INDEX idx_audit_logs_date ON audit_logs(DATE(created_at));

CREATE INDEX idx_notifications_user_unread ON notifications(user_id, is_read) WHERE is_read = false;
CREATE INDEX idx_notifications_type ON notifications(type);
CREATE INDEX idx_notifications_expires ON notifications(expires_at) WHERE expires_at IS NOT NULL;

-- Index pour les requêtes analytiques
CREATE INDEX idx_work_sessions_analytics ON work_sessions(company_id, department_id, DATE(start_time), status);
CREATE INDEX idx_department_objectives_active ON department_objectives(department_id, status) WHERE status = 'active';

-- =====================================================
-- 6. VUES MATÉRIALISÉES POUR ANALYTICS
-- =====================================================

-- Vue des sessions quotidiennes par utilisateur
CREATE MATERIALIZED VIEW daily_user_sessions AS
SELECT 
    ws.company_id,
    ws.user_id,
    DATE(ws.start_time) as work_date,
    COUNT(*) as session_count,
    SUM(ws.working_duration) as total_working_seconds,
    SUM(ws.pause_duration) as total_pause_seconds,
    SUM(ws.total_duration) as total_session_seconds,
    MIN(ws.start_time) as first_check_in,
    MAX(COALESCE(ws.end_time, NOW())) as last_activity,
    STRING_AGG(DISTINCT w.name, ', ') as workspaces_used
FROM work_sessions ws
JOIN workspaces w ON w.id = ws.workspace_id
WHERE ws.status IN ('completed', 'active')
GROUP BY ws.company_id, ws.user_id, DATE(ws.start_time);

-- Index pour la vue matérialisée
CREATE UNIQUE INDEX idx_daily_user_sessions_unique ON daily_user_sessions(company_id, user_id, work_date);
CREATE INDEX idx_daily_user_sessions_date ON daily_user_sessions(work_date);

-- Vue des statistiques par département
CREATE MATERIALIZED VIEW department_daily_stats AS
SELECT 
    d.company_id,
    d.id as department_id,
    d.name as department_name,
    DATE(ws.start_time) as work_date,
    COUNT(DISTINCT ws.user_id) as active_employees,
    COUNT(*) as total_sessions,
    AVG(ws.working_duration) as avg_working_duration,
    SUM(ws.working_duration) as total_working_seconds,
    COUNT(*) FILTER (WHERE ws.degraded_mode = true) as degraded_mode_count
FROM departments d
LEFT JOIN work_sessions ws ON ws.department_id = d.id
WHERE ws.start_time >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY d.company_id, d.id, d.name, DATE(ws.start_time);

CREATE UNIQUE INDEX idx_department_daily_stats_unique ON department_daily_stats(company_id, department_id, work_date);

-- Rafraîchissement automatique des vues matérialisées
CREATE OR REPLACE FUNCTION refresh_materialized_views()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY daily_user_sessions;
    REFRESH MATERIALIZED VIEW CONCURRENTLY department_daily_stats;
END;
$$ LANGUAGE plpgsql;
