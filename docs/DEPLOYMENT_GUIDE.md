# 🚀 GUIDE DE DÉPLOIEMENT - ART'BEAU POINTAGE

## 📋 Infrastructure Backend & API Complète

Ce guide détaille le déploiement de l'infrastructure backend complète pour le système de pointage Art'Beau.

---

## 🏗️ **ARCHITECTURE GÉNÉRALE**

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Frontend      │    │   Supabase      │    │  Intégrations   │
│   React App     │◄──►│   PostgreSQL    │◄──►│   Webhooks      │
│   (Existant)    │    │   Auth & RLS    │    │   Slack/Teams   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

---

## 📦 **ÉTAPE 1: CONFIGURATION SUPABASE**

### 1.1 Créer un nouveau projet Supabase

```bash
# Aller sur https://supabase.com/
# Créer un nouveau projet
# Copier les clés d'API
```

### 1.2 Configurer les variables d'environnement

Créer/mettre à jour le fichier `.env` :

```bash
# Configuration Supabase
VITE_SUPABASE_URL=https://votre-projet.supabase.co
VITE_SUPABASE_ANON_KEY=votre-clé-anon-publique
SUPABASE_SERVICE_ROLE_KEY=votre-clé-service-role-privée

# Configuration de l'application
VITE_APP_NAME=Art'Beau Pointage
VITE_APP_VERSION=1.0.0
VITE_ENV=production

# Configuration des intégrations (optionnel)
VITE_SLACK_WEBHOOK_URL=https://hooks.slack.com/...
VITE_TEAMS_WEBHOOK_URL=https://outlook.office.com/...
```

### 1.3 Exécuter les migrations de base de données

#### A. Via l'éditeur SQL Supabase

1. Aller dans l'éditeur SQL de votre projet Supabase
2. Exécuter les scripts dans l'ordre :

```sql
-- 1. Exécuter supabase/migrations/001_initial_schema.sql
-- 2. Exécuter supabase/migrations/002_triggers_functions.sql  
-- 3. Exécuter supabase/migrations/003_rls_policies.sql
```

#### B. Via la CLI Supabase (optionnel)

```bash
# Installer Supabase CLI
npm install -g supabase

# Se connecter
supabase login

# Initialiser le projet local
supabase init

# Lier au projet distant
supabase link --project-ref votre-projet-id

# Appliquer les migrations
supabase db push
```

---

## 🔧 **ÉTAPE 2: INITIALISATION DES DONNÉES**

### 2.1 Créer les données de test

Exécuter ce script SQL pour créer des données initiales :

```sql
-- Créer une entreprise de test
INSERT INTO companies (name, slug, settings) VALUES 
('Art''Beau Demo', 'artbeau-demo', '{"timezone": "Europe/Paris", "work_hours": 8}');

-- Créer des départements
INSERT INTO departments (company_id, name, description, color) 
SELECT c.id, 'Production', 'Département de production', '#1E40AF'
FROM companies c WHERE c.slug = 'artbeau-demo';

INSERT INTO departments (company_id, name, description, color) 
SELECT c.id, 'Qualité', 'Contrôle qualité', '#059669'
FROM companies c WHERE c.slug = 'artbeau-demo';

-- Créer des espaces de travail
INSERT INTO workspaces (company_id, department_id, name, location, capacity, qr_code)
SELECT 
    c.id, 
    d.id, 
    'Atelier Principal', 
    'Bâtiment A - Niveau 1', 
    12,
    'WS_' || upper(substr(md5(random()::text), 1, 10))
FROM companies c, departments d 
WHERE c.slug = 'artbeau-demo' AND d.name = 'Production';
```

### 2.2 Créer un utilisateur admin

Via l'interface d'authentification Supabase ou SQL :

```sql
-- Après création dans Auth UI, créer le profil
INSERT INTO profiles (id, company_id, first_name, last_name, email, role)
SELECT 
    'user-id-from-auth',
    c.id,
    'Admin',
    'Demo',
    'admin@artbeau-demo.com',
    'admin'
FROM companies c WHERE c.slug = 'artbeau-demo';
```

---

## 🎯 **ÉTAPE 3: DÉPLOIEMENT FRONTEND**

### 3.1 Build de production

```bash
# Installer les dépendances
npm install

# Build optimisé
npm run build

# Le dossier build/ contient l'application prête
```

