import React, { useState } from 'react';
import { useTimeAnalytics } from '../../../hooks/useTimeAnalytics';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const AnalyticsDemo = () => {
  const [selectedRange] = useState({
    start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
    end: new Date()
  });
  
  const [filters] = useState({
    workspace: 'all',
    department: 'all',
    sessionType: 'all'
  });

  const [showRawData, setShowRawData] = useState(false);
  
  const analyticsData = useTimeAnalytics(selectedRange, filters);
  const {
    dailyAnalytics,
    weeklyAnalytics,
    workspaceDistribution,
    monthlySummary,
    workSessions,
    timeCorrections,
    disputes,
    workspaces,
    departments,
    loading,
    error,
    lastRefresh
  } = analyticsData;

  const handleExportDemo = async () => {
    try {
      await analyticsData.exportData('json', selectedRange, filters);
    } catch (error) {
      console.error('Export demo failed:', error);
    }
  };

  const handleDisputeDemo = async () => {
    try {
      await analyticsData.submitDispute({
        date: new Date().toISOString().split('T')[0],
        reason: 'Test de contestation depuis la demo',
        description: 'Démonstration du système de contestation dynamique'
      });
    } catch (error) {
      console.error('Dispute demo failed:', error);
    }
  };

  return (
    <div className="space-y-6 p-6">
      {/* Demo Header */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Démonstration Analytics Temporelles Dynamiques
        </h2>
        <p className="text-muted-foreground mb-4">
          Ce système analyse automatiquement vos sessions de travail pour générer des statistiques et graphiques en temps réel.
        </p>
        
        {/* Status indicators */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div className={`p-3 rounded-lg ${loading ? 'bg-info/10 border-info' : 'bg-success/10 border-success'} border`}>
            <div className="flex items-center space-x-2">
              <Icon 
                name={loading ? 'Loader2' : 'CheckCircle'} 
                size={16} 
                className={loading ? 'text-info animate-spin' : 'text-success'} 
              />
              <span className="text-sm font-medium">
                État: {loading ? 'Chargement...' : 'Prêt'}
              </span>
            </div>
          </div>
          
          <div className="p-3 rounded-lg bg-primary/10 border-primary border">
            <div className="flex items-center space-x-2">
              <Icon name="Calendar" size={16} className="text-primary" />
              <span className="text-sm font-medium">
                Sessions: {workSessions?.length || 0}
              </span>
            </div>
          </div>
          
          <div className="p-3 rounded-lg bg-warning/10 border-warning border">
            <div className="flex items-center space-x-2">
              <Icon name="Clock" size={16} className="text-warning" />
              <span className="text-sm font-medium">
                Corrections: {timeCorrections?.length || 0}
              </span>
            </div>
          </div>
          
          <div className="p-3 rounded-lg bg-error/10 border-error border">
            <div className="flex items-center space-x-2">
              <Icon name="AlertTriangle" size={16} className="text-error" />
              <span className="text-sm font-medium">
                Contestations: {disputes?.length || 0}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowRawData(!showRawData)}
            iconName="Code"
            iconPosition="left"
          >
            {showRawData ? 'Masquer' : 'Afficher'} les données brutes
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={handleExportDemo}
            iconName="Download"
            iconPosition="left"
          >
            Test Export JSON
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleDisputeDemo}
            iconName="MessageSquare"
            iconPosition="left"
          >
            Test Contestation
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={() => analyticsData.refreshData()}
            iconName="RefreshCw"
            iconPosition="left"
          >
            Actualiser les données
          </Button>
        </div>
        
        {lastRefresh && (
          <p className="text-xs text-muted-foreground mt-2">
            Dernière mise à jour: {lastRefresh.toLocaleString('fr-FR')}
          </p>
        )}
      </div>

      {/* Error display */}
      {error && (
        <div className="bg-destructive/10 border border-destructive rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="AlertCircle" size={16} className="text-destructive" />
            <span className="font-medium text-destructive">Erreur:</span>
            <span className="text-destructive">{error}</span>
          </div>
        </div>
      )}

      {/* Analytics Summary */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-semibold text-foreground mb-4">Résumé des Analytics</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-medium text-foreground mb-2">Données Quotidiennes</h4>
            <p className="text-2xl font-bold text-primary">{dailyAnalytics?.length || 0}</p>
            <p className="text-xs text-muted-foreground">jours analysés</p>
          </div>
          
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-medium text-foreground mb-2">Espaces Utilisés</h4>
            <p className="text-2xl font-bold text-accent">{workspaceDistribution?.length || 0}</p>
            <p className="text-xs text-muted-foreground">espaces différents</p>
          </div>
          
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-medium text-foreground mb-2">Temps Total</h4>
            <p className="text-lg font-bold text-success">{monthlySummary?.totalHours || '0h'}</p>
            <p className="text-xs text-muted-foreground">sur la période</p>
          </div>
          
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-medium text-foreground mb-2">Corrections</h4>
            <p className="text-2xl font-bold text-warning">{monthlySummary?.approvedCorrections || 0}</p>
            <p className="text-xs text-muted-foreground">approuvées</p>
          </div>
        </div>
      </div>

      {/* Workspace Distribution */}
      {workspaceDistribution && workspaceDistribution.length > 0 && (
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-semibold text-foreground mb-4">Distribution des Espaces</h3>
          <div className="space-y-3">
            {workspaceDistribution.map((workspace, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="w-4 h-4 rounded-full bg-primary"></div>
                  <span className="font-medium text-foreground">{workspace.name}</span>
                </div>
                <div className="text-right">
                  <span className="font-semibold text-foreground">
                    {Math.floor(workspace.value / 60)}h {workspace.value % 60}m
                  </span>
                  <span className="text-sm text-muted-foreground ml-2">
                    ({workspace.percentage}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Raw data display */}
      {showRawData && (
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-semibold text-foreground mb-4">Données brutes</h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Analytics */}
            <div>
              <h4 className="font-medium text-foreground mb-2">Analytics Quotidiennes</h4>
              <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                {JSON.stringify(dailyAnalytics?.slice(0, 3) || [], null, 2)}
              </pre>
            </div>

            {/* Weekly Analytics */}
            <div>
              <h4 className="font-medium text-foreground mb-2">Analytics Hebdomadaires</h4>
              <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                {JSON.stringify(weeklyAnalytics || [], null, 2)}
              </pre>
            </div>

            {/* Workspace Distribution */}
            <div>
              <h4 className="font-medium text-foreground mb-2">Distribution des Espaces</h4>
              <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                {JSON.stringify(workspaceDistribution || [], null, 2)}
              </pre>
            </div>

            {/* Monthly Summary */}
            <div>
              <h4 className="font-medium text-foreground mb-2">Résumé Mensuel</h4>
              <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-64">
                {JSON.stringify(monthlySummary || {}, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Feature list */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h3 className="font-semibold text-foreground mb-4">Fonctionnalités Dynamiques</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-3">
            <h4 className="font-medium text-foreground">Analyses en Temps Réel</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>Calcul automatique des statistiques quotidiennes</span>
              </li>
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>Graphiques hebdomadaires dynamiques</span>
              </li>
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>Distribution des espaces en temps réel</span>
              </li>
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>Résumés mensuels automatisés</span>
              </li>
            </ul>
          </div>
          
          <div className="space-y-3">
            <h4 className="font-medium text-foreground">Fonctionnalités Intégrées</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>Export de données (JSON, CSV)</span>
              </li>
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>Système de contestation intégré</span>
              </li>
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>Filtrage par espace et département</span>
              </li>
              <li className="flex items-center space-x-2">
                <Icon name="Check" size={14} className="text-success" />
                <span>États de chargement et d'erreur</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDemo;
