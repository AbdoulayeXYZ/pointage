-- =====================================================
-- SOLUTION RADICALE : SUPPRIMER ET RECRÉER PROPREMENT
-- =====================================================

-- Étape 1: Nettoyer complètement l'utilisateur existant
DELETE FROM auth.identities WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com'
);

DELETE FROM profiles WHERE email = 'ai.karangue@gmail.com';

DELETE FROM auth.users WHERE email = 'ai.karangue@gmail.com';

-- Étape 2: Recréer l'utilisateur proprement avec un UUID fixe
DO $$
DECLARE
    new_user_id UUID := 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'::UUID;
BEGIN
    -- Créer l'utilisateur d'authentification
    INSERT INTO auth.users (
        instance_id,
        id,
        aud,
        role,
        email,
        encrypted_password,
        email_confirmed_at,
        invited_at,
        confirmation_sent_at,
        recovery_sent_at,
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
        email_change,
        email_change_token_new,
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
        crypt('supervisor123', gen_salt('bf')),
        NOW(),
        NULL,
        NOW(),
        NULL,
        NULL,
        NULL,
        '{"provider": "email", "providers": ["email"]}',
        '{"first_name": "Abdoulaye", "last_name": "XYZ"}',
        false,
        NOW(),
        NOW(),
        NULL,
        NULL,
        '',
        '',
        NULL,
        '',
        '',
        '',
        0,
        NULL,
        '',
        NULL,
        false,
        NULL
    );

    -- Créer l'identity correspondante
    INSERT INTO auth.identities (
        id,
        user_id,
        provider_id,
        identity_data,
        provider,
        last_sign_in_at,
        created_at,
        updated_at
    ) VALUES (
        gen_random_uuid(),
        new_user_id,
        new_user_id::text,
        json_build_object(
            'sub', new_user_id::text,
            'email', 'ai.karangue@gmail.com',
            'email_verified', true
        ),
        'email',
        NULL,
        NOW(),
        NOW()
    );

    -- Créer le profil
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

    -- Manager du département
    UPDATE departments 
    SET 
        manager_id = new_user_id,
        updated_at = NOW()
    WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';

    RAISE NOTICE 'Utilisateur recréé avec ID: %', new_user_id;
END $$;

-- Vérification finale complète
SELECT 
    '🎉 UTILISATEUR RECRÉÉ AVEC SUCCÈS' as status,
    'Email: ai.karangue@gmail.com' as email,
    'Mot de passe: supervisor123' as password,
    'Prêt pour connexion!' as note;

-- Vérifier toutes les données
SELECT 
    u.id,
    u.email,
    u.email_confirmed_at IS NOT NULL as email_verified,
    u.encrypted_password IS NOT NULL as has_password,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.role,
    p.department_id,
    d.name as departement
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
LEFT JOIN departments d ON p.department_id = d.id
WHERE u.email = 'ai.karangue@gmail.com';

-- Vérifier les identities
SELECT 
    i.provider,
    i.provider_id IS NOT NULL as has_provider_id,
    i.identity_data,
    i.created_at
FROM auth.identities i
JOIN auth.users u ON i.user_id = u.id
WHERE u.email = 'ai.karangue@gmail.com';
