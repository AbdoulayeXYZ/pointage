-- =====================================================
-- DIAGNOSTIC COMPLET DE L'UTILISATEUR AI.KARANGUE@GMAIL.COM
-- =====================================================

-- Vérifier l'état complet de l'utilisateur d'authentification
SELECT 
    id,
    email,
    email_confirmed_at IS NOT NULL as email_confirmed,
    encrypted_password IS NOT NULL as has_password,
    created_at,
    updated_at,
    last_sign_in_at,
    aud,
    role,
    raw_user_meta_data,
    raw_app_meta_data
FROM auth.users 
WHERE email = 'ai.karangue@gmail.com';

-- Vérifier si le profil existe
SELECT 
    id,
    first_name,
    last_name,
    email,
    role,
    is_active,
    created_at
FROM profiles 
WHERE email = 'ai.karangue@gmail.com';

-- Vérifier les identities liées
SELECT 
    id,
    user_id,
    identity_data,
    provider,
    created_at
FROM auth.identities 
WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com'
);
