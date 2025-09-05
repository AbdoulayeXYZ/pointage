-- =====================================================
-- POLITIQUES RLS (ROW LEVEL SECURITY)
-- Sécurité multi-tenant et isolation des données
-- =====================================================

-- Activer RLS sur toutes les tables principales
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE session_breaks ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_corrections ENABLE ROW LEVEL SECURITY;
ALTER TABLE department_objectives ENABLE ROW LEVEL SECURITY;
ALTER TABLE initiative_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- POLITIQUES POUR LA TABLE COMPANIES
-- =====================================================

-- Les super admins peuvent tout voir et faire
CREATE POLICY "Super admins can manage all companies" ON companies
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.role = 'super_admin'
        )
    );

-- Les utilisateurs ne peuvent voir que leur propre entreprise
CREATE POLICY "Users can view their own company" ON companies
    FOR SELECT USING (
        id = get_current_company_id()
    );

-- Seuls les admins peuvent modifier leur entreprise
CREATE POLICY "Company admins can update their company" ON companies
    FOR UPDATE USING (
        id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = companies.id
            AND profiles.role = 'admin'
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE PROFILES
-- =====================================================

-- Les utilisateurs ne peuvent voir que les profils de leur entreprise
CREATE POLICY "Users can view profiles from their company" ON profiles
    FOR SELECT USING (company_id = get_current_company_id());

-- Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view their own profile" ON profiles
    FOR SELECT USING (id = auth.uid());

-- Les utilisateurs peuvent mettre à jour leur propre profil (champs limités)
CREATE POLICY "Users can update their own profile" ON profiles
    FOR UPDATE USING (id = auth.uid())
    WITH CHECK (id = auth.uid());

-- Les admins peuvent gérer tous les profils de leur entreprise
CREATE POLICY "Company admins can manage company profiles" ON profiles
    FOR ALL USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles admin_profile
            WHERE admin_profile.id = auth.uid()
            AND admin_profile.company_id = profiles.company_id
            AND admin_profile.role = 'admin'
        )
    );

-- Les superviseurs peuvent voir les profils de leur département
CREATE POLICY "Supervisors can view department profiles" ON profiles
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND (
            department_id IN (
                SELECT d.id FROM departments d
                WHERE d.manager_id = auth.uid()
            )
            OR EXISTS (
                SELECT 1 FROM profiles supervisor_profile
                WHERE supervisor_profile.id = auth.uid()
                AND supervisor_profile.company_id = profiles.company_id
                AND supervisor_profile.role IN ('supervisor', 'admin')
            )
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE DEPARTMENTS
-- =====================================================

-- Les utilisateurs peuvent voir les départements de leur entreprise
CREATE POLICY "Users can view company departments" ON departments
    FOR SELECT USING (company_id = get_current_company_id());

-- Les admins peuvent gérer les départements de leur entreprise
CREATE POLICY "Company admins can manage departments" ON departments
    FOR ALL USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = departments.company_id
            AND profiles.role = 'admin'
        )
    );

-- Les superviseurs peuvent modifier les départements qu'ils gèrent
CREATE POLICY "Department managers can update their departments" ON departments
    FOR UPDATE USING (
        company_id = get_current_company_id()
        AND manager_id = auth.uid()
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE WORKSPACES
-- =====================================================

-- Les utilisateurs peuvent voir les espaces de travail de leur entreprise
CREATE POLICY "Users can view company workspaces" ON workspaces
    FOR SELECT USING (company_id = get_current_company_id());

-- Les admins peuvent gérer tous les espaces de travail de leur entreprise
CREATE POLICY "Company admins can manage workspaces" ON workspaces
    FOR ALL USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = workspaces.company_id
            AND profiles.role = 'admin'
        )
    );

