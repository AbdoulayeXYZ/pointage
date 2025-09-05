# Guide QuickActions Dynamique

## 🎯 Transformation réalisée

Le composant `QuickActionsGrid` a été **entièrement transformé** d'un système statique vers un système **100% dynamique** qui s'adapte automatiquement au contexte utilisateur en temps réel.

## ✅ Fonctionnalités dynamiques implémentées

### 1. **Hook `useQuickActions`** 
Hook principal qui analyse le contexte utilisateur et génère les actions appropriées :

#### 📊 **Données contextuelles analysées**
- **Session active** : Détection d'une session de travail en cours
- **Espaces disponibles** : Liste des espaces accessibles à l'utilisateur
- **Corrections en attente** : Nombre de demandes de correction de temps
- **Contact d'urgence** : Disponibilité du support d'urgence de l'entreprise

#### 🔄 **Actions générées dynamiquement**
- **Scanner QR** : Adapte le libellé selon le contexte (entrée/sortie)
- **Changement d'espace** : Disponible seulement si session active + plusieurs espaces
- **Corrections de temps** : Badge avec nombre de corrections en attente
- **Gestion des sessions** : Affichage différent selon l'état de session
- **Sortie rapide** : Action directe si session active
- **Gestion des pauses** : Pause/reprise selon l'état de session

### 2. **Interface utilisateur adaptative**

#### 🎨 **États visuels dynamiques**
- **Chargement** : Skeleton loader pendant l'analyse du contexte
- **Erreur** : Affichage d'erreur avec fallback vers actions de base
- **Badges numériques** : Affichage des compteurs (corrections, espaces, etc.)
- **Couleurs contextuelles** : Adaptation des couleurs selon l'urgence/état
- **Actions désactivées** : Gestion des actions non disponibles

#### 📱 **Indicateurs visuels**
- **Indicateur de session active** : Point vert animé
- **Badges de notification** : Cercles rouge avec compteurs
- **États disabled/enabled** : Gestion visuelle des actions non disponibles

## 🔧 Architecture technique

### Hook principal : `useQuickActions`
```javascript
const {
  quickActions,        // Array d'actions contextuelles
  emergencyAction,     // Action d'urgence (si configurée)
  contextData,         // Données brutes du contexte
  loading,            // État de chargement
  error,              // Erreur éventuelle
  handleQuickClockOut, // Fonction de sortie rapide
  handleBreakToggle,   // Fonction pause/reprise
  hasActiveSession,    // Boolean session active
  canChangeWorkspace,  // Boolean changement possible
  hasPendingCorrections // Boolean corrections en attente
} = useQuickActions();
```

### Structure d'une action dynamique
```javascript
{
  id: 'action-unique-id',
  title: 'Titre contextuel',
  description: 'Description adaptée au contexte',
  icon: 'IconName',
  color: 'bg-primary text-primary-foreground',
  hoverColor: 'hover:bg-primary/90',
  priority: 1, // Ordre d'affichage
  enabled: true, // Action disponible/non
  badge: '3', // Badge numérique optionnel
  action: 'navigate|function|modal|emergency',
  target: '/path' // Cible de l'action
}
```

## 🚀 Exemples de comportement dynamique

### Scénario 1 : Utilisateur sans session active
**Actions affichées :**
- ✅ Scanner QR Code (vert) - "Pointer dans un espace"
- ✅ Signaler un oubli (orange) - "Déclarer un pointage manqué"  
- ✅ Historique des sessions (gris) - "Voir et modifier vos sessions"

### Scénario 2 : Utilisateur avec session active
**Actions affichées :**
- ⚠️ Scanner pour sortir (orange) - Badge "1" - "Sortir de [Nom Espace]"
- 🔄 Changer d'espace (bleu) - Badge "[X espaces]" - "X espaces disponibles"
- 🚀 Sortie rapide (rouge) - "Terminer la session en cours"
- ☕ Prendre une pause (cyan) - "Mettre la session en pause"
- ✅ Session en cours (vert) - Badge "Active" - "Depuis 14:30"

