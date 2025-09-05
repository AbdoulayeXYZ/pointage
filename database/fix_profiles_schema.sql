-- =====================================================
-- CORRECTION DU SCHÉMA ET PERMISSIONS TABLE PROFILES
-- =====================================================

-- 1. Désactiver RLS sur profiles temporairement pour le développement
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- 2. Vérifier et ajuster le schéma de la table profiles
DO $$
BEGIN
    -- S'assurer que l'ID a une valeur par défaut (UUID)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'id' 
        AND column_default IS NOT NULL
    ) THEN
        -- Ajouter une valeur par défaut UUID pour l'ID
        ALTER TABLE profiles ALTER COLUMN id SET DEFAULT gen_random_uuid();
        RAISE NOTICE 'Défaut UUID ajouté pour la colonne id de profiles';
    END IF;
    
    -- S'assurer que created_at a une valeur par défaut
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'created_at' 
        AND column_default IS NOT NULL
    ) THEN
        ALTER TABLE profiles ALTER COLUMN created_at SET DEFAULT NOW();
        RAISE NOTICE 'Défaut NOW() ajouté pour created_at de profiles';
    END IF;
    
    -- S'assurer que updated_at a une valeur par défaut
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'profiles' 
        AND column_name = 'updated_at' 
        AND column_default IS NOT NULL
    ) THEN
        ALTER TABLE profiles ALTER COLUMN updated_at SET DEFAULT NOW();
        RAISE NOTICE 'Défaut NOW() ajouté pour updated_at de profiles';
    END IF;
    
    -- Ajouter trigger pour mettre à jour updated_at automatiquement
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.triggers 
        WHERE trigger_name = 'update_profiles_updated_at'
    ) THEN
        CREATE OR REPLACE FUNCTION update_updated_at_column()
        RETURNS TRIGGER AS $trigger$
        BEGIN
            NEW.updated_at = NOW();
            RETURN NEW;
        END;
        $trigger$ LANGUAGE plpgsql;
        
        CREATE TRIGGER update_profiles_updated_at
            BEFORE UPDATE ON profiles
            FOR EACH ROW
            EXECUTE FUNCTION update_updated_at_column();
        
        RAISE NOTICE 'Trigger de mise à jour updated_at créé pour profiles';
    END IF;
END $$;

-- 3. Vérifier la structure actuelle de profiles
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 4. Créer une fonction RPC simplifiée pour créer des profiles
CREATE OR REPLACE FUNCTION create_employee_profile(
    p_email TEXT,
    p_first_name TEXT,
    p_last_name TEXT,
    p_role TEXT DEFAULT 'employee',
    p_company_id UUID DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
    new_profile_id UUID;
    current_user_company_id UUID;
BEGIN
    -- Récupérer l'ID de l'entreprise de l'utilisateur actuel
    IF p_company_id IS NULL THEN
        SELECT company_id INTO current_user_company_id 
        FROM profiles 
        WHERE id = auth.uid();
        
        IF current_user_company_id IS NULL THEN
            RAISE EXCEPTION 'Impossible de déterminer l''entreprise de l''utilisateur';
        END IF;
        
        p_company_id := current_user_company_id;
    END IF;
    
    -- Créer le nouveau profil
    INSERT INTO profiles (
        email,
        first_name,
        last_name,
        role,
        company_id,
        is_active
    ) VALUES (
        p_email,
        p_first_name,
        p_last_name,
        p_role,
        p_company_id,
        true
    ) RETURNING id INTO new_profile_id;
    
    RETURN new_profile_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 5. Test de la fonction (optionnel, décommentez pour tester)
/*
SELECT create_employee_profile(
    'test@example.com',
    'Test',
    'User',
    'employee'
);
*/

-- 6. Vérifier l'état RLS de profiles
SELECT 
    schemaname,
    tablename,
    rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename = 'profiles';

-- Message de confirmation
SELECT 'Schéma profiles corrigé et fonction RPC create_employee_profile créée' as status;

COMMIT;
