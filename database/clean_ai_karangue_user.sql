-- =====================================================
-- NETTOYER COMPLÈTEMENT L'UTILISATEUR AI.KARANGUE
-- =====================================================

-- Supprimer toutes les traces de ai.karangue@gmail.com
DELETE FROM auth.identities WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com'
);

DELETE FROM profiles WHERE email = 'ai.karangue@gmail.com';

DELETE FROM auth.users WHERE email = 'ai.karangue@gmail.com';

-- Vérifier que l'utilisateur est complètement supprimé
SELECT 
    CASE 
        WHEN NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'ai.karangue@gmail.com')
        THEN '✅ Utilisateur ai.karangue@gmail.com complètement supprimé'
        ELSE '❌ Utilisateur ai.karangue@gmail.com existe encore'
    END as status_suppression;

-- Instructions pour la suite
SELECT 
    '📋 ÉTAPES SUIVANTES :' as titre,
    '1. Aller sur dashboard Supabase' as etape_1,
    '2. Authentication > Users > Add user' as etape_2,
    '3. Email: ai.karangue@gmail.com' as etape_3,
    '4. Password: supervisor123' as etape_4,
    '5. Auto Confirm User: ✅' as etape_5,
    '6. Create user' as etape_6;
