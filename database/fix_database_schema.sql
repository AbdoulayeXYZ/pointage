-- =====================================================
-- MIGRATION RAPIDE - CORRECTIONS SCHÉMA DATABASE
-- Ajouter les colonnes manquantes et fonctions RPC
-- =====================================================

-- 1. Ajouter les colonnes manquantes à workspaces si elles n'existent pas
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'workspaces' AND column_name = 'current_occupancy') THEN
        ALTER TABLE workspaces ADD COLUMN current_occupancy INTEGER DEFAULT 0;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'workspaces' AND column_name = 'last_activity') THEN
        ALTER TABLE workspaces ADD COLUMN last_activity TIMESTAMPTZ;
    END IF;
END $$;

-- 2. Corriger les colonnes de work_sessions si nécessaires
DO $$
BEGIN
    -- Renommer created_at en start_time si elle existe
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'work_sessions' AND column_name = 'created_at') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'work_sessions' AND column_name = 'start_time') THEN
        ALTER TABLE work_sessions RENAME COLUMN created_at TO start_time;
    END IF;
    
    -- Renommer ended_at en end_time si elle existe
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'work_sessions' AND column_name = 'ended_at') 
       AND NOT EXISTS (SELECT 1 FROM information_schema.columns 
                       WHERE table_name = 'work_sessions' AND column_name = 'end_time') THEN
        ALTER TABLE work_sessions RENAME COLUMN ended_at TO end_time;
    END IF;
    
    -- Ajouter la colonne start_time si elle n'existe pas
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'work_sessions' AND column_name = 'start_time') THEN
        ALTER TABLE work_sessions ADD COLUMN start_time TIMESTAMPTZ NOT NULL DEFAULT NOW();
    END IF;
    
    -- Ajouter pause_start_time si elle n'existe pas
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'work_sessions' AND column_name = 'pause_start_time') THEN
        ALTER TABLE work_sessions ADD COLUMN pause_start_time TIMESTAMPTZ;
    END IF;
END $$;

-- 3. Créer la fonction get_employee_dashboard_stats si elle n'existe pas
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

-- 4. Créer des fonctions RPC simplifiées pour les sessions si elles n'existent pas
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
    
    -- Obtenir l'ID de l'entreprise
    SELECT company_id INTO current_company_id 
    FROM profiles 
    WHERE id = current_user_id;
    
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
        start_time,
        check_in_method,
        start_location,
        degraded_mode,
        justification,
        status
    ) VALUES (
        current_company_id,
        current_user_id,
        p_workspace_id,
        workspace_department_id,
        NOW(),
        p_check_in_method,
        p_location,
        p_degraded_mode,
        p_justification,
        'active'
    ) RETURNING id INTO session_id;
    
    -- Mettre à jour l'occupation de l'espace de travail
    UPDATE workspaces 
    SET 
        current_occupancy = COALESCE(current_occupancy, 0) + 1,
        last_activity = NOW()
    WHERE id = p_workspace_id;
    
    RETURN session_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION end_work_session(
    p_session_id UUID,
    p_check_out_method TEXT DEFAULT 'manual',
    p_location JSONB DEFAULT NULL
)
RETURNS void AS $$
DECLARE
    session_record RECORD;
    work_duration INTEGER;
    total_duration INTEGER;
BEGIN
    -- Récupérer la session avec l'espace de travail
    SELECT ws.*, w.current_occupancy, w.id as workspace_id
    INTO session_record
    FROM work_sessions ws
    JOIN workspaces w ON w.id = ws.workspace_id
    WHERE ws.id = p_session_id 
    AND ws.user_id = auth.uid()
    AND ws.status IN ('active', 'paused');
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Session not found or already ended';
    END IF;
    
    -- Calculer les durées
    total_duration := EXTRACT(EPOCH FROM (NOW() - session_record.start_time))::INTEGER;
    work_duration := total_duration - COALESCE(session_record.pause_duration, 0);
    
    -- Terminer la session
    UPDATE work_sessions 
    SET 
        end_time = NOW(),
        status = 'completed',
        check_out_method = p_check_out_method,
        end_location = p_location,
        total_duration = total_duration,
        working_duration = work_duration,
        updated_at = NOW()
    WHERE id = p_session_id;
    
    -- Mettre à jour l'occupation de l'espace de travail
    UPDATE workspaces 
    SET 
        current_occupancy = GREATEST(0, COALESCE(current_occupancy, 1) - 1),
        last_activity = NOW()
    WHERE id = session_record.workspace_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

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
    AND (is_paused = false OR is_paused IS NULL);
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Active session not found or already paused';
    END IF;
    
    -- Marquer la session comme en pause
    UPDATE work_sessions 
    SET 
        is_paused = true,
        pause_start_time = NOW(),
        status = 'paused',
        updated_at = NOW()
    WHERE id = p_session_id;
    
    -- Créer l'enregistrement de pause s'il existe une table session_breaks
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'session_breaks') THEN
        INSERT INTO session_breaks (
            company_id,
            session_id,
            user_id,
            break_type,
            reason,
            start_time
        ) VALUES (
            session_record.company_id,
            p_session_id,
            auth.uid(),
            p_break_type,
            p_reason,
            NOW()
        ) RETURNING id INTO break_id;
    END IF;
    
    RETURN COALESCE(break_id, gen_random_uuid());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION end_session_break_by_session(p_session_id UUID)
RETURNS void AS $$
DECLARE
    current_pause_duration INTEGER;
    session_record work_sessions%ROWTYPE;
BEGIN
    -- Récupérer la session en pause
    SELECT * INTO session_record
    FROM work_sessions
    WHERE id = p_session_id 
    AND user_id = auth.uid()
    AND status = 'paused'
    AND is_paused = true;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Paused session not found';
    END IF;
    
    -- Calculer la durée de la pause actuelle
    IF session_record.pause_start_time IS NOT NULL THEN
        current_pause_duration := EXTRACT(EPOCH FROM (NOW() - session_record.pause_start_time))::INTEGER;
    ELSE 
        current_pause_duration := 0;
    END IF;
    
    -- Terminer la pause et reprendre la session
    UPDATE work_sessions 
    SET 
        is_paused = false,
        pause_start_time = NULL,
        status = 'active',
        pause_duration = COALESCE(pause_duration, 0) + current_pause_duration,
        updated_at = NOW()
    WHERE id = p_session_id;
    
    -- Terminer l'enregistrement de pause s'il existe
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'session_breaks') THEN
        UPDATE session_breaks 
        SET 
            end_time = NOW(),
            duration = current_pause_duration,
            updated_at = NOW()
        WHERE session_id = p_session_id 
        AND end_time IS NULL 
        AND user_id = auth.uid();
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Nettoyer les données incohérentes
UPDATE work_sessions 
SET pause_duration = 0 
WHERE pause_duration IS NULL;

UPDATE work_sessions 
SET total_duration = 0 
WHERE total_duration IS NULL;

UPDATE work_sessions 
SET working_duration = 0 
WHERE working_duration IS NULL;

UPDATE workspaces 
SET current_occupancy = 0 
WHERE current_occupancy IS NULL;

-- 6. Créer des index si ils n'existent pas
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_work_sessions_user_status') THEN
        CREATE INDEX idx_work_sessions_user_status ON work_sessions(user_id, status);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'idx_work_sessions_start_time') THEN
        CREATE INDEX idx_work_sessions_start_time ON work_sessions(start_time);
    END IF;
END $$;

COMMIT;
