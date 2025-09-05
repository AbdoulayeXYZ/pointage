-- =====================================================
-- SOLUTION ULTRA-SIMPLE : JUSTE CORRIGER LE MOT DE PASSE
-- =====================================================

-- Étape 1: Corriger juste le mot de passe et confirmer l'email
UPDATE auth.users 
SET 
    encrypted_password = crypt('supervisor123', gen_salt('bf')),
    email_confirmed_at = NOW(),
    updated_at = NOW()
WHERE email = 'ai.karangue@gmail.com';

-- Étape 2: Créer le profil (ignorer les erreurs si existe déjà)
DO $$
BEGIN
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
        is_active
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
        true
    FROM auth.users u
    WHERE u.email = 'ai.karangue@gmail.com';

EXCEPTION 
    WHEN unique_violation THEN
        -- Le profil existe déjà, le mettre à jour
        UPDATE public.profiles 
        SET 
            first_name = 'Abdoulaye',
            last_name = 'XYZ',
            role = 'supervisor',
            department_id = '6a39c604-604b-4f79-8138-67f5c513557e',
            employee_id = 'SUP001',
            updated_at = NOW()
        WHERE id = (SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com');
END $$;

-- Étape 3: Manager du département
UPDATE departments 
SET manager_id = (SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com')
WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';

-- Test de connexion possible
SELECT 
    '✅ CONNEXION MAINTENANT POSSIBLE' as message,
    'Email: ai.karangue@gmail.com' as email,
    'Mot de passe: supervisor123' as password;
