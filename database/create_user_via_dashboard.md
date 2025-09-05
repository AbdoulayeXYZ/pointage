# Créer Abdoulaye XYZ via l'Interface Supabase

## Étape 1: Créer l'utilisateur d'authentification

1. **Connectez-vous à votre dashboard Supabase** : https://supabase.com/dashboard
2. **Sélectionnez votre projet** : artbeaup1154back
3. **Allez dans "Authentication" > "Users"**
4. **Cliquez sur "Add user"**
5. **Remplissez le formulaire :**
   - **Email** : `ai.karangue@gmail.com`
   - **Password** : `supervisor123`
   - **Auto Confirm User** : ✅ **Coché**
   - **Send Magic Link** : ❌ **Décoché**
6. **Cliquez "Create user"**

## Étape 2: Récupérer l'ID de l'utilisateur créé

1. **Restez dans "Authentication" > "Users"**
2. **Trouvez l'utilisateur** `ai.karangue@gmail.com`
3. **Cliquez dessus pour voir les détails**
4. **Copiez l'ID** (format : `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

## Étape 3: Exécuter le script SQL avec l'ID

Remplacez `NEW_USER_ID` par l'ID copié dans le script suivant :

```sql
-- Remplacez NEW_USER_ID par l'ID réel de l'utilisateur créé
INSERT INTO "public"."profiles" (
    "id", 
    "company_id", 
    "department_id", 
    "employee_id", 
    "first_name", 
    "last_name", 
    "email", 
    "role", 
    "phone", 
    "hire_date", 
    "settings", 
    "is_active", 
    "created_at", 
    "updated_at"
) VALUES (
    'NEW_USER_ID', -- Remplacez par l'ID réel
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
UPDATE "public"."departments" 
SET 
    "manager_id" = 'NEW_USER_ID', -- Remplacez par l'ID réel
    "updated_at" = NOW()
WHERE "id" = '6a39c604-604b-4f79-8138-67f5c513557e';
```

## Étape 4: Test de connexion

Maintenant vous pouvez vous connecter avec :
- **Email** : `ai.karangue@gmail.com`
- **Mot de passe** : `supervisor123`