### 3.2 Déploiement sur Vercel (recommandé)

```bash
# Installer Vercel CLI
npm install -g vercel

# Déployer
vercel --prod

# Configurer les variables d'environnement dans Vercel Dashboard
```

### 3.3 Déploiement sur Netlify

```bash
# Via Netlify CLI
npm install -g netlify-cli
netlify deploy --prod --dir=build

# Ou via l'interface web en connectant le repo GitHub
```

### 3.4 Autres options de déploiement

- **AWS S3 + CloudFront**
- **GitHub Pages**
- **Firebase Hosting** 
- **Serveur Apache/Nginx**

---

## 🔐 **ÉTAPE 4: CONFIGURATION SÉCURITÉ**

### 4.1 Configurer les politiques RLS

Les politiques RLS sont déjà définies dans `003_rls_policies.sql`. Vérifier qu'elles sont actives :

```sql
-- Vérifier que RLS est activé sur toutes les tables
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('companies', 'profiles', 'workspaces', 'work_sessions');
```

### 4.2 Configurer l'authentification

Dans les paramètres d'authentification Supabase :

```json
{
  "site_url": "https://votre-app.vercel.app",
  "redirect_urls": [
    "https://votre-app.vercel.app/auth/callback",
    "http://localhost:4028/auth/callback"
  ],
  "email_confirm": true,
  "email_change_confirm": true,
  "enable_signup": false
}
```

### 4.3 Configurer les buckets de stockage

```sql
-- Créer les buckets nécessaires
INSERT INTO storage.buckets (id, name, public) VALUES 
('avatars', 'avatars', true),
('qr-codes', 'qr-codes', true),
('documents', 'documents', false),
('exports', 'exports', false);

-- Configurer les politiques de stockage
CREATE POLICY "Users can upload their own avatar" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id = 'avatars' AND auth.uid()::text = (storage.foldername(name))[1]);
```

---

## 📊 **ÉTAPE 5: MONITORING & MAINTENANCE**

### 5.1 Configurer les métriques

```sql
-- Créer une fonction pour les métriques système
CREATE OR REPLACE FUNCTION get_system_metrics()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total_users', (SELECT COUNT(*) FROM profiles),
        'active_sessions', (SELECT COUNT(*) FROM work_sessions WHERE status IN ('active', 'paused')),
        'total_workspaces', (SELECT COUNT(*) FROM workspaces WHERE is_active = true),
        'todays_sessions', (SELECT COUNT(*) FROM work_sessions WHERE DATE(start_time) = CURRENT_DATE)
    ) INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

### 5.2 Tâches planifiées (pg_cron)

```sql
-- Activer pg_cron (nécessite des privilèges super admin)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Nettoyer les notifications expirées quotidiennement
SELECT cron.schedule(
    'cleanup-notifications',
    '0 2 * * *', 
    'SELECT cleanup_expired_notifications();'
);

-- Rafraîchir les vues matérialisées toutes les heures
SELECT cron.schedule(
    'refresh-analytics',
    '0 * * * *',
    'SELECT refresh_daily_analytics();'
);

-- Détecter les sessions abandonnées toutes les 2 heures
SELECT cron.schedule(
    'detect-abandoned-sessions',
    '0 */2 * * *',
    'SELECT detect_abandoned_sessions();'
);
```

---

## 🔗 **ÉTAPE 6: INTÉGRATIONS EXTERNES**

### 6.1 Configuration Webhooks

```javascript
// Exemple de configuration webhook Slack
const slackWebhook = {
  name: 'Notifications Slack',
  url: 'https://hooks.slack.com/services/...',
  events: [
    'session.started',
    'session.ended', 
    'overtime.detected',
    'time_correction.requested'
  ],
  is_active: true
};
```

### 6.2 Configuration Teams/Email

```javascript
// Configuration Microsoft Teams
const teamsWebhook = {
  name: 'Alertes Teams',
  url: 'https://outlook.office.com/webhook/...',
  events: ['overtime.detected', 'absence.detected'],
  is_active: true
};
```

---

## 🧪 **ÉTAPE 7: TESTS & VALIDATION**

### 7.1 Tests de santé

```bash
# Tester la connexion à la base de données
curl -X POST 'https://votre-projet.supabase.co/rest/v1/rpc/test_rls_policies' \
  -H "apikey: votre-clé-anon" \
  -H "Authorization: Bearer votre-token" \
  -H "Content-Type: application/json"
