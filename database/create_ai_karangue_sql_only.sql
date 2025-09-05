-- =====================================================
-- CRÉER AI.KARANGUE@GMAIL.COM PAR REQUÊTE SQL PURE
-- =====================================================

-- Étape 1: Nettoyer l'utilisateur existant s'il y en a un
DELETE FROM auth.identities WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com'
);
DELETE FROM profiles WHERE email = 'ai.karangue@gmail.com';
DELETE FROM auth.users WHERE email = 'ai.karangue@gmail.com';

-- Étape 2: Créer l'utilisateur avec toutes les données requises
DO $$
DECLARE
    new_user_id UUID := '12345678-1234-5678-9abc-123456789012'::UUID;
    password_hash TEXT;
BEGIN
    -- Générer le hash du mot de passe
    password_hash := crypt('supervisor123', gen_salt('bf'));
    
    -- Insérer dans auth.users avec TOUS les champs requis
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
        password_hash,
        NOW(), -- Email confirmé immédiatement
        NOW(),
        encode(gen_random_bytes(32), 'hex'),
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

    -- Insérer dans auth.identities avec provider_id
    INSERT INTO auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at,
        email
    ) VALUES (
        gen_random_uuid(),
        new_user_id,
        new_user_id::text, -- provider_id = user_id
        json_build_object(
            'sub', new_user_id::text,
            'email', 'ai.karangue@gmail.com',
            'email_verified', true,
            'phone_verified', false
        ),
        'email',
        NULL,
        NOW(),
        NOW(),
        'ai.karangue@gmail.com'
    );

    -- Créer le profil dans public.profiles
    INSERT INTO public.profiles (
        id,
        company_id,
        department_id,
        employee_id,
        first_name,
        last_name,
        email,
        role,
        phone,
        hire_date,
        settings,
        is_active,
        created_at,
        updated_at
    ) VALUES (
        new_user_id,
        '544ce8b8-fcad-4f8c-be65-720227a481fc',
        '6a39c604-604b-4f79-8138-67f5c513557e',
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

    -- Définir comme manager du département
    UPDATE departments 
    SET 
        manager_id = new_user_id,
        updated_at = NOW()
    WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';

    -- Messages de confirmation
    RAISE NOTICE '✅ UTILISATEUR CRÉÉ AVEC SUCCÈS !';
    RAISE NOTICE 'ID: %', new_user_id;
    RAISE NOTICE 'Email: ai.karangue@gmail.com';
    RAISE NOTICE 'Mot de passe: supervisor123';
    
END $$;

-- Vérification complète
SELECT 
    '🎉 CRÉATION TERMINÉE - PRÊT POUR CONNEXION' as status,
    'Email: ai.karangue@gmail.com' as email,
    'Password: supervisor123' as password;

-- Vérifier auth.users
SELECT 
    '=== VÉRIFICATION AUTH.USERS ===' as section,
    u.id,
    u.email,
    u.email_confirmed_at IS NOT NULL as email_confirmed,
    u.encrypted_password IS NOT NULL as has_password,
    u.aud,
    u.role
FROM auth.users u 
WHERE u.email = 'ai.karangue@gmail.com';

-- Vérifier auth.identities
SELECT 
    '=== VÉRIFICATION AUTH.IDENTITIES ===' as section,
    i.provider,
    i.provider_id IS NOT NULL as has_provider_id,
    i.email,
    i.identity_data::text
FROM auth.identities i
JOIN auth.users u ON i.user_id = u.id
WHERE u.email = 'ai.karangue@gmail.com';

-- Vérifier profiles
SELECT 
    '=== VÉRIFICATION PROFILES ===' as section,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.email,
    p.role,
    p.employee_id,
    d.name as departement,
    p.is_active
FROM profiles p
LEFT JOIN departments d ON p.department_id = d.id
WHERE p.email = 'ai.karangue@gmail.com';

-- Test final
SELECT 
    '🚀 CONNEXION MAINTENANT POSSIBLE AVEC :' as message,
    'ai.karangue@gmail.com / supervisor123' as identifiants;
