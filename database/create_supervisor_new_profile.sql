-- =====================================================
-- CRÉATION D'UN NOUVEAU SUPERVISEUR ABDOULAYE XYZ
-- =====================================================

-- Solution: Créer d'abord un utilisateur dans auth.users puis le profil

-- Étape 1: Insérer dans auth.users (table d'authentification Supabase)
-- Note: Cette table est gérée par Supabase Auth, mais nous pouvons l'insérer manuellement

DO $$
DECLARE
    new_user_id UUID := gen_random_uuid();
BEGIN
    -- Insérer dans la table auth.users
    INSERT INTO auth.users (
        id,
        email,
        email_confirmed_at,
        created_at,
        updated_at,
        raw_app_meta_data,
        raw_user_meta_data,
        aud,
        role
    ) VALUES (
        new_user_id,
        'ai.karangue@gmail.com',
        NOW(),
        NOW(),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"first_name": "Abdoulaye", "last_name": "XYZ", "role": "supervisor"}',
        'authenticated',
        'authenticated'
    );

    -- Insérer le profil correspondant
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
        new_user_id, -- Utiliser le même ID que dans auth.users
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
        "manager_id" = new_user_id,
        "updated_at" = NOW()
    WHERE "id" = '6a39c604-604b-4f79-8138-67f5c513557e';

    -- Afficher le résultat
    RAISE NOTICE 'Superviseur créé avec l''ID: %', new_user_id;
END $$;

-- Vérification finale
SELECT 
    p.id,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.email,
    p.role,
    p.employee_id,
    d.name as departement,
    'Manager de: ' || d.name as statut_manager
FROM profiles p
LEFT JOIN departments d ON p.department_id = d.id
WHERE p.email = 'ai.karangue@gmail.com'

UNION ALL

SELECT 
    p.id,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.email,
    p.role,
    p.employee_id,
    dm.name as departement,
    'Manage: ' || dm.name as statut_manager
FROM profiles p
LEFT JOIN departments dm ON dm.manager_id = p.id
WHERE p.email = 'ai.karangue@gmail.com'
  AND dm.id IS NOT NULL;
