-- =====================================================
-- CORRIGER L'UTILISATEUR EXISTANT AI.KARANGUE@GMAIL.COM
-- =====================================================

-- Mettre à jour l'utilisateur existant avec le bon mot de passe et confirmation
UPDATE auth.users 
SET 
    encrypted_password = crypt('supervisor123', gen_salt('bf')),
    email_confirmed_at = NOW(),
    updated_at = NOW(),
    raw_user_meta_data = '{"first_name": "Abdoulaye", "last_name": "XYZ", "role": "supervisor"}',
    raw_app_meta_data = '{"provider": "email", "providers": ["email"]}',
    aud = 'authenticated',
    role = 'authenticated'
WHERE email = 'ai.karangue@gmail.com';

-- S'assurer qu'il existe une identity correspondante
INSERT INTO auth.identities (
    id,
    user_id, 
    identity_data,
    provider,
    created_at,
    updated_at
) 
SELECT 
    gen_random_uuid(),
    u.id,
    json_build_object(
        'sub', u.id::text,
        'email', u.email,
        'email_verified', true
    ),
    'email',
    NOW(),
    NOW()
FROM auth.users u
WHERE u.email = 'ai.karangue@gmail.com'
  AND NOT EXISTS (
    SELECT 1 FROM auth.identities i 
    WHERE i.user_id = u.id AND i.provider = 'email'
  );

-- Créer ou mettre à jour le profil correspondant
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
)
SELECT 
    u.id,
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
FROM auth.users u
WHERE u.email = 'ai.karangue@gmail.com'
ON CONFLICT (id) DO UPDATE SET
    first_name = 'Abdoulaye',
    last_name = 'XYZ',
    role = 'supervisor',
    department_id = '6a39c604-604b-4f79-8138-67f5c513557e',
    employee_id = 'SUP001',
    updated_at = NOW();

-- Le définir comme manager du département
UPDATE departments 
SET 
    manager_id = (SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com'),
    updated_at = NOW()
WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';

-- Vérification finale
SELECT 
    'UTILISATEUR CORRIGÉ - PRÊT POUR CONNEXION' as status,
    'Email: ai.karangue@gmail.com' as login_email,
    'Mot de passe: supervisor123' as login_password;

-- Vérifier l'état final
SELECT 
    u.id,
    u.email,
    u.email_confirmed_at IS NOT NULL as email_confirmed,
    u.encrypted_password IS NOT NULL as has_password,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.role,
    p.is_active
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email = 'ai.karangue@gmail.com';
