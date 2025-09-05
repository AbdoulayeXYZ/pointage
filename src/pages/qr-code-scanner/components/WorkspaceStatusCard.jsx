import React from 'react';
import Icon from '../../../components/AppIcon';

const WorkspaceStatusCard = ({ 
  user = {},
  currentWorkspace = null,
  isClocked = false,
  sessionDuration = null,
  className = ""
}) => {
  const formatDuration = (minutes) => {
    if (!minutes) return '00:00';
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours?.toString()?.padStart(2, '0')}:${mins?.toString()?.padStart(2, '0')}`;
  };

  const getStatusConfig = () => {
    if (isClocked && currentWorkspace) {
      return {
        status: 'Actif',
        color: 'text-success',
        bgColor: 'bg-success/10',
        icon: 'CheckCircle'
      };
    }
    return {
      status: 'Inactif',
      color: 'text-muted-foreground',
      bgColor: 'bg-muted',
      icon: 'Clock'
    };
  };

  const statusConfig = getStatusConfig();

  return (
    <div className={`bg-card border border-border rounded-lg p-4 shadow-soft ${className}`}>
      <div className="flex items-center justify-between">
        {/* User Info */}
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
            <span className="text-lg font-semibold text-primary-foreground">
              {user?.name?.charAt(0) || 'U'}
            </span>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{user?.name || 'Utilisateur'}</h3>
            <p className="text-sm text-muted-foreground">{user?.department || 'Département'}</p>
          </div>
        </div>

        {/* Status Indicator */}
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${statusConfig?.bgColor}`}>
          <Icon name={statusConfig?.icon} size={16} className={statusConfig?.color} />
          <span className={`text-sm font-medium ${statusConfig?.color}`}>
            {statusConfig?.status}
          </span>
        </div>
      </div>
      {/* Current Session Info */}
      {isClocked && currentWorkspace && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Espace actuel</p>
              <div className="flex items-center space-x-2">
                <Icon name="MapPin" size={16} className="text-accent" />
                <span className="text-sm font-medium text-foreground">
                  {currentWorkspace?.name}
                </span>
              </div>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Durée</p>
              <div className="flex items-center space-x-2">
                <Icon name="Timer" size={16} className="text-primary" />
                <span className="text-sm font-medium text-foreground">
                  {formatDuration(sessionDuration)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Quick Stats */}
      <div className="mt-4 pt-4 border-t border-border">
        <div className="grid grid-cols-3 gap-4 text-center">
          <div>
            <p className="text-lg font-semibold text-foreground">7h 45m</p>
            <p className="text-xs text-muted-foreground">Aujourd'hui</p>
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">38h 20m</p>
            <p className="text-xs text-muted-foreground">Cette semaine</p>
          </div>
          <div>
            <p className="text-lg font-semibold text-foreground">3</p>
            <p className="text-xs text-muted-foreground">Espaces</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceStatusCard;