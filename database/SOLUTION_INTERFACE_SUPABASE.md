# 🎯 SOLUTION RECOMMANDÉE : Interface Supabase

## ❌ Problème actuel
Les scripts SQL créent des utilisateurs avec des incohérences dans les tables d'authentification Supabase, causant l'erreur "Invalid login credentials".

## ✅ Solution la plus sûre

### Étape 1: Nettoyer l'utilisateur existant
Exécutez ce script dans votre console SQL Supabase :

```sql
-- Nettoyer l'utilisateur problématique
DELETE FROM auth.identities WHERE user_id IN (
    SELECT id FROM auth.users WHERE email = 'ai.karangue@gmail.com'
);
DELETE FROM profiles WHERE email = 'ai.karangue@gmail.com';  
DELETE FROM auth.users WHERE email = 'ai.karangue@gmail.com';
```

### Étape 2: Créer l'utilisateur via l'interface Supabase
1. **Ouvrez** https://supabase.com/dashboard
2. **Sélectionnez** votre projet : `artbeaup1154back`
3. **Allez dans** `Authentication > Users`
4. **Cliquez** `Add user`
5. **Remplissez :**
   - **Email**: `ai.karangue@gmail.com`
   - **Password**: `supervisor123`
   - **Auto Confirm User**: ✅ **Activé**
   - **Send Magic Link**: ❌ **Désactivé**
6. **Cliquez** `Create user`

### Étape 3: Récupérer l'ID utilisateur créé
1. **Dans** `Authentication > Users`
2. **Cliquez** sur l'utilisateur `ai.karangue@gmail.com`
3. **Copiez l'ID** (format: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

### Étape 4: Créer le profil avec l'ID récupéré
Exécutez ce script en remplaçant `USER_ID_ICI` par l'ID copié :

```sql
-- Remplacez USER_ID_ICI par l'ID réel de l'utilisateur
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
    'USER_ID_ICI', -- ⚠️ Remplacez par l'ID réel !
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
SET manager_id = 'USER_ID_ICI' -- ⚠️ Remplacez par l'ID réel !
WHERE id = '6a39c604-604b-4f79-8138-67f5c513557e';
```

## ✅ Test de connexion
Maintenant vous pouvez vous connecter avec :
- **Email**: `ai.karangue@gmail.com`
- **Mot de passe**: `supervisor123`

## 🎯 Pourquoi cette méthode fonctionne ?
- ✅ Supabase crée automatiquement toutes les tables liées (auth.users, auth.identities)
- ✅ Les contraintes et relations sont respectées
- ✅ L'utilisateur est correctement configuré pour l'authentification
- ✅ Pas de problèmes de contraintes SQL

Cette méthode est **100% fiable** car elle utilise les mécanismes internes de Supabase.
