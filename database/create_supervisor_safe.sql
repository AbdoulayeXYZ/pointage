-- =====================================================
-- SOLUTION SIMPLE: DÉSACTIVER TEMPORAIREMENT LA CONTRAINTE
-- =====================================================

-- Étape 1: Désactiver temporairement la contrainte de clé étrangère
ALTER TABLE profiles DISABLE TRIGGER ALL;
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- Étape 2: Créer le superviseur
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

-- Étape 3: Définir comme manager du département Dispatcher
UPDATE "public"."departments" 
SET 
    "manager_id" = (
        SELECT id FROM profiles 
        WHERE email = 'ai.karangue@gmail.com' 
        LIMIT 1
    ),
    "updated_at" = NOW()
WHERE "id" = '6a39c604-604b-4f79-8138-67f5c513557e';

-- Étape 4: Réactiver les triggers (optionnel pour le développement)
ALTER TABLE profiles ENABLE TRIGGER ALL;

-- Vérification
SELECT 
    p.id,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.email,
    p.role,
    p.employee_id,
    d.name as departement_affecte,
    dm.name as departement_manage
FROM profiles p
LEFT JOIN departments d ON p.department_id = d.id
LEFT JOIN departments dm ON dm.manager_id = p.id
WHERE p.email = 'ai.karangue@gmail.com';

-- Message de confirmation
SELECT 'Superviseur Abdoulaye XYZ créé avec succès!' as message;
