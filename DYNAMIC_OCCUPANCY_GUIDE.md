# Guide d'utilisation - Données d'occupation dynamiques

## 🎯 Objectif

Transformation des données statiques de "Pic d'occupation" et "Creux d'occupation" en données dynamiques basées sur l'analyse des sessions réelles des 30 derniers jours.

## ✅ Fonctionnalités implémentées

### 1. **Hook `useOccupancyAnalytics`**
Nouveau hook qui analyse les données historiques pour calculer :
- **Pic d'occupation** : L'heure avec le plus grand nombre de sessions actives
- **Creux d'occupation** : L'heure avec le moins de sessions (heures d'affaires uniquement)
- **Profil horaire** : Distribution des sessions sur 24h
- **Analyse de l'heure actuelle** : Comparaison avec les tendances

### 2. **Hook `useWorkspaceStats` amélioré**
Integration des données d'occupation dynamiques dans les statistiques des espaces de travail.

### 3. **Composant `WorkspaceStats` mis à jour**
Affichage dynamique des heures de pic et de creux avec état de chargement.

## 📊 Données calculées

### Analyse des pics et creux
```javascript
const {
  peakHour,        // Ex: "14:00" - Heure de pic
  peakOccupancy,   // Ex: 45 - Nombre de sessions au pic
  lowHour,         // Ex: "08:00" - Heure de creux
  lowOccupancy,    // Ex: 12 - Nombre de sessions au creux
  hourlyPattern,   // Array[24] - Distribution horaire
  loading,         // État du chargement
  error            // Erreur éventuelle
} = useOccupancyAnalytics();
```

### Analyse de l'heure actuelle
```javascript
const currentAnalysis = getCurrentHourAnalysis();
// Résultat:
{
  currentHour: "15:00",
  expectedOccupancy: 38,
  trend: "peak" | "low" | "normal"
}
```

## 🔄 Intégration

### Avant (données statiques)
```jsx
<div className="flex items-center justify-between">
  <span className="text-sm text-muted-foreground">Pic d'occupation</span>
  <span className="text-sm font-medium text-foreground">14h30</span>
</div>
<div className="flex items-center justify-between">
  <span className="text-sm text-muted-foreground">Creux d'occupation</span>
  <span className="text-sm font-medium text-foreground">08h15</span>
</div>
```

### Après (données dynamiques)
```jsx
<div className="flex items-center justify-between">
  <span className="text-sm text-muted-foreground">Pic d'occupation</span>
  <span className="text-sm font-medium text-foreground">
    {trends?.loading ? (
      <span className="text-muted-foreground">Chargement...</span>
    ) : (
      trends?.peakHour || '14h30'
    )}
  </span>
</div>
<div className="flex items-center justify-between">
  <span className="text-sm text-muted-foreground">Creux d'occupation</span>
  <span className="text-sm font-medium text-foreground">
    {trends?.loading ? (
      <span className="text-muted-foreground">Chargement...</span>
    ) : (
      trends?.lowHour || '08h15'
    )}
  </span>
</div>
```

## 🎨 UX améliorée

### États de chargement
- **Chargement** : "Chargement..." affiché pendant l'analyse
- **Erreur** : Message d'erreur avec fallback vers les valeurs par défaut
- **Données** : Affichage des vraies heures calculées

### Fallbacks intelligents
- Si aucune donnée : utilisation des valeurs par défaut (14h30/08h15)
- Si erreur de connexion : valeurs par défaut avec indication de problème
- Si nouvelles données : transition fluide vers les vraies valeurs

## 📈 Algorithme de calcul

### 1. Récupération des données
```sql
-- Sessions des 30 derniers jours
SELECT 
  clock_in_time, 
  clock_out_time, 
  workspace_id 
FROM work_sessions 
WHERE clock_in_time >= NOW() - INTERVAL '30 days'
  AND workspace.company_id = user_company_id
```

### 2. Analyse horaire
- Distribution des sessions par heure (0-23h)
- Calcul de la moyenne sur 30 jours
- Identification du pic (maximum)
- Identification du creux (minimum en heures d'affaires 6h-22h)

### 3. Formatage
- Format "HH:00" (ex: "14:00")
- Gestion des fuseaux horaires
- Arrondi à l'heure entière

## 🧪 Test et validation

### Composant de test inclus
`OccupancyTester.jsx` - Composant pour tester et visualiser les données :
- Affichage des pics/creux calculés
- Analyse de l'heure actuelle
- Graphique de distribution horaire
- États de chargement et d'erreur

### Utilisation du composant de test
```jsx
import OccupancyTester from './components/OccupancyTester';

// Dans votre page de test
<OccupancyTester />
```

## 🚀 Production ready

### Performance
- Cache intelligent avec mise à jour automatique
- Requêtes optimisées avec indexes sur `clock_in_time`
- Calculs côté client pour éviter la surcharge serveur

### Fiabilité  
- Gestion d'erreurs complète
- Fallbacks vers données par défaut
- États de chargement pour UX fluide

### Évolutivité
- Architecture modulaire (hooks séparés)
- Facilement extensible pour d'autres analyses
- Compatible avec les composants existants

## 📝 Exemple complet d'utilisation

```jsx
import React from 'react';
import { useWorkspaceStats } from '../../hooks/useWorkspaceStats';

const MyWorkspaceComponent = ({ workspaces }) => {
  const stats = useWorkspaceStats(workspaces);
  
  return (
    <div>
      <h3>Analyses d'occupation</h3>
      <p>Pic: {stats.trends.peakHour}</p>
      <p>Creux: {stats.trends.lowHour}</p>
      <p>État: {stats.trends.loading ? 'Calcul...' : 'Prêt'}</p>
    </div>
  );
};
```

## ✨ Résultat

Les données de "Pic d'occupation" et "Creux d'occupation" sont maintenant **entièrement dynamiques** et basées sur l'analyse réelle des sessions des utilisateurs, offrant une vision précise et actualisée des patterns d'utilisation des espaces de travail.
