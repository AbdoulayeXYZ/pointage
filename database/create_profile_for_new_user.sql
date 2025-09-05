-- =====================================================
-- CRÉER LE PROFIL POUR L'UTILISATEUR CRÉÉ VIA L'INTERFACE
-- =====================================================

-- ⚠️ À exécuter APRÈS avoir créé l'utilisateur via l'interface Supabase

-- Créer le profil Abdoulaye XYZ avec l'ID de l'utilisateur créé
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
    u.id, -- Utiliser l'ID de l'utilisateur créé via l'interface
    '544ce8b8-fcad-4f8c-be65-720227a481fc', -- Company ID
    '6a39c604-604b-4f79-8138-67f5c513557e', -- Dispatcher Department ID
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
WHERE u.email = 'ai.karangue@gmail.com';

-- Le définir comme manager du département Dispatcher
UPDATE departments 
SET 
    manager_id = (SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com'),
    updated_at = NOW()
WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';

-- Vérification finale
SELECT 
    '🎉 PROFIL CRÉÉ AVEC SUCCÈS' as status,
    'Vous pouvez maintenant vous connecter avec:' as message,
    'Email: ai.karangue@gmail.com' as email,
    'Password: supervisor123' as password;

-- Vérifier les données créées
SELECT 
    u.id,
    u.email,
    u.email_confirmed_at IS NOT NULL as email_confirmed,
    p.first_name || ' ' || p.last_name as nom_complet,
    p.role,
    p.employee_id,
    d.name as departement,
    'Manager de: ' || dm.name as manager_de
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
LEFT JOIN departments d ON p.department_id = d.id
LEFT JOIN departments dm ON dm.manager_id = u.id
WHERE u.email = 'ai.karangue@gmail.com';
