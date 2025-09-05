-- =====================================================
-- SOLUTION RAPIDE: UTILISER L'ADMIN EXISTANT COMME SUPERVISEUR
-- =====================================================

-- Modifier l'utilisateur admin existant pour avoir les infos d'Abdoulaye XYZ
UPDATE "public"."profiles" 
SET 
    "first_name" = 'Abdoulaye',
    "last_name" = 'XYZ', 
    "email" = 'ai.karangue@gmail.com',
    "role" = 'supervisor',
    "employee_id" = 'SUP001',
    "department_id" = '6a39c604-604b-4f79-8138-67f5c513557e', -- Dispatcher
    "updated_at" = NOW()
WHERE "id" = '6dd8aed4-1c4e-41eb-8395-5f1a84369e22'; -- ID admin existant

-- Le définir comme manager du département Dispatcher
UPDATE "public"."departments" 
SET 
    "manager_id" = '6dd8aed4-1c4e-41eb-8395-5f1a84369e22',
    "updated_at" = NOW()
WHERE "id" = '6a39c604-604b-4f79-8138-67f5c513557e';

-- Vérification
SELECT 
    p.id,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.email,
    p.role,
    p.employee_id,
    d.name as departement
FROM profiles p
LEFT JOIN departments d ON p.department_id = d.id
WHERE p.id = '6dd8aed4-1c4e-41eb-8395-5f1a84369e22';

-- Message de confirmation
SELECT 'Admin transformé en Superviseur Abdoulaye XYZ!' as message;