### Scénario 3 : Utilisateur avec corrections en attente
**Actions affichées :**
- 🔔 Corrections en attente (bleu) - Badge "3" - "3 correction(s) à traiter"

## 📈 Logique de priorisation

Les actions sont triées automatiquement par priorité :

1. **Priorité 1** : Scanner QR (toujours en premier)
2. **Priorité 2** : Actions urgentes (sortie rapide, reprise pause)
3. **Priorité 3** : Actions de gestion (corrections, changement)
4. **Priorité 4+** : Actions secondaires (historique, etc.)

## 🎛️ Gestion des états

### États de chargement
```jsx
{loading ? (
  <LoadingSkeletons />
) : error ? (
  <ErrorDisplay />
) : quickActions.length === 0 ? (
  <EmptyState />
) : (
  <ActionsGrid />
)}
```

### Actions conditionnelles
```javascript
// Changement d'espace : uniquement si session + plusieurs espaces
if (contextData.currentSession && contextData.availableWorkspaces.length > 1) {
  actions.push(changeWorkspaceAction);
}

// Sortie rapide : uniquement si session active (pas en pause)
if (contextData.currentSession?.status === 'active') {
  actions.push(quickClockOutAction);
}
```

## 🔌 Intégration avec l'API

### Requêtes parallèles pour performances
```javascript
const [sessionResult, workspacesResult, correctionsResult, settingsResult] = 
  await Promise.allSettled([
    getCurrentSession(),
    getAvailableWorkspaces(),
    getPendingCorrections(),
    getCompanySettings()
  ]);
```

### Actions en temps réel
- **Sortie rapide** : Met à jour directement la base de données
- **Gestion des pauses** : Calcule automatiquement la durée
- **Notifications** : Retour utilisateur immédiat avec Supabase

## 🧪 Tests et validation

### Composant de test inclus
Le composant `QuickActionsDemo` permet de :
- 👀 Visualiser les données contextuelles en temps réel
- 🔍 Examiner les actions générées dynamiquement
- 🧪 Tester les différents scénarios utilisateur
- 📊 Inspecter les données brutes JSON

### Utilisation du composant de test
```jsx
import QuickActionsDemo from './components/QuickActionsDemo';

// Dans votre page de développement
<QuickActionsDemo />
```

## 🎯 Comparaison Avant/Après

### ❌ **AVANT (Statique)**
```jsx
const quickActions = [
  {
    title: 'Scanner QR Code',
    description: 'Pointer dans un espace de travail',
    // ... données fixes
  }
  // Toujours les mêmes 4 actions
];
```

### ✅ **APRÈS (Dynamique)**
```jsx
const { quickActions } = useQuickActions();
// 4 à 6+ actions selon le contexte
// Titres, descriptions, couleurs, badges adaptés
// Actions disponibles/indisponibles selon les permissions
// Mise à jour automatique selon l'état utilisateur
```

## 🔥 Avantages du système dynamique

### 🎯 **UX améliorée**
- Actions toujours pertinentes au contexte
- Informations visuelles riches (badges, couleurs)
- Feedback immédiat sur les actions

### ⚡ **Performance**
- Chargement parallèle des données
- Mise à jour temps réel sans rechargement
- Cache intelligent des données contextuelles

### 🛠️ **Maintenabilité**
- Code modulaire avec hooks réutilisables
- Séparation logique/présentation claire
- Tests unitaires sur la logique métier

### 🚀 **Évolutivité**
- Ajout facile de nouvelles actions
- Personnalisation par rôle utilisateur
- Intégration simple avec nouveaux modules

## ✨ Résultat final

Le `QuickActionsGrid` est maintenant **entièrement dynamique** et offre une expérience utilisateur **contextuelle et intelligente**. Les actions s'adaptent automatiquement à l'état de l'utilisateur, affichant uniquement ce qui est pertinent et actionnable selon la situation.

**Le système passe d'un affichage statique de 4 actions fixes à un système intelligent pouvant afficher de 3 à 6+ actions contextuelles avec badges, états, et fonctionnalités temps réel !** 🎉
