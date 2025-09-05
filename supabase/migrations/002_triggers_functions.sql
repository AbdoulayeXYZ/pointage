-- =====================================================
-- TRIGGERS ET FONCTIONS PL/pgSQL
-- Calculs automatiques, audit trail, notifications
-- =====================================================

-- =====================================================
-- 1. FONCTIONS UTILITAIRES
-- =====================================================

-- Fonction pour obtenir l'ID de l'entreprise de l'utilisateur connecté
CREATE OR REPLACE FUNCTION get_current_company_id()
RETURNS UUID AS $$
DECLARE
    company_uuid UUID;
BEGIN
    SELECT company_id INTO company_uuid 
    FROM profiles 
    WHERE id = auth.uid();
    
    RETURN company_uuid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour obtenir le profil utilisateur complet
CREATE OR REPLACE FUNCTION get_current_user_profile()
RETURNS TABLE (
    id UUID,
    company_id UUID,
    department_id UUID,
    role TEXT,
    first_name TEXT,
    last_name TEXT,
    email TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT p.id, p.company_id, p.department_id, p.role, p.first_name, p.last_name, p.email
    FROM profiles p
    WHERE p.id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 2. FONCTIONS DE CALCUL DES DURÉES
-- =====================================================

-- Fonction pour calculer les durées de session
CREATE OR REPLACE FUNCTION calculate_session_durations(session_id UUID)
RETURNS void AS $$
DECLARE
    session_record work_sessions%ROWTYPE;
    total_break_duration INTEGER := 0;
    total_duration INTEGER := 0;
    working_duration INTEGER := 0;
BEGIN
    -- Récupérer la session
    SELECT * INTO session_record FROM work_sessions WHERE id = session_id;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Calculer la durée totale
    IF session_record.end_time IS NOT NULL THEN
        total_duration := EXTRACT(EPOCH FROM (session_record.end_time - session_record.start_time))::INTEGER;
    ELSE
        -- Session active
        total_duration := EXTRACT(EPOCH FROM (NOW() - session_record.start_time))::INTEGER;
    END IF;
    
    -- Calculer le total des pauses
    SELECT COALESCE(SUM(duration), 0) INTO total_break_duration
    FROM session_breaks 
    WHERE session_id = session_record.id;
    
    -- Durée de travail effective
    working_duration := total_duration - total_break_duration;
    
    -- Mettre à jour la session
    UPDATE work_sessions 
    SET 
        total_duration = total_duration,
        pause_duration = total_break_duration,
        working_duration = working_duration,
        updated_at = NOW()
    WHERE id = session_id;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour terminer automatiquement les pauses
CREATE OR REPLACE FUNCTION end_session_break(session_id UUID)
RETURNS void AS $$
DECLARE
    break_record session_breaks%ROWTYPE;
    break_duration INTEGER;
BEGIN
    -- Trouver la pause active pour cette session
    SELECT * INTO break_record
    FROM session_breaks 
    WHERE session_id = end_session_break.session_id 
    AND end_time IS NULL 
    ORDER BY start_time DESC 
    LIMIT 1;
    
    IF FOUND THEN
        -- Calculer la durée de la pause
        break_duration := EXTRACT(EPOCH FROM (NOW() - break_record.start_time))::INTEGER;
        
        -- Terminer la pause
        UPDATE session_breaks 
        SET 
            end_time = NOW(),
            duration = break_duration,
            updated_at = NOW()
        WHERE id = break_record.id;
        
        -- Mettre à jour le statut de la session
        UPDATE work_sessions 
        SET 
            is_paused = false,
            pause_start_time = NULL,
            updated_at = NOW()
        WHERE id = end_session_break.session_id;
        
        -- Recalculer les durées de la session
        PERFORM calculate_session_durations(end_session_break.session_id);
    END IF;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 3. FONCTIONS D'AUDIT
-- =====================================================

-- Fonction générique pour créer des logs d'audit
CREATE OR REPLACE FUNCTION create_audit_log(
    p_action TEXT,
    p_resource_type TEXT,
    p_resource_id UUID,
    p_old_values JSONB DEFAULT NULL,
    p_new_values JSONB DEFAULT NULL
)
RETURNS void AS $$
DECLARE
    current_company_id UUID;
    current_user_id UUID;
BEGIN
    current_user_id := auth.uid();
    current_company_id := get_current_company_id();
    
    INSERT INTO audit_logs (
        company_id,
        user_id,
        action,
        resource_type,
        resource_id,
        old_values,
        new_values,
        ip_address,
        user_agent
    ) VALUES (
        current_company_id,
        current_user_id,
        p_action,
        p_resource_type,
        p_resource_id,
        p_old_values,
        p_new_values,
        inet_client_addr(),
        current_setting('request.headers', true)::json->>'user-agent'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 4. FONCTIONS DE NOTIFICATIONS
-- =====================================================

-- Fonction pour créer une notification
CREATE OR REPLACE FUNCTION create_notification(
    p_user_id UUID,
    p_type TEXT,
    p_title TEXT,
    p_message TEXT,
    p_data JSONB DEFAULT '{}',
    p_expires_hours INTEGER DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    notification_id UUID;
    user_company_id UUID;
    expires_at TIMESTAMPTZ := NULL;
BEGIN
    -- Obtenir l'ID de l'entreprise de l'utilisateur
    SELECT company_id INTO user_company_id FROM profiles WHERE id = p_user_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'User not found: %', p_user_id;
    END IF;
    
    -- Calculer l'expiration si spécifiée
    IF p_expires_hours IS NOT NULL THEN
        expires_at := NOW() + (p_expires_hours || ' hours')::INTERVAL;
    END IF;
    
    INSERT INTO notifications (
        company_id,
        user_id,
        type,
        title,
        message,
        data,
        expires_at
    ) VALUES (
        user_company_id,
        p_user_id,
        p_type,
        p_title,
        p_message,
        p_data,
        expires_at
    ) RETURNING id INTO notification_id;
    
    RETURN notification_id;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour notifier les superviseurs d'une demande de correction
CREATE OR REPLACE FUNCTION notify_supervisors_correction_request(correction_id UUID)
RETURNS void AS $$
DECLARE
    correction_record time_corrections%ROWTYPE;
    supervisor_record RECORD;
    user_name TEXT;
BEGIN
    -- Récupérer les détails de la correction
    SELECT tc.*, p.first_name || ' ' || p.last_name as employee_name
    INTO correction_record, user_name
    FROM time_corrections tc
    JOIN profiles p ON p.id = tc.user_id
    WHERE tc.id = correction_id;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Notifier tous les superviseurs du département
    FOR supervisor_record IN 
        SELECT p.id, p.first_name, p.last_name
        FROM profiles p
        WHERE p.company_id = correction_record.company_id
        AND p.role IN ('supervisor', 'admin')
        AND p.is_active = true
    LOOP
        PERFORM create_notification(
            supervisor_record.id,
            'approval',
            'Nouvelle demande de correction',
            user_name || ' demande une correction de temps.',
            jsonb_build_object(
                'correction_id', correction_id,
                'correction_type', correction_record.correction_type,
                'employee_name', user_name
            ),
            72 -- Expire dans 72h
        );
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- 5. TRIGGERS SUR WORK_SESSIONS
-- =====================================================

-- Trigger pour calculer automatiquement les durées
CREATE OR REPLACE FUNCTION trigger_calculate_session_durations()
RETURNS TRIGGER AS $$
BEGIN
    -- Recalculer les durées si la session est mise à jour
    IF TG_OP = 'UPDATE' THEN
        PERFORM calculate_session_durations(NEW.id);
        
        -- Audit log pour les modifications importantes
        IF OLD.status != NEW.status OR OLD.end_time IS DISTINCT FROM NEW.end_time THEN
            PERFORM create_audit_log(
                'session_updated',
                'work_session',
                NEW.id,
                to_jsonb(OLD),
                to_jsonb(NEW)
            );
        END IF;
    END IF;
    
    -- Log de création de session
    IF TG_OP = 'INSERT' THEN
        PERFORM create_audit_log(
            'session_created',
            'work_session',
            NEW.id,
            NULL,
            to_jsonb(NEW)
        );
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_work_sessions_calculate
    AFTER INSERT OR UPDATE ON work_sessions
    FOR EACH ROW EXECUTE FUNCTION trigger_calculate_session_durations();

-- =====================================================
-- 6. TRIGGERS SUR SESSION_BREAKS
-- =====================================================

-- Trigger pour calculer la durée des pauses
CREATE OR REPLACE FUNCTION trigger_calculate_break_duration()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND NEW.end_time IS NOT NULL AND OLD.end_time IS NULL THEN
        -- Pause terminée, calculer la durée
        NEW.duration := EXTRACT(EPOCH FROM (NEW.end_time - NEW.start_time))::INTEGER;
        
        -- Recalculer les durées de la session parent
        PERFORM calculate_session_durations(NEW.session_id);
        
        -- Audit log
        PERFORM create_audit_log(
            'break_ended',
            'session_break',
            NEW.id,
            to_jsonb(OLD),
            to_jsonb(NEW)
        );
    END IF;
    
    IF TG_OP = 'INSERT' THEN
        -- Nouvelle pause créée
        PERFORM create_audit_log(
            'break_started',
            'session_break',
            NEW.id,
            NULL,
            to_jsonb(NEW)
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_session_breaks_calculate
    AFTER INSERT OR UPDATE ON session_breaks
    FOR EACH ROW EXECUTE FUNCTION trigger_calculate_break_duration();

-- =====================================================
-- 7. TRIGGERS SUR TIME_CORRECTIONS
-- =====================================================

-- Trigger pour les demandes de correction
CREATE OR REPLACE FUNCTION trigger_time_corrections_workflow()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        -- Nouvelle demande de correction
        PERFORM create_audit_log(
            'correction_requested',
            'time_correction',
            NEW.id,
            NULL,
            to_jsonb(NEW)
        );
        
        -- Notifier les superviseurs
        PERFORM notify_supervisors_correction_request(NEW.id);
        
    ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
        -- Changement de statut
        PERFORM create_audit_log(
            'correction_status_changed',
            'time_correction',
            NEW.id,
            jsonb_build_object('status', OLD.status),
            jsonb_build_object('status', NEW.status, 'reviewer_notes', NEW.reviewer_notes)
        );
        
        -- Notifier l'employé du changement
        PERFORM create_notification(
            NEW.user_id,
            CASE 
                WHEN NEW.status = 'approved' THEN 'success'
                WHEN NEW.status = 'rejected' THEN 'error'
                ELSE 'info'
            END,
            'Demande de correction traitée',
            'Votre demande de correction a été ' || 
            CASE 
                WHEN NEW.status = 'approved' THEN 'approuvée'
                WHEN NEW.status = 'rejected' THEN 'rejetée'
                ELSE 'mise à jour'
            END,
            jsonb_build_object('correction_id', NEW.id, 'status', NEW.status)
        );
    END IF;
    
    RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_time_corrections_workflow
    AFTER INSERT OR UPDATE ON time_corrections
    FOR EACH ROW EXECUTE FUNCTION trigger_time_corrections_workflow();

-- =====================================================
-- 8. TRIGGERS POUR UPDATED_AT
-- =====================================================

-- Fonction générique pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION trigger_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Appliquer le trigger à toutes les tables avec updated_at
CREATE TRIGGER trigger_companies_updated_at
    BEFORE UPDATE ON companies
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_departments_updated_at
    BEFORE UPDATE ON departments
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_workspaces_updated_at
    BEFORE UPDATE ON workspaces
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_profiles_updated_at
    BEFORE UPDATE ON profiles
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_work_sessions_updated_at
    BEFORE UPDATE ON work_sessions
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_session_breaks_updated_at
    BEFORE UPDATE ON session_breaks
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_time_corrections_updated_at
    BEFORE UPDATE ON time_corrections
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_department_objectives_updated_at
    BEFORE UPDATE ON department_objectives
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_initiative_responses_updated_at
    BEFORE UPDATE ON initiative_responses
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

CREATE TRIGGER trigger_webhooks_updated_at
    BEFORE UPDATE ON webhooks
    FOR EACH ROW EXECUTE FUNCTION trigger_set_updated_at();

-- =====================================================
-- 9. FONCTIONS MÉTIER AVANCÉES
-- =====================================================

-- Fonction pour démarrer une nouvelle session
CREATE OR REPLACE FUNCTION start_work_session(
    p_workspace_id UUID,
    p_check_in_method TEXT DEFAULT 'qr_code',
    p_location JSONB DEFAULT NULL,
    p_degraded_mode BOOLEAN DEFAULT false,
    p_justification TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    session_id UUID;
    current_user_id UUID;
    current_company_id UUID;
    workspace_department_id UUID;
    active_sessions_count INTEGER;
BEGIN
    current_user_id := auth.uid();
    current_company_id := get_current_company_id();
    
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'User not authenticated';
    END IF;
    
    -- Vérifier s'il y a déjà une session active
    SELECT COUNT(*) INTO active_sessions_count
    FROM work_sessions
    WHERE user_id = current_user_id 
    AND status IN ('active', 'paused');
    
    IF active_sessions_count > 0 THEN
        RAISE EXCEPTION 'User already has an active session';
    END IF;
    
    -- Récupérer le département de l'espace de travail
    SELECT department_id INTO workspace_department_id
    FROM workspaces
    WHERE id = p_workspace_id AND company_id = current_company_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Workspace not found or access denied';
    END IF;
    
    -- Créer la nouvelle session
    INSERT INTO work_sessions (
        company_id,
        user_id,
        workspace_id,
        department_id,
        check_in_method,
        start_location,
        degraded_mode,
        justification
    ) VALUES (
        current_company_id,
        current_user_id,
        p_workspace_id,
        workspace_department_id,
        p_check_in_method,
        p_location,
        p_degraded_mode,
        p_justification
    ) RETURNING id INTO session_id;
    
    RETURN session_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour terminer une session
CREATE OR REPLACE FUNCTION end_work_session(
    p_session_id UUID,
    p_check_out_method TEXT DEFAULT 'qr_code',
    p_location JSONB DEFAULT NULL
)
RETURNS void AS $$
DECLARE
    session_record work_sessions%ROWTYPE;
BEGIN
    -- Récupérer la session
    SELECT * INTO session_record
    FROM work_sessions
    WHERE id = p_session_id 
    AND user_id = auth.uid()
    AND status IN ('active', 'paused');
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Session not found or already ended';
    END IF;
    
    -- Terminer toute pause en cours
    IF session_record.is_paused THEN
        PERFORM end_session_break(p_session_id);
    END IF;
    
    -- Terminer la session
    UPDATE work_sessions 
    SET 
        end_time = NOW(),
        status = 'completed',
        check_out_method = p_check_out_method,
        end_location = p_location,
        updated_at = NOW()
    WHERE id = p_session_id;
    
    -- Les durées seront calculées automatiquement par le trigger
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour démarrer une pause
CREATE OR REPLACE FUNCTION start_session_break(
    p_session_id UUID,
    p_break_type TEXT DEFAULT 'manual',
    p_reason TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    break_id UUID;
    session_record work_sessions%ROWTYPE;
BEGIN
    -- Vérifier que la session existe et est active
    SELECT * INTO session_record
    FROM work_sessions
    WHERE id = p_session_id 
    AND user_id = auth.uid()
    AND status = 'active'
    AND is_paused = false;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active session not found or already paused';
    END IF;
    
    -- Marquer la session comme en pause
    UPDATE work_sessions 
    SET 
        is_paused = true,
        pause_start_time = NOW(),
        updated_at = NOW()
    WHERE id = p_session_id;
    
    -- Créer l'enregistrement de pause
    INSERT INTO session_breaks (
        company_id,
        session_id,
        user_id,
        break_type,
        reason
    ) VALUES (
        session_record.company_id,
        p_session_id,
        auth.uid(),
        p_break_type,
        p_reason
    ) RETURNING id INTO break_id;
    
    RETURN break_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour reprendre après une pause
CREATE OR REPLACE FUNCTION end_session_break_by_session(p_session_id UUID)
RETURNS void AS $$
BEGIN
    -- Utiliser la fonction existante
    PERFORM end_session_break(p_session_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 10. FONCTIONS POUR DASHBOARD
-- =====================================================

-- Fonction pour récupérer les statistiques du dashboard employé
CREATE OR REPLACE FUNCTION get_employee_dashboard_stats(
    employee_id UUID,
    target_date DATE DEFAULT CURRENT_DATE
)
RETURNS JSON AS $$
DECLARE
    stats JSON;
    today_start TIMESTAMPTZ;
    today_end TIMESTAMPTZ;
BEGIN
    today_start := target_date::TIMESTAMPTZ;
    today_end := (target_date + INTERVAL '1 day')::TIMESTAMPTZ;
    
    WITH session_stats AS (
        SELECT 
            COUNT(*) as total_sessions,
            COUNT(*) FILTER (WHERE status = 'active') as active_sessions,
            COUNT(*) FILTER (WHERE status = 'paused') as paused_sessions,
            COUNT(*) FILTER (WHERE status = 'completed') as completed_sessions,
            COALESCE(SUM(working_duration), 0) as total_work_seconds,
            COALESCE(SUM(pause_duration), 0) as total_pause_seconds,
            MIN(start_time) as first_clock_in,
            MAX(COALESCE(end_time, NOW())) as last_activity
        FROM work_sessions
        WHERE user_id = employee_id
        AND start_time >= today_start
        AND start_time < today_end
    )
    SELECT json_build_object(
        'totalSessions', COALESCE(ss.total_sessions, 0),
        'activeSessions', COALESCE(ss.active_sessions, 0),
        'pausedSessions', COALESCE(ss.paused_sessions, 0),
        'completedSessions', COALESCE(ss.completed_sessions, 0),
        'totalWorkHours', ROUND(COALESCE(ss.total_work_seconds, 0)::DECIMAL / 3600, 2),
        'totalPauseHours', ROUND(COALESCE(ss.total_pause_seconds, 0)::DECIMAL / 3600, 2),
        'firstClockIn', ss.first_clock_in,
        'lastActivity', ss.last_activity,
        'efficiency', CASE 
            WHEN (ss.total_work_seconds + ss.total_pause_seconds) > 0 THEN
                ROUND((ss.total_work_seconds::DECIMAL / (ss.total_work_seconds + ss.total_pause_seconds)) * 100, 0)
            ELSE 0
        END
    ) INTO stats
    FROM session_stats ss;
    
    RETURN COALESCE(stats, '{}');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 11. TÂCHES PLANIFIÉES (à configurer avec pg_cron)
-- =====================================================

-- Fonction pour nettoyer les notifications expirées
CREATE OR REPLACE FUNCTION cleanup_expired_notifications()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM notifications 
    WHERE expires_at IS NOT NULL 
    AND expires_at < NOW();
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour rafraîchir les vues matérialisées
CREATE OR REPLACE FUNCTION refresh_daily_analytics()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY daily_user_sessions;
    REFRESH MATERIALIZED VIEW CONCURRENTLY department_daily_stats;
END;
$$ LANGUAGE plpgsql;

-- Fonction pour détecter les sessions abandonées
CREATE OR REPLACE FUNCTION detect_abandoned_sessions()
RETURNS void AS $$
DECLARE
    session_record RECORD;
    notification_id UUID;
BEGIN
    -- Sessions actives depuis plus de 12 heures
    FOR session_record IN
        SELECT ws.*, p.first_name, p.last_name, w.name as workspace_name
        FROM work_sessions ws
        JOIN profiles p ON p.id = ws.user_id
        JOIN workspaces w ON w.id = ws.workspace_id
        WHERE ws.status = 'active'
        AND ws.start_time < NOW() - INTERVAL '12 hours'
    LOOP
        -- Notifier les superviseurs
        SELECT create_notification(
            supervisor.id,
            'warning',
            'Session abandonnée détectée',
            session_record.first_name || ' ' || session_record.last_name || 
            ' a une session active depuis plus de 12h dans ' || session_record.workspace_name,
            jsonb_build_object(
                'session_id', session_record.id,
                'user_id', session_record.user_id,
                'workspace_name', session_record.workspace_name,
                'start_time', session_record.start_time
            ),
            24
        ) INTO notification_id
        FROM profiles supervisor
        WHERE supervisor.company_id = session_record.company_id
        AND supervisor.role IN ('supervisor', 'admin')
        AND supervisor.is_active = true;
    END LOOP;
END;
$$ LANGUAGE plpgsql;
