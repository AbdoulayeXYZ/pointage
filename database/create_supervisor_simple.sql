-- CRÉATION RAPIDE DU SUPERVISEUR ABDOULAYE XYZ

-- Créer le superviseur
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
    gen_random_uuid(),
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
);

-- Le définir comme manager du département Dispatcher
UPDATE "public"."departments" 
SET 
    "manager_id" = (
        SELECT id FROM profiles 
        WHERE email = 'ai.karangue@gmail.com' 
        LIMIT 1
    ),
    "updated_at" = NOW()
WHERE "id" = '6a39c604-604b-4f79-8138-67f5c513557e';

-- Vérification
SELECT 
    p.first_name || ' ' || p.last_name as nom_complet,
    p.email,
    p.role,
    p.employee_id,
    d.name as departement
FROM profiles p
LEFT JOIN departments d ON p.department_id = d.id
WHERE p.email = 'ai.karangue@gmail.com';