```

### 7.2 Tests fonctionnels

1. **Authentification** : Tester connexion/déconnexion
2. **Pointage** : Créer une session de test
3. **Temps réel** : Vérifier les notifications live
4. **Permissions** : Tester l'isolation multi-tenant
5. **Webhooks** : Envoyer un webhook de test

### 7.3 Tests de charge (optionnel)

```bash
# Utiliser un outil comme Artillery ou k6
npm install -g artillery

# Créer artillery-config.yml
artillery quick --count 10 --num 50 https://votre-app.vercel.app
```

---

## 📈 **ÉTAPE 8: OPTIMISATIONS PRODUCTION**

### 8.1 Optimisations base de données

```sql
-- Analyser les performances
ANALYZE;

-- Créer des index supplémentaires si nécessaire
CREATE INDEX CONCURRENTLY idx_work_sessions_company_date 
ON work_sessions(company_id, DATE(start_time)) 
WHERE status != 'cancelled';

-- Optimiser les vues matérialisées
REFRESH MATERIALIZED VIEW CONCURRENTLY daily_user_sessions;
```

### 8.2 Cache et CDN

```javascript
// Configuration Vercel avec headers de cache
// vercel.json
{
  "headers": [
    {
      "source": "/static/(.*)",
      "headers": [
        {
          "key": "Cache-Control",
          "value": "public, max-age=31536000, immutable"
        }
      ]
    }
  ]
}
```

### 8.3 Monitoring en continu

```javascript
// Utilisation des services frontend
import { API } from './services';

// Monitorer la santé du système
setInterval(async () => {
  const status = await API.getServicesStatus();
  if (!status.success) {
    console.error('System health check failed:', status);
  }
}, 60000); // Toutes les minutes
```

---

## 🚨 **ÉTAPE 9: SAUVEGARDE & SÉCURITÉ**

### 9.1 Sauvegardes automatiques

Supabase gère automatiquement les sauvegardes, mais vous pouvez aussi :

```bash
# Sauvegardes manuelles périodiques
pg_dump "postgresql://postgres:[password]@db.[ref].supabase.co:5432/postgres" > backup_$(date +%Y%m%d).sql
```

### 9.2 Rotation des clés

```sql
-- Changer périodiquement les clés des webhooks
UPDATE webhooks 
SET secret_key = 'whsec_' || substr(md5(random()::text), 1, 32)
WHERE name = 'webhook-to-rotate';
```

---

## 📋 **CHECKLIST FINALE**

- [ ] ✅ Base de données Supabase créée et configurée
- [ ] ✅ Migrations appliquées (schema, triggers, RLS)
- [ ] ✅ Variables d'environnement configurées
- [ ] ✅ Application frontend buildée et déployée
- [ ] ✅ Authentification configurée 
- [ ] ✅ Buckets de stockage créés
- [ ] ✅ Données de test créées
- [ ] ✅ Tests fonctionnels passés
- [ ] ✅ Webhooks configurés (optionnel)
- [ ] ✅ Monitoring en place
- [ ] ✅ Sauvegardes configurées
- [ ] ✅ Documentation mise à jour

---

## 📞 **SUPPORT & MAINTENANCE**

### Logs & Debugging

```javascript
// Activer les logs détaillés en développement
localStorage.setItem('debug', 'true');

// Consulter les métriques système
const metrics = await API.Client.getMetrics();
console.log('System metrics:', metrics);
```

### Résolution des problèmes courants

1. **Erreurs de connexion** : Vérifier les clés d'API et URLs
2. **Permissions refusées** : Contrôler les politiques RLS
3. **Sessions multiples** : Vérifier les triggers de validation
4. **Webhooks en échec** : Examiner les logs d'erreur

---

## 🎉 **FÉLICITATIONS !**

Votre infrastructure Backend & API Art'Beau Pointage est maintenant complètement déployée et opérationnelle ! 

L'application dispose maintenant de :
- ✅ Base de données complète avec audit trail
- ✅ APIs REST sécurisées avec RLS multi-tenant
- ✅ Système de notifications temps réel
- ✅ Gestion avancée des sessions de travail
- ✅ Intégrations webhook pour services externes
- ✅ Stockage de fichiers et QR codes
- ✅ Monitoring et métriques de performance

**L'application est prête pour la production ! 🚀**
