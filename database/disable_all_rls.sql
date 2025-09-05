-- =====================================================
-- DÉSACTIVATION RLS SUR TOUTES LES TABLES PRINCIPALES
-- Temporaire pour le développement et les tests
-- =====================================================

-- Désactiver RLS sur toutes les tables principales
ALTER TABLE companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE departments DISABLE ROW LEVEL SECURITY; 
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE workspaces DISABLE ROW LEVEL SECURITY;
ALTER TABLE work_sessions DISABLE ROW LEVEL SECURITY;

-- Si d'autres tables existent, les ajouter ici
DO $$
BEGIN
    -- Désactiver RLS sur session_breaks si elle existe
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'session_breaks') THEN
        EXECUTE 'ALTER TABLE session_breaks DISABLE ROW LEVEL SECURITY';
    END IF;
    
    -- Désactiver RLS sur alerts si elle existe
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'alerts') THEN
        EXECUTE 'ALTER TABLE alerts DISABLE ROW LEVEL SECURITY';
    END IF;
    
    -- Désactiver RLS sur reports si elle existe
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'reports') THEN
        EXECUTE 'ALTER TABLE reports DISABLE ROW LEVEL SECURITY';
    END IF;
END $$;

-- Vérifier l'état RLS de toutes les tables
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN (
    'companies', 'departments', 'profiles', 'workspaces', 
    'work_sessions', 'session_breaks', 'alerts', 'reports'
)
ORDER BY tablename;

-- Message de confirmation
SELECT 'RLS désactivé sur toutes les tables principales pour le développement' as status;

COMMIT;
