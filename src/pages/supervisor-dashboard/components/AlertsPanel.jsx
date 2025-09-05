import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import { useAlerts } from '../../../hooks/useAlerts';

const AlertsPanel = ({ 
  className = "",
  refreshInterval = 30000 // Refresh every 30 seconds by default
}) => {
  const [filter, setFilter] = useState('all');
  
  // Use dynamic alerts hook
  const {
    alerts,
    isLoading,
    error,
    refreshAlerts,
    handleAlertAction,
    dismissAlert,
    getAlertStats
  } = useAlerts(refreshInterval);
  
  // Get alert statistics
  const alertStats = getAlertStats();

  const alertTypes = {
    tardiness: {
      label: 'Retard',
      icon: 'Clock',
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/20'
    },
    absence: {
      label: 'Absence',
      icon: 'UserX',
      color: 'text-error',
      bgColor: 'bg-error/10',
      borderColor: 'border-error/20'
    },
    overtime: {
      label: 'Heures sup.',
      icon: 'AlertTriangle',
      color: 'text-accent',
      bgColor: 'bg-accent/10',
      borderColor: 'border-accent/20'
    },
    extended_break: {
      label: 'Pause prolongée',
      icon: 'Pause',
      color: 'text-warning',
      bgColor: 'bg-warning/10',
      borderColor: 'border-warning/20'
    },
    approval_needed: {
      label: 'Approbation requise',
      icon: 'CheckCircle',
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      borderColor: 'border-primary/20'
    }
  };

  const getFilteredAlerts = () => {
    if (filter === 'all') return alerts;
    return alerts?.filter(alert => alert?.type === filter);
  };

  const getAlertPriority = (alert) => {
    switch (alert?.priority) {
      case 'high':
        return 'border-l-4 border-l-error';
      case 'medium':
        return 'border-l-4 border-l-warning';
      default:
        return 'border-l-4 border-l-primary';
    }
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const alertTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - alertTime) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'À l\'instant';
    if (diffInMinutes < 60) return `Il y a ${diffInMinutes}min`;
    if (diffInMinutes < 1440) return `Il y a ${Math.floor(diffInMinutes / 60)}h`;
    return alertTime?.toLocaleDateString('fr-FR');
  };

  const filteredAlerts = getFilteredAlerts();
  const alertCounts = alertStats.byType;

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
              alertStats.byPriority.high > 0 
                ? 'bg-destructive/10' 
                : alertStats.total > 0 
                  ? 'bg-warning/10' 
                  : 'bg-success/10'
            }`}>
              <Icon 
                name={alertStats.total > 0 ? "AlertTriangle" : "CheckCircle"} 
                size={20} 
                className={`${
                  alertStats.byPriority.high > 0 
                    ? 'text-destructive' 
                    : alertStats.total > 0 
                      ? 'text-warning' 
                      : 'text-success'
                }`} 
              />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">
                Alertes du jour
                {isLoading && (
                  <LoadingSpinner size="sm" className="ml-2" />
                )}
              </h3>
              <p className="text-sm text-muted-foreground">
                {alertStats.total} alerte{alertStats.total > 1 ? 's' : ''} active{alertStats.total > 1 ? 's' : ''}
                {alertStats.actionRequired > 0 && (
                  <span className="text-warning ml-1">
                    ({alertStats.actionRequired} à traiter)
                  </span>
                )}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <Button 
              variant="ghost" 
              size="sm" 
              iconName="RefreshCw"
              onClick={refreshAlerts}
              disabled={isLoading}
              loading={isLoading}
            >
              Actualiser
            </Button>
            <Button variant="outline" size="sm" iconName="Settings">
              Configurer
            </Button>
          </div>
        </div>
        
        {/* Error message */}
        {error && (
          <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <div className="flex items-center space-x-2">
              <Icon name="AlertTriangle" size={16} className="text-destructive" />
              <p className="text-sm text-destructive">Erreur lors du chargement des alertes: {error}</p>
            </div>
          </div>
        )}

        {/* Alert Type Filters */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-micro ${
              filter === 'all' ?'bg-primary text-primary-foreground' :'bg-muted text-muted-foreground hover:bg-muted/80'
            }`}
          >
            Toutes ({alertStats.total})
          </button>
          
          {Object.entries(alertTypes)?.map(([type, config]) => (
            (alertCounts?.[type] || 0) > 0 && (
              <button
                key={type}
                onClick={() => setFilter(type)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-micro ${
                  filter === type
                    ? `${config?.bgColor} ${config?.color}`
                    : 'bg-muted text-muted-foreground hover:bg-muted/80'
                }`}
              >
                {config?.label} ({alertCounts?.[type] || 0})
              </button>
            )
          ))}
        </div>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {isLoading && alerts.length === 0 ? (
          <div className="p-8 text-center">
            <LoadingSpinner size="lg" className="mx-auto mb-3" />
            <p className="text-muted-foreground">Chargement des alertes...</p>
          </div>
        ) : filteredAlerts?.length === 0 ? (
          <div className="p-8 text-center">
            <Icon 
              name={filter === 'all' ? "CheckCircle" : "Filter"} 
              size={32} 
              className="mx-auto mb-3 text-success opacity-50" 
            />
            <p className="text-muted-foreground">
              {filter === 'all' 
                ? (alertStats.total === 0 
                    ? 'Aucune alerte aujourd\'hui ! Tout va bien.' 
                    : 'Aucune alerte active')
                : `Aucune alerte de type "${alertTypes[filter]?.label}"`
              }
            </p>
            {filter !== 'all' && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => setFilter('all')}
                className="mt-2"
              >
                Voir toutes les alertes
              </Button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredAlerts?.map((alert) => {
              const typeConfig = alertTypes?.[alert?.type] || alertTypes?.approval_needed;
              
              return (
                <div 
                  key={alert?.id} 
                  className={`p-4 transition-micro hover:bg-muted/30 ${getAlertPriority(alert)}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-3 flex-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${typeConfig?.bgColor}`}>
                        <Icon name={typeConfig?.icon} size={16} className={typeConfig?.color} />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2 mb-1">
                          <h4 className="font-medium text-foreground">{alert?.title}</h4>
                          <span className={`text-xs px-2 py-1 rounded-full ${typeConfig?.bgColor} ${typeConfig?.color}`}>
                            {typeConfig?.label}
                          </span>
                        </div>
                        
                        <p className="text-sm text-muted-foreground mb-2">
                          {alert?.description}
                        </p>
                        
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground">
                          <div className="flex items-center space-x-1">
                            <Icon name="User" size={12} />
                            <span>{alert?.employeeName}</span>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Icon name="Clock" size={12} />
                            <span>{formatTime(alert?.timestamp)}</span>
                          </div>
                          {alert?.workspace && (
                            <div className="flex items-center space-x-1">
                              <Icon name="MapPin" size={12} />
                              <span>{alert?.workspace}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2 ml-4">
                      {alert?.actionRequired && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleAlertAction(alert)}
                          className="text-xs"
                          disabled={isLoading}
                        >
                          {alert?.actionLabel || 'Traiter'}
                        </Button>
                      )}
                      
                      <Button
                        variant="ghost"
                        size="sm"
                        iconName="X"
                        onClick={() => dismissAlert(alert?.id)}
                        className="text-muted-foreground hover:text-foreground"
                        disabled={isLoading}
                        title="Masquer cette alerte"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AlertsPanel;