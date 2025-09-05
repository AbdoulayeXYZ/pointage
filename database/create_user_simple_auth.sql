-- =====================================================
-- VERSION SIMPLE: CRÉER ABDOULAYE XYZ POUR LA CONNEXION
-- =====================================================

-- Option 1: Utiliser la fonction Supabase (si disponible)
-- Cette méthode est plus propre et respecte l'architecture Supabase

SELECT extensions.uuid_generate_v4() as new_id;

-- Créer l'utilisateur via l'admin API (à exécuter dans la console Supabase)
-- Ou utiliser cette approche manuelle simplifiée:

DO $$
DECLARE
    supervisor_id UUID := gen_random_uuid();
BEGIN
    -- Nettoyer les données existantes
    DELETE FROM auth.users WHERE email = 'ai.karangue@gmail.com';
    DELETE FROM profiles WHERE email = 'ai.karangue@gmail.com';

    -- Créer l'utilisateur d'authentification
    INSERT INTO auth.users (
        id,
        email,
        encrypted_password,
        email_confirmed_at,
        created_at,
        updated_at,
        raw_app_meta_data,
        raw_user_meta_data,
        aud,
        role
    ) VALUES (
        supervisor_id,
        'ai.karangue@gmail.com',
        crypt('supervisor123', gen_salt('bf')),
        NOW(),
        NOW(),
        NOW(),
        '{"provider": "email", "providers": ["email"]}',
        '{"first_name": "Abdoulaye", "last_name": "XYZ"}',
        'authenticated',
        'authenticated'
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
        is_active
    ) VALUES (
        supervisor_id,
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
    );

    -- Manager du département
    UPDATE departments 
    SET manager_id = supervisor_id 
    WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';

    RAISE NOTICE 'CONNEXION CRÉÉE:';
    RAISE NOTICE 'Email: ai.karangue@gmail.com';
    RAISE NOTICE 'Mot de passe: supervisor123';
END $$;
