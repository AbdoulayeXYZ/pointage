-- =====================================================
-- CORRECTION DES PERMISSIONS RLS POUR WORKSPACES
-- =====================================================

-- 1. Désactiver temporairement RLS sur workspaces pour permettre les opérations
ALTER TABLE workspaces DISABLE ROW LEVEL SECURITY;

-- 2. Alternativement, créer des politiques RLS appropriées pour workspaces
-- (décommentez ces lignes si vous préférez garder RLS activé)

/*
-- Réactiver RLS
ALTER TABLE workspaces ENABLE ROW LEVEL SECURITY;

-- Politique pour permettre la lecture des workspaces de la même entreprise
DROP POLICY IF EXISTS "read_company_workspaces" ON workspaces;
CREATE POLICY "read_company_workspaces" ON workspaces
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );

-- Politique pour permettre l'insertion de workspaces pour la même entreprise
DROP POLICY IF EXISTS "insert_company_workspaces" ON workspaces;
CREATE POLICY "insert_company_workspaces" ON workspaces
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );

-- Politique pour permettre la mise à jour des workspaces de la même entreprise
DROP POLICY IF EXISTS "update_company_workspaces" ON workspaces;
CREATE POLICY "update_company_workspaces" ON workspaces
  FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );

-- Politique pour permettre la suppression des workspaces de la même entreprise
DROP POLICY IF EXISTS "delete_company_workspaces" ON workspaces;
CREATE POLICY "delete_company_workspaces" ON workspaces
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id 
      FROM profiles 
      WHERE id = auth.uid()
    )
  );
*/

-- 3. Vérifier l'état RLS pour workspaces
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'workspaces';

-- 4. Afficher les politiques existantes pour workspaces (si RLS est activé)
SELECT 
    policyname,
    cmd,
    permissive,
    roles,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'workspaces';

COMMIT;