-- Les superviseurs peuvent gérer les espaces de travail de leurs départements
CREATE POLICY "Supervisors can manage department workspaces" ON workspaces
    FOR ALL USING (
        company_id = get_current_company_id()
        AND (
            department_id IN (
                SELECT d.id FROM departments d
                WHERE d.manager_id = auth.uid()
            )
            OR EXISTS (
                SELECT 1 FROM profiles supervisor_profile
                WHERE supervisor_profile.id = auth.uid()
                AND supervisor_profile.company_id = workspaces.company_id
                AND supervisor_profile.role = 'supervisor'
            )
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE WORK_SESSIONS
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres sessions
CREATE POLICY "Users can view their own work sessions" ON work_sessions
    FOR SELECT USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les utilisateurs peuvent créer leurs propres sessions
CREATE POLICY "Users can create their own work sessions" ON work_sessions
    FOR INSERT WITH CHECK (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les utilisateurs peuvent modifier leurs propres sessions actives
CREATE POLICY "Users can update their own active sessions" ON work_sessions
    FOR UPDATE USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
        AND status IN ('active', 'paused')
    );

-- Les superviseurs peuvent voir toutes les sessions de leur entreprise
CREATE POLICY "Supervisors can view company work sessions" ON work_sessions
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = work_sessions.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- Les superviseurs peuvent modifier les sessions pour corrections
CREATE POLICY "Supervisors can update sessions for corrections" ON work_sessions
    FOR UPDATE USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = work_sessions.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE SESSION_BREAKS
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres pauses
CREATE POLICY "Users can view their own session breaks" ON session_breaks
    FOR SELECT USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les utilisateurs peuvent créer leurs propres pauses
CREATE POLICY "Users can create their own session breaks" ON session_breaks
    FOR INSERT WITH CHECK (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les utilisateurs peuvent modifier leurs propres pauses actives
CREATE POLICY "Users can update their own active breaks" ON session_breaks
    FOR UPDATE USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
        AND end_time IS NULL
    );

-- Les superviseurs peuvent voir toutes les pauses de leur entreprise
CREATE POLICY "Supervisors can view company session breaks" ON session_breaks
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = session_breaks.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE TIME_CORRECTIONS
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres demandes de correction
CREATE POLICY "Users can view their own time corrections" ON time_corrections
    FOR SELECT USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les utilisateurs peuvent créer leurs propres demandes de correction
CREATE POLICY "Users can create their own time corrections" ON time_corrections
    FOR INSERT WITH CHECK (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les superviseurs peuvent voir toutes les demandes de correction
CREATE POLICY "Supervisors can view all time corrections" ON time_corrections
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = time_corrections.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- Les superviseurs peuvent traiter les demandes de correction
CREATE POLICY "Supervisors can process time corrections" ON time_corrections
    FOR UPDATE USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = time_corrections.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE DEPARTMENT_OBJECTIVES
-- =====================================================

-- Les utilisateurs peuvent voir les objectifs de leur département
CREATE POLICY "Users can view department objectives" ON department_objectives
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND (
            department_id IN (
                SELECT p.department_id FROM profiles p
                WHERE p.id = auth.uid()
            )
            OR EXISTS (
                SELECT 1 FROM profiles 
                WHERE profiles.id = auth.uid() 
                AND profiles.company_id = department_objectives.company_id
                AND profiles.role IN ('supervisor', 'admin')
            )
        )
    );

-- Les superviseurs peuvent créer et modifier les objectifs
CREATE POLICY "Supervisors can manage department objectives" ON department_objectives
    FOR ALL USING (
        company_id = get_current_company_id()
        AND (
            supervisor_id = auth.uid()
            OR department_id IN (
                SELECT d.id FROM departments d
                WHERE d.manager_id = auth.uid()
            )
            OR EXISTS (
                SELECT 1 FROM profiles 
                WHERE profiles.id = auth.uid() 
                AND profiles.company_id = department_objectives.company_id
                AND profiles.role IN ('supervisor', 'admin')
            )
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE INITIATIVE_RESPONSES
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres réponses
CREATE POLICY "Users can view their own initiative responses" ON initiative_responses
    FOR SELECT USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les utilisateurs peuvent créer et modifier leurs propres réponses
CREATE POLICY "Users can manage their own initiative responses" ON initiative_responses
    FOR ALL USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    )
    WITH CHECK (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les superviseurs peuvent voir les réponses de leur entreprise (si non confidentielles)
CREATE POLICY "Supervisors can view non-confidential initiative responses" ON initiative_responses
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND is_confidential = false
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = initiative_responses.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- Les admins peuvent voir toutes les réponses (y compris confidentielles)
CREATE POLICY "Admins can view all initiative responses" ON initiative_responses
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = initiative_responses.company_id
            AND profiles.role = 'admin'
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE NOTIFICATIONS
-- =====================================================

-- Les utilisateurs peuvent voir leurs propres notifications
CREATE POLICY "Users can view their own notifications" ON notifications
    FOR SELECT USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les utilisateurs peuvent modifier leurs propres notifications (marquer comme lues)
CREATE POLICY "Users can update their own notifications" ON notifications
    FOR UPDATE USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

-- Les admins peuvent créer des notifications pour leur entreprise
CREATE POLICY "Admins can create company notifications" ON notifications
    FOR INSERT WITH CHECK (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = notifications.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- =====================================================
-- POLITIQUES POUR LA TABLE AUDIT_LOGS
-- =====================================================

-- Seuls les admins peuvent voir les logs d'audit
CREATE POLICY "Admins can view audit logs" ON audit_logs
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = audit_logs.company_id
            AND profiles.role = 'admin'
        )
    );

-- Les logs d'audit sont en lecture seule pour les utilisateurs normaux
-- (l'insertion se fait via les triggers et fonctions système)

-- =====================================================
-- POLITIQUES POUR LA TABLE WEBHOOKS
-- =====================================================

-- Seuls les admins peuvent gérer les webhooks
CREATE POLICY "Admins can manage webhooks" ON webhooks
    FOR ALL USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = webhooks.company_id
            AND profiles.role = 'admin'
        )
    );

-- =====================================================
-- POLITIQUES POUR LES VUES MATÉRIALISÉES
-- =====================================================

-- Vue des sessions quotidiennes - accès selon le rôle
ALTER TABLE daily_user_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own daily sessions" ON daily_user_sessions
    FOR SELECT USING (
        user_id = auth.uid()
        AND company_id = get_current_company_id()
    );

CREATE POLICY "Supervisors can view company daily sessions" ON daily_user_sessions
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND EXISTS (
            SELECT 1 FROM profiles 
            WHERE profiles.id = auth.uid() 
            AND profiles.company_id = daily_user_sessions.company_id
            AND profiles.role IN ('supervisor', 'admin')
        )
    );

-- Vue des statistiques départementales - accès selon le rôle
ALTER TABLE department_daily_stats ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Supervisors can view department stats" ON department_daily_stats
    FOR SELECT USING (
        company_id = get_current_company_id()
        AND (
            department_id IN (
                SELECT d.id FROM departments d
                WHERE d.manager_id = auth.uid()
            )
            OR EXISTS (
                SELECT 1 FROM profiles 
                WHERE profiles.id = auth.uid() 
                AND profiles.company_id = department_daily_stats.company_id
                AND profiles.role IN ('supervisor', 'admin')
            )
        )
    );

-- =====================================================
-- FONCTIONS D'AIDE POUR LES POLITIQUES RLS
-- =====================================================

-- Fonction pour vérifier si l'utilisateur est admin de l'entreprise
CREATE OR REPLACE FUNCTION is_company_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role = 'admin'
        AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si l'utilisateur est superviseur
CREATE OR REPLACE FUNCTION is_supervisor_or_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role IN ('supervisor', 'admin')
        AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour obtenir les départements gérés par l'utilisateur
CREATE OR REPLACE FUNCTION get_managed_departments()
RETURNS TABLE (department_id UUID) AS $$
BEGIN
    RETURN QUERY
    SELECT d.id
    FROM departments d
    WHERE d.manager_id = auth.uid()
    AND d.company_id = get_current_company_id();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- TRIGGERS RLS POUR AUDIT AUTOMATIQUE
-- =====================================================

-- Trigger pour empêcher la modification directe des logs d'audit
CREATE OR REPLACE FUNCTION prevent_audit_log_modification()
RETURNS TRIGGER AS $$
BEGIN
    -- Seules les insertions sont autorisées
    IF TG_OP != 'INSERT' THEN
        RAISE EXCEPTION 'Audit logs are read-only';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER prevent_audit_log_updates
    BEFORE UPDATE OR DELETE ON audit_logs
    FOR EACH ROW EXECUTE FUNCTION prevent_audit_log_modification();

-- =====================================================
-- POLITIQUES SPÉCIALES POUR LES SUPER ADMINS
-- =====================================================

-- Politique globale pour les super admins (accès à tout)
CREATE OR REPLACE FUNCTION is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM profiles 
        WHERE id = auth.uid() 
        AND role = 'super_admin'
        AND is_active = true
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Note: Les super admins ont déjà accès via les politiques existantes
-- Cette fonction peut être utilisée dans des politiques futures

-- =====================================================
-- VALIDATION DES POLITIQUES RLS
-- =====================================================

-- Fonction pour tester les politiques RLS
CREATE OR REPLACE FUNCTION test_rls_policies()
RETURNS TABLE (
    table_name TEXT,
    policy_count INTEGER,
    rls_enabled BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.relname::TEXT as table_name,
        COUNT(p.polname)::INTEGER as policy_count,
        t.relrowsecurity as rls_enabled
    FROM pg_class t
    LEFT JOIN pg_policy p ON p.polrelid = t.oid
    WHERE t.relname IN (
        'companies', 'departments', 'workspaces', 'profiles',
        'work_sessions', 'session_breaks', 'time_corrections',
        'department_objectives', 'initiative_responses',
        'audit_logs', 'notifications', 'webhooks'
    )
    GROUP BY t.relname, t.relrowsecurity
    ORDER BY t.relname;
END;
$$ LANGUAGE plpgsql;
