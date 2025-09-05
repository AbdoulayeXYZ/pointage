-- =====================================================
-- SCHEMA SIMPLIFIÉ POUR POSTGRESQL STANDARD
-- Version adaptée sans les dépendances Supabase
-- =====================================================

-- Extensions nécessaires
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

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

-- Table des utilisateurs étendue (remplace le profil Supabase)
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- =====================================================
-- 3. INDEXES POUR PERFORMANCE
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

-- =====================================================
-- 4. FONCTIONS UTILITAIRES SIMPLIFIÉES
-- =====================================================

-- Fonction pour obtenir l'ID de l'entreprise de l'utilisateur connecté
-- Note: Dans ce contexte simple, on suppose que l'utilisateur actuel est passé en paramètre
CREATE OR REPLACE FUNCTION get_current_company_id_for_user(user_id UUID)
RETURNS UUID AS $$
DECLARE
    company_uuid UUID;
BEGIN
    SELECT company_id INTO company_uuid 
    FROM profiles 
    WHERE id = user_id;
    
    RETURN company_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 5. DONNÉES DE TEST (OPTIONNEL)
-- =====================================================

-- Créer une entreprise de test
INSERT INTO companies (name, slug, max_users, max_workspaces) 
VALUES ('Art Beau', 'artbeau', 50, 20)
ON CONFLICT (slug) DO NOTHING;

-- Obtenir l'ID de l'entreprise créée
DO $$
DECLARE
    company_uuid UUID;
    dept_uuid UUID;
    workspace_uuid UUID;
    user_uuid UUID;
BEGIN
    -- Récupérer l'ID de l'entreprise
    SELECT id INTO company_uuid FROM companies WHERE slug = 'artbeau';
    
    -- Créer un département de test
    INSERT INTO departments (company_id, name, description)
    VALUES (company_uuid, 'Atelier Principal', 'Département principal de production')
    ON CONFLICT (company_id, name) DO NOTHING
    RETURNING id INTO dept_uuid;
    
    -- Si le département existe déjà, récupérer son ID
    IF dept_uuid IS NULL THEN
        SELECT id INTO dept_uuid FROM departments WHERE company_id = company_uuid AND name = 'Atelier Principal';
    END IF;
    
    -- Créer un espace de travail de test
    INSERT INTO workspaces (company_id, department_id, name, location, capacity, qr_code)
    VALUES (company_uuid, dept_uuid, 'Poste 1', 'Atelier - Zone A', 2, 'QR_POSTE1_' || uuid_generate_v4()::text)
    ON CONFLICT (company_id, name) DO NOTHING;
    
    -- Créer un utilisateur admin de test
    INSERT INTO profiles (
        company_id, 
        department_id, 
        first_name, 
        last_name, 
        email, 
        role,
        employee_id
    )
    VALUES (
        company_uuid, 
        dept_uuid, 
        'Admin', 
        'Test', 
        'admin@artbeau.com', 
        'admin',
        'ADM001'
    )
    ON CONFLICT (email) DO NOTHING;
END $$;

COMMIT;
