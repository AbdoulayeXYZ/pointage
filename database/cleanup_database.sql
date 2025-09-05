-- =====================================================
-- NETTOYAGE COMPLET DE LA BASE DE DONNÉES (VERSION ROBUSTE)
-- =====================================================

-- 1. Supprimer toutes les données (dans l'ordre des dépendances)
-- Vérifier d'abord quelles tables existent

DO $$
BEGIN
    -- Supprimer les données des tables qui existent
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'session_breaks') THEN
        DELETE FROM session_breaks;
        RAISE NOTICE 'Données supprimées de session_breaks';
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'work_sessions') THEN
        DELETE FROM work_sessions;
        RAISE NOTICE 'Données supprimées de work_sessions';
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'time_corrections') THEN
        DELETE FROM time_corrections;
        RAISE NOTICE 'Données supprimées de time_corrections';
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'notifications') THEN
        DELETE FROM notifications;
        RAISE NOTICE 'Données supprimées de notifications';
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'department_objectives') THEN
        DELETE FROM department_objectives;
        RAISE NOTICE 'Données supprimées de department_objectives';
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'audit_logs') THEN
        DELETE FROM audit_logs;
        RAISE NOTICE 'Données supprimées de audit_logs';
    END IF;

    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'webhooks') THEN
        DELETE FROM webhooks;
        RAISE NOTICE 'Données supprimées de webhooks';
    END IF;

    -- Supprimer les espaces de travail
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'workspaces') THEN
        DELETE FROM workspaces;
        RAISE NOTICE 'Données supprimées de workspaces';
    END IF;

    -- Supprimer les profils utilisateurs
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'profiles') THEN
        DELETE FROM profiles;
        RAISE NOTICE 'Données supprimées de profiles';
    END IF;

    -- Supprimer les départements
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'departments') THEN
        DELETE FROM departments;
        RAISE NOTICE 'Données supprimées de departments';
    END IF;

    -- Supprimer les entreprises
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'companies') THEN
        DELETE FROM companies;
        RAISE NOTICE 'Données supprimées de companies';
    END IF;

    RAISE NOTICE 'Nettoyage terminé avec succès!';
END
$$;

-- 2. Supprimer les vues matérialisées si elles existent
DROP MATERIALIZED VIEW IF EXISTS daily_user_sessions;
DROP MATERIALIZED VIEW IF EXISTS department_daily_stats;

-- 3. Vérification - compter les enregistrements restants
DO $$
DECLARE
    rec RECORD;
    table_count INTEGER;
BEGIN
    RAISE NOTICE '=== VÉRIFICATION POST-NETTOYAGE ===';
    
    FOR rec IN 
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
        AND table_name IN ('companies', 'departments', 'profiles', 'workspaces', 'work_sessions', 'notifications', 'time_corrections', 'session_breaks', 'audit_logs', 'webhooks', 'department_objectives')
        ORDER BY table_name
    LOOP
        EXECUTE format('SELECT COUNT(*) FROM %I', rec.table_name) INTO table_count;
        RAISE NOTICE 'Table %: % enregistrements', rec.table_name, table_count;
    END LOOP;
    
    RAISE NOTICE '=== FIN DE VÉRIFICATION ===';
END
$$;
