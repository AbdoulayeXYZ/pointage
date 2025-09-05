-- =====================================================
-- TRANSFORMER L'ADMIN EXISTANT EN ABDOULAYE XYZ
-- Solution temporaire pour tester immédiatement
-- =====================================================

-- Sauvegarder les données admin actuelles (optionnel)
CREATE TABLE IF NOT EXISTS admin_backup AS
SELECT * FROM profiles WHERE id = '6dd8aed4-1c4e-41eb-8395-5f1a84369e22';

-- Transformer l'admin en superviseur Abdoulaye XYZ
UPDATE profiles 
SET 
    first_name = 'Abdoulaye',
    last_name = 'XYZ',
    role = 'supervisor',
    employee_id = 'SUP001',
    department_id = '6a39c604-604b-4f79-8138-67f5c513557e', -- Dispatcher
    phone = '+221 77 000 00 00',
    updated_at = NOW()
WHERE id = '6dd8aed4-1c4e-41eb-8395-5f1a84369e22';

-- Le définir comme manager du département Dispatcher
UPDATE departments 
SET 
    manager_id = '6dd8aed4-1c4e-41eb-8395-5f1a84369e22',
    updated_at = NOW()
WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';

-- Vérification
SELECT 
    '✅ TRANSFORMATION TERMINÉE' as status,
    'Connectez-vous avec vos identifiants admin habituels' as instruction,
    'L''interface affichera maintenant: Abdoulaye XYZ' as note;

SELECT 
    id,
    first_name || ' ' || last_name as nom_affiché,
    email,
    role,
    employee_id,
    department_id,
    (SELECT name FROM departments WHERE id = profiles.department_id) as departement
FROM profiles 
WHERE id = '6dd8aed4-1c4e-41eb-8395-5f1a84369e22';
