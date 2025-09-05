import React, { useState } from 'react';
import { useQuickActions } from '../../../hooks/useQuickActions';
import QuickActionsGrid from './QuickActionsGrid';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const QuickActionsDemo = () => {
  const [showRawData, setShowRawData] = useState(false);
  const quickActionsHook = useQuickActions();
  const {
    quickActions,
    emergencyAction,
    contextData,
    loading,
    error,
    hasActiveSession,
    canChangeWorkspace,
    hasPendingCorrections
  } = quickActionsHook;

  const handleAction = (action, data) => {
    console.log('Action triggered:', action, data);
    alert(`Action: ${action}\nData: ${JSON.stringify(data, null, 2)}`);
  };

  return (
    <div className="space-y-6">
      {/* Demo Header */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h2 className="text-xl font-semibold text-foreground mb-4">
          Démonstration QuickActions Dynamique
        </h2>
        <p className="text-muted-foreground mb-4">
          Ce composant adapte automatiquement les actions disponibles selon le contexte utilisateur.
        </p>
        
        {/* Context indicators */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div className={`p-3 rounded-lg ${hasActiveSession ? 'bg-success/10 border-success' : 'bg-muted'} border`}>
            <div className="flex items-center space-x-2">
              <Icon 
                name={hasActiveSession ? 'Play' : 'Square'} 
                size={16} 
                className={hasActiveSession ? 'text-success' : 'text-muted-foreground'} 
              />
              <span className="text-sm font-medium">
                Session: {hasActiveSession ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          
          <div className={`p-3 rounded-lg ${canChangeWorkspace ? 'bg-info/10 border-info' : 'bg-muted'} border`}>
            <div className="flex items-center space-x-2">
              <Icon 
                name="ArrowRightLeft" 
                size={16} 
                className={canChangeWorkspace ? 'text-info' : 'text-muted-foreground'} 
              />
              <span className="text-sm font-medium">
                Changement: {canChangeWorkspace ? 'Possible' : 'Non disponible'}
              </span>
            </div>
          </div>
          
          <div className={`p-3 rounded-lg ${hasPendingCorrections ? 'bg-warning/10 border-warning' : 'bg-muted'} border`}>
            <div className="flex items-center space-x-2">
              <Icon 
                name={hasPendingCorrections ? 'AlertCircle' : 'CheckCircle'} 
                size={16} 
                className={hasPendingCorrections ? 'text-warning' : 'text-muted-foreground'} 
              />
              <span className="text-sm font-medium">
                Corrections: {contextData.pendingCorrections || 0}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-3">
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
            onClick={() => quickActionsHook.refreshContext()}
            iconName="RefreshCw"
            iconPosition="left"
          >
            Actualiser les données
          </Button>
        </div>
      </div>

      {/* Raw data display */}
      {showRawData && (
        <div className="bg-card border border-border rounded-lg p-6">
          <h3 className="font-semibold text-foreground mb-4">Données brutes du contexte</h3>
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Context Data */}
            <div>
              <h4 className="font-medium text-foreground mb-2">Contexte</h4>
              <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-48">
                {JSON.stringify({
                  loading,
                  error,
                  hasActiveSession,
                  canChangeWorkspace,
                  hasPendingCorrections,
                  currentSession: contextData.currentSession ? {
                    id: contextData.currentSession.id,
                    status: contextData.currentSession.status,
                    workspace: contextData.currentSession.workspace?.name,
                    clock_in_time: contextData.currentSession.clock_in_time
                  } : null,
                  availableWorkspaces: contextData.availableWorkspaces?.length,
                  pendingCorrections: contextData.pendingCorrections
                }, null, 2)}
              </pre>
            </div>

            {/* Quick Actions */}
            <div>
              <h4 className="font-medium text-foreground mb-2">Actions générées ({quickActions.length})</h4>
              <pre className="bg-muted p-3 rounded text-xs overflow-auto max-h-48">
                {JSON.stringify(quickActions.map(action => ({
                  id: action.id,
                  title: action.title,
                  enabled: action.enabled,
                  badge: action.badge,
                  action: action.action,
                  target: action.target
                })), null, 2)}
              </pre>
            </div>
          </div>

          {/* Emergency Action */}
          {emergencyAction && (
            <div className="mt-4">
              <h4 className="font-medium text-foreground mb-2">Action d'urgence</h4>
              <pre className="bg-muted p-3 rounded text-xs">
                {JSON.stringify(emergencyAction, null, 2)}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Actions disponibles */}
      <div>
        <h3 className="font-semibold text-foreground mb-4">Actions disponibles</h3>
        {quickActions.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {quickActions.map((action) => (
              <div 
                key={action.id} 
                className={`p-3 rounded-lg border ${
                  action.enabled 
                    ? 'border-border bg-card' 
                    : 'border-muted bg-muted/50'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon 
                    name={action.icon} 
                    size={20} 
                    className={action.enabled ? 'text-foreground' : 'text-muted-foreground'} 
                  />
                  <div className="flex-1">
                    <h4 className={`font-medium ${action.enabled ? 'text-foreground' : 'text-muted-foreground'}`}>
                      {action.title}
                      {action.badge && (
                        <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-semibold bg-error text-error-foreground rounded-full">
                          {action.badge}
                        </span>
                      )}
                    </h4>
                    <p className="text-sm text-muted-foreground">{action.description}</p>
                  </div>
                  <div className={`text-xs px-2 py-1 rounded ${
                    action.enabled 
                      ? 'bg-success/10 text-success' 
                      : 'bg-muted text-muted-foreground'
                  }`}>
                    {action.enabled ? 'Activé' : 'Désactivé'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground">Aucune action disponible</p>
        )}
      </div>

      {/* Composant principal */}
      <div>
        <h3 className="font-semibold text-foreground mb-4">Composant QuickActionsGrid</h3>
        <QuickActionsGrid onAction={handleAction} />
      </div>
    </div>
  );
};

export default QuickActionsDemo;
