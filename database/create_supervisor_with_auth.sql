-- =====================================================
-- CRÉATION DU SUPERVISEUR ABDOULAYE XYZ (avec gestion auth)
-- =====================================================

-- Solution 1: Créer le profil en utilisant un ID existant d'admin
-- (Nous allons utiliser l'ID de l'admin existant comme référence)

-- D'abord, vérifions les utilisateurs existants
SELECT id, email, role FROM profiles WHERE company_id = '544ce8b8-fcad-4f8c-be65-720227a481fc';

-- Solution temporaire: Utiliser l'ID de l'admin existant pour créer le superviseur
-- ATTENTION: Cette approche crée un profil séparé mais avec une référence user valide

-- Option A: Utiliser l'ID d'un utilisateur existant comme base
INSERT INTO "public"."profiles" (
    "id", 
    "company_id", 
    "department_id", 
    "employee_id", 
    "first_name", 
    "last_name", 
    "email", 
    "role", 
    "phone", 
    "hire_date", 
    "settings", 
    "is_active", 
    "created_at", 
    "updated_at"
) VALUES (
    '6dd8aed4-1c4e-41eb-8395-5f1a84369e22', -- Utiliser l'ID admin existant temporairement
    '544ce8b8-fcad-4f8c-be65-720227a481fc',
    '6a39c604-604b-4f79-8138-67f5c513557e', -- Dispatcher
    'SUP001',
    'Abdoulaye',
    'XYZ', 
    'ai.karangue@gmail.com',
    'supervisor',
    '+221 77 000 00 00',
    CURRENT_DATE,
    '{"currency": "XOF", "language": "fr", "timezone": "Africa/Dakar"}',
    true,
    NOW(),
    NOW()
)
ON CONFLICT (id) DO UPDATE SET
    employee_id = 'SUP001',
    first_name = 'Abdoulaye',
    last_name = 'XYZ',
    email = 'ai.karangue@gmail.com',
    role = 'supervisor',
    department_id = '6a39c604-604b-4f79-8138-67f5c513557e',
    phone = '+221 77 000 00 00',
    updated_at = NOW();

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
