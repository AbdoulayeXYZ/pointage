import React from 'react';
import Icon from '../AppIcon';

const WorkspaceStatusIndicator = ({ 
  workspace = {},
  showDetails = true,
  variant = 'card', // 'card', 'compact', 'badge'
  className = ""
}) => {
  const {
    name = 'Espace de travail',
    occupancy = { current: 0, capacity: 0 },
    status = 'active', // 'active', 'inactive', 'maintenance'
    lastActivity = null,
    activeEmployees = []
  } = workspace;

  const occupancyPercentage = occupancy?.capacity > 0 
    ? Math.round((occupancy?.current / occupancy?.capacity) * 100) 
    : 0;

  const getStatusConfig = () => {
    switch (status) {
      case 'active':
        return {
          color: 'text-success',
          bgColor: 'bg-success/10',
          icon: 'CheckCircle',
          label: 'Actif'
        };
      case 'maintenance':
        return {
          color: 'text-warning',
          bgColor: 'bg-warning/10',
          icon: 'AlertTriangle',
          label: 'Maintenance'
        };
      case 'inactive':
        return {
          color: 'text-muted-foreground',
          bgColor: 'bg-muted',
          icon: 'XCircle',
          label: 'Inactif'
        };
      default:
        return {
          color: 'text-muted-foreground',
          bgColor: 'bg-muted',
          icon: 'Circle',
          label: 'Inconnu'
        };
    }
  };

  const getOccupancyStatus = () => {
    if (occupancyPercentage >= 90) return { color: 'text-error', label: 'Complet' };
    if (occupancyPercentage >= 75) return { color: 'text-warning', label: 'Élevé' };
    if (occupancyPercentage >= 50) return { color: 'text-accent', label: 'Modéré' };
    return { color: 'text-success', label: 'Disponible' };
  };

  const statusConfig = getStatusConfig();
  const occupancyStatus = getOccupancyStatus();

  if (variant === 'badge') {
    return (
      <div className={`inline-flex items-center space-x-2 px-3 py-1 rounded-full text-sm ${statusConfig?.bgColor} ${className}`}>
        <Icon name={statusConfig?.icon} size={14} className={statusConfig?.color} />
        <span className={statusConfig?.color}>{statusConfig?.label}</span>
        {occupancy?.capacity > 0 && (
          <>
            <span className="text-muted-foreground">•</span>
            <span className={occupancyStatus?.color}>
              {occupancy?.current}/{occupancy?.capacity}
            </span>
          </>
        )}
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={`flex items-center justify-between p-3 bg-card border border-border rounded-lg ${className}`}>
        <div className="flex items-center space-x-3">
          <div className={`w-10 h-10 rounded-lg ${statusConfig?.bgColor} flex items-center justify-center`}>
            <Icon name="Building" size={20} className={statusConfig?.color} />
          </div>
          <div>
            <p className="font-medium text-foreground">{name}</p>
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Icon name={statusConfig?.icon} size={14} className={statusConfig?.color} />
              <span>{statusConfig?.label}</span>
            </div>
          </div>
        </div>
        {occupancy?.capacity > 0 && (
          <div className="text-right">
            <p className={`text-lg font-semibold ${occupancyStatus?.color}`}>
              {occupancy?.current}/{occupancy?.capacity}
            </p>
            <p className="text-xs text-muted-foreground">{occupancyPercentage}%</p>
          </div>
        )}
      </div>
    );
  }

  // Default card variant
  return (
    <div className={`bg-card border border-border rounded-lg p-4 shadow-soft ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className={`w-12 h-12 rounded-lg ${statusConfig?.bgColor} flex items-center justify-center`}>
            <Icon name="Building" size={24} className={statusConfig?.color} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{name}</h3>
            <div className="flex items-center space-x-2 text-sm">
              <Icon name={statusConfig?.icon} size={14} className={statusConfig?.color} />
              <span className={statusConfig?.color}>{statusConfig?.label}</span>
            </div>
          </div>
        </div>
        
        {status === 'active' && (
          <div className="w-3 h-3 bg-success rounded-full pulse-gentle" />
        )}
      </div>
      {showDetails && (
        <>
          {/* Occupancy */}
          {occupancy?.capacity > 0 && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Occupation</span>
                <span className={`text-sm font-medium ${occupancyStatus?.color}`}>
                  {occupancy?.current}/{occupancy?.capacity} ({occupancyPercentage}%)
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    occupancyPercentage >= 90 ? 'bg-error' :
                    occupancyPercentage >= 75 ? 'bg-warning' :
                    occupancyPercentage >= 50 ? 'bg-accent' : 'bg-success'
                  }`}
                  style={{ width: `${Math.min(occupancyPercentage, 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Active Employees */}
          {activeEmployees?.length > 0 && (
            <div className="mb-4">
              <p className="text-sm text-muted-foreground mb-2">Employés actifs</p>
              <div className="flex flex-wrap gap-2">
                {activeEmployees?.slice(0, 3)?.map((employee, index) => (
                  <div key={index} className="flex items-center space-x-2 bg-muted rounded-full px-3 py-1">
                    <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-xs font-medium text-primary-foreground">
                        {employee?.name?.charAt(0) || 'U'}
                      </span>
                    </div>
                    <span className="text-sm text-foreground">{employee?.name}</span>
                  </div>
                ))}
                {activeEmployees?.length > 3 && (
                  <div className="flex items-center justify-center w-8 h-8 bg-muted rounded-full">
                    <span className="text-xs font-medium text-muted-foreground">
                      +{activeEmployees?.length - 3}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Last Activity */}
          {lastActivity && (
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <Icon name="Clock" size={14} />
              <span>Dernière activité: {lastActivity}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default WorkspaceStatusIndicator;