-- =====================================================
-- VÉRIFIER QUELS UTILISATEURS PEUVENT SE CONNECTER
-- =====================================================

-- Lister tous les utilisateurs d'authentification avec leurs statuts
SELECT 
    u.email,
    u.email_confirmed_at IS NOT NULL as email_confirmed,
    u.encrypted_password IS NOT NULL as has_password,
    u.created_at,
    p.first_name || ' ' || p.last_name as nom_profil,
    p.role,
    p.is_active,
    CASE 
        WHEN u.email_confirmed_at IS NOT NULL AND u.encrypted_password IS NOT NULL 
        THEN '✅ Peut se connecter'
        ELSE '❌ Ne peut pas se connecter'
    END as status_connexion
FROM auth.users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email LIKE '%@%'
ORDER BY u.created_at DESC;

-- Vérifier spécifiquement les comptes importants
SELECT 
    '=== COMPTES PRINCIPAUX ===' as section;

SELECT 
    email,
    'Admin principal' as type_compte,
    email_confirmed_at IS NOT NULL as peut_se_connecter
FROM auth.users 
WHERE email = 'niasseabdoulaye64@gmail.com'

UNION ALL

SELECT 
    email,
    'Superviseur XYZ' as type_compte,
    email_confirmed_at IS NOT NULL as peut_se_connecter
FROM auth.users 
WHERE email = 'ai.karangue@gmail.com';

-- Recommandation
SELECT 
    '💡 RECOMMANDATION' as titre,
    CASE 
        WHEN EXISTS (SELECT 1 FROM auth.users WHERE email = 'niasseabdoulaye64@gmail.com' AND email_confirmed_at IS NOT NULL)
        THEN 'Connectez-vous avec: niasseabdoulaye64@gmail.com'
        ELSE 'Aucun compte admin valide trouvé'
    END as conseil;
