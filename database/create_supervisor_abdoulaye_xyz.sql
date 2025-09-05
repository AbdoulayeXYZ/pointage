-- =====================================================
-- CRÉATION DU SUPERVISEUR ABDOULAYE XYZ
-- =====================================================

-- 1. Insérer le nouveau superviseur Abdoulaye XYZ
INSERT INTO "public"."profiles" (
    "id", 
    "company_id", 
    "department_id", 
    "employee_id", 
    "first_name", 
    "last_name", 
    "email", 
    "role", 
    "avatar_url", 
    "phone", 
    "hire_date", 
    "settings", 
    "is_active", 
    "last_login_at", 
    "created_at", 
    "updated_at"
) VALUES (
    gen_random_uuid(), -- ID généré automatiquement
    '544ce8b8-fcad-4f8c-be65-720227a481fc', -- company_id Art'Beau-Rescence
    '6a39c604-604b-4f79-8138-67f5c513557e', -- department_id Dispatcher (principal)
    'SUP001', -- employee_id pour superviseur
    'Abdoulaye', -- first_name
    'XYZ', -- last_name
    'ai.karangue@gmail.com', -- email
    'supervisor', -- role
    null, -- avatar_url (à définir plus tard)
    '+221 77 000 00 00', -- phone (numéro générique à modifier)
    CURRENT_DATE, -- hire_date (aujourd'hui)
    '{"currency": "XOF", "language": "fr", "timezone": "Africa/Dakar"}', -- settings
    true, -- is_active
    null, -- last_login_at (jamais connecté)
    NOW(), -- created_at
    NOW() -- updated_at
);

-- 2. Créer une relation avec le département Administration aussi
-- Note: Supabase permet généralement d'avoir un département principal,
-- mais nous pouvons créer une table de liaison si nécessaire

-- Alternative: Mettre à jour le département Dispatcher pour avoir ce superviseur comme manager
UPDATE "public"."departments" 
SET 
    "manager_id" = (
        SELECT id FROM profiles 
        WHERE email = 'ai.karangue@gmail.com' 
        AND company_id = '544ce8b8-fcad-4f8c-be65-720227a481fc'
    ),
    "updated_at" = NOW()
WHERE "id" = '6a39c604-604b-4f79-8138-67f5c513557e'; -- Département Dispatcher

-- 3. Optionnel: Créer une table pour gérer les affectations multiples départements
-- (Si votre schéma le permet)
/*
CREATE TABLE IF NOT EXISTS "public"."employee_departments" (
    "id" UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    "employee_id" UUID REFERENCES profiles(id) ON DELETE CASCADE,
    "department_id" UUID REFERENCES departments(id) ON DELETE CASCADE,
    "is_primary" BOOLEAN DEFAULT false,
    "created_at" TIMESTAMPTZ DEFAULT NOW(),
    "updated_at" TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(employee_id, department_id)
);

-- Ajouter les affectations multiples
INSERT INTO "public"."employee_departments" ("employee_id", "department_id", "is_primary")
SELECT 
    p.id,
    d.id,
    CASE WHEN d.name = 'Dispatcher' THEN true ELSE false END as is_primary
FROM profiles p, departments d
WHERE p.email = 'ai.karangue@gmail.com'
  AND p.company_id = '544ce8b8-fcad-4f8c-be65-720227a481fc'
  AND d.name IN ('Dispatcher', 'Administration')
  AND d.company_id = '544ce8b8-fcad-4f8c-be65-720227a481fc';
*/

-- 4. Vérifier la création
SELECT 
    p.id,
    p.employee_id,
    p.first_name,
    p.last_name,
    p.email,
    p.role,
    p.phone,
    p.hire_date,
    d.name as department_name,
    p.is_active,
    p.created_at
FROM profiles p
LEFT JOIN departments d ON p.department_id = d.id
WHERE p.email = 'ai.karangue@gmail.com'
  AND p.company_id = '544ce8b8-fcad-4f8c-be65-720227a481fc';

-- 5. Vérifier les départements et leurs managers
SELECT 
    d.name as department_name,
    d.description,
    p.first_name || ' ' || p.last_name as manager_name,
    p.email as manager_email
FROM departments d
LEFT JOIN profiles p ON d.manager_id = p.id
WHERE d.company_id = '544ce8b8-fcad-4f8c-be65-720227a481fc'
ORDER BY d.name;

-- Message de confirmation
SELECT 'Superviseur Abdoulaye XYZ créé avec succès!' as status;

COMMIT;
