-- =====================================================
-- CRÉER ABDOULAYE XYZ AVEC AUTHENTIFICATION COMPLÈTE
-- =====================================================

-- Supprimer d'abord le profil existant s'il y en a un
DELETE FROM profiles WHERE email = 'ai.karangue@gmail.com';

-- Créer un utilisateur d'authentification complet
DO $$
DECLARE
    new_user_id UUID := gen_random_uuid();
    encrypted_password TEXT;
BEGIN
    -- Générer un hash de mot de passe simple (pour test)
    -- Mot de passe: "supervisor123"
    encrypted_password := crypt('supervisor123', gen_salt('bf'));
    
    -- Insérer dans auth.users avec toutes les informations nécessaires
    INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        invited_at,
        confirmation_token,
        confirmation_sent_at,
        recovery_token,
        recovery_sent_at,
        email_change_token_new,
        email_change,
        email_change_sent_at,
        last_sign_in_at,
        raw_app_meta_data,
        raw_user_meta_data,
        is_super_admin,
        created_at,
        updated_at,
        phone,
        phone_confirmed_at,
        phone_change,
        phone_change_token,
        phone_change_sent_at,
        email_change_token_current,
        email_change_confirm_status,
        banned_until,
        reauthentication_token,
        reauthentication_sent_at,
        is_sso_user,
        deleted_at
    ) VALUES (
        '00000000-0000-0000-0000-000000000000',
        new_user_id,
        'authenticated',
        'authenticated',
        'ai.karangue@gmail.com',
        encrypted_password,
        NOW(),
        NOW(),
        '',
        NOW(),
        '',
        NULL,
        '',
        '',
        NULL,
        NULL,
        '{"provider": "email", "providers": ["email"]}',
        '{"first_name": "Abdoulaye", "last_name": "XYZ", "role": "supervisor"}',
        false,
        NOW(),
        NOW(),
        NULL,
        NULL,
        '',
        '',
        NULL,
        '',
        0,
        NULL,
        '',
        NULL,
        false,
        NULL
    );

    -- Créer le profil correspondant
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
        new_user_id,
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

    RAISE NOTICE 'Utilisateur Abdoulaye XYZ créé avec l''ID: %', new_user_id;
    RAISE NOTICE 'Email: ai.karangue@gmail.com';
    RAISE NOTICE 'Mot de passe: supervisor123';

END $$;

-- Vérification
SELECT 
    p.id,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.email,
    p.role,
    p.employee_id,
    d.name as departement,
    p.is_active
FROM profiles p
LEFT JOIN departments d ON p.department_id = d.id
WHERE p.email = 'ai.karangue@gmail.com';

-- Vérifier que l'utilisateur d'auth existe
SELECT 
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    encrypted_password IS NOT NULL as has_password,
    created_at
FROM auth.users 
WHERE email = 'ai.karangue@gmail.com';
