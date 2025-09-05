-- =====================================================
-- DISABLE RLS ON SUPABASE DATABASE FOR DEVELOPMENT
-- Run this in your Supabase SQL Editor Dashboard
-- =====================================================

-- Disable RLS on all main tables to allow development testing
ALTER TABLE IF EXISTS workspaces DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS profiles DISABLE ROW LEVEL SECURITY;  
ALTER TABLE IF EXISTS companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS departments DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS work_sessions DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS session_breaks DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS time_corrections DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS department_objectives DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS initiative_responses DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS audit_logs DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS webhooks DISABLE ROW LEVEL SECURITY;

-- Verify RLS status
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN (
    'workspaces', 'profiles', 'companies', 'departments',
    'work_sessions', 'session_breaks', 'time_corrections'
)
ORDER BY tablename;
