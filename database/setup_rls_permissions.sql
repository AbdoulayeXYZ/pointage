-- =====================================================
-- CONFIGURATION RLS POUR LE SETUP INITIAL
-- =====================================================

-- 1. Désactiver temporairement RLS sur les tables critiques pour le setup
ALTER TABLE companies DISABLE ROW LEVEL SECURITY;
ALTER TABLE departments DISABLE ROW LEVEL SECURITY;
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Ou alternativement, créer des politiques spéciales pour le setup initial

-- 2. Politique pour permettre l'insertion initiale d'entreprises
-- DROP POLICY IF EXISTS "setup_insert_companies" ON companies;
-- CREATE POLICY "setup_insert_companies" ON companies
--   FOR INSERT
--   TO authenticated
--   WITH CHECK (true);

-- 3. Politique pour permettre l'insertion initiale de départements
-- DROP POLICY IF EXISTS "setup_insert_departments" ON departments;
-- CREATE POLICY "setup_insert_departments" ON departments
--   FOR INSERT
--   TO authenticated
--   WITH CHECK (true);

-- 4. Politique pour permettre l'insertion initiale de profils
-- DROP POLICY IF EXISTS "setup_insert_profiles" ON profiles;
-- CREATE POLICY "setup_insert_profiles" ON profiles
--   FOR INSERT
--   TO authenticated
--   WITH CHECK (true);

-- Vérification de l'état RLS
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('companies', 'departments', 'profiles')
ORDER BY tablename;
