import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuickActions } from '../../../hooks/useQuickActions';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';

const QuickActionsGrid = ({ 
  user = null,
  onAction = () => {},
  className = ""
}) => {
  const navigate = useNavigate();
  
  // Use dynamic quick actions hook
  const {
    quickActions,
    emergencyAction,
    loading,
    error,
    handleQuickClockOut,
    handleBreakToggle,
    hasActiveSession,
    contextData
  } = useQuickActions();

  const handleActionClick = async (action) => {
    if (!action?.enabled) return;
    
    try {
      switch (action.action) {
        case 'navigate':
          navigate(action.target);
          break;
        case 'function':
          if (action.target === 'quick-clockout') {
            await handleQuickClockOut();
          } else if (action.target === 'break-toggle') {
            await handleBreakToggle();
          }
          break;
        case 'modal':
          onAction(action.target, { contextData });
          break;
        case 'emergency':
          onAction('emergency', { contact: emergencyAction?.contact });
          break;
        default:
          onAction(action.id, action);
          break;
      }
    } catch (error) {
      console.error('Error executing action:', error);
      onAction('error', { 
        message: `Erreur lors de l'exécution de l'action "${action.title}"`,
        error
      });
    }
  };

  return (
    <div className={`bg-card border border-border rounded-lg p-6 shadow-soft ${className}`}>
      {/* Header */}
      <div className="flex items-center space-x-3 mb-6">
        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
          {loading ? (
            <LoadingSpinner size="sm" />
          ) : (
            <Icon name="Zap" size={20} className="text-primary" />
          )}
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Actions rapides</h3>
          <p className="text-sm text-muted-foreground">
            {hasActiveSession ? 'Session active - Actions contextuelles' : 'Accès direct aux fonctions principales'}
          </p>
        </div>
        {hasActiveSession && (
          <div className="ml-auto">
            <div className="w-3 h-3 bg-success rounded-full animate-pulse" title="Session active" />
          </div>
        )}
      </div>
      {/* Actions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {loading ? (
          // Loading skeleton
          Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="p-4 rounded-lg bg-muted animate-pulse">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 bg-muted-foreground/20 rounded" />
                <div className="flex-1">
                  <div className="w-24 h-4 bg-muted-foreground/20 rounded mb-2" />
                  <div className="w-32 h-3 bg-muted-foreground/20 rounded" />
                </div>
              </div>
            </div>
          ))
        ) : error ? (
          // Error state
          <div className="col-span-full p-6 text-center">
            <Icon name="AlertTriangle" size={32} className="mx-auto mb-2 text-error" />
            <p className="text-sm text-error mb-2">Erreur de chargement</p>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        ) : quickActions?.length === 0 ? (
          // Empty state
          <div className="col-span-full p-6 text-center">
            <Icon name="Zap" size={32} className="mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Aucune action disponible</p>
          </div>
        ) : (
          quickActions?.map((action) => (
            <button
              key={action?.id}
              onClick={() => handleActionClick(action)}
              disabled={!action?.enabled}
              className={`group relative p-4 rounded-lg transition-all duration-200 hover-lift ${
                action?.enabled ? `${action?.color} ${action?.hoverColor}` : 'bg-muted text-muted-foreground cursor-not-allowed'
              } focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2`}
            >
              {/* Badge for notifications/counts */}
              {action?.badge && (
                <div className="absolute -top-2 -right-2 w-6 h-6 bg-error text-error-foreground text-xs font-semibold rounded-full flex items-center justify-center z-10">
                  {action.badge}
                </div>
              )}
              
              <div className="flex items-start space-x-3">
                <div className="flex-shrink-0">
                  <Icon 
                    name={action?.icon} 
                    size={24} 
                    className={`transition-transform ${
                      action?.enabled ? 'group-hover:scale-110' : 'opacity-50'
                    }`} 
                  />
                </div>
                <div className="flex-1 text-left">
                  <h4 className="font-medium mb-1">
                    {action?.title}
                  </h4>
                  <p className={`text-sm ${
                    action?.enabled ? 'opacity-90' : 'opacity-60'
                  }`}>
                    {action?.description}
                  </p>
                </div>
                <Icon 
                  name="ChevronRight" 
                  size={16} 
                  className={`transition-transform ${
                    action?.enabled 
                      ? 'opacity-60 group-hover:translate-x-1' 
                      : 'opacity-30'
                  }`} 
                />
              </div>
            </button>
          ))
        )}
      </div>
      {/* Emergency Action */}
      {emergencyAction && (
        <div className="mt-6 pt-6 border-t border-border">
          <Button
            variant="outline"
            fullWidth
            iconName={emergencyAction.icon}
            iconPosition="left"
            onClick={() => onAction('emergency', { contact: emergencyAction.contact })}
            className="border-error text-error hover:bg-error hover:text-error-foreground"
            disabled={!emergencyAction.enabled}
          >
            {emergencyAction.title}
          </Button>
          {emergencyAction.contact && (
            <p className="text-xs text-muted-foreground text-center mt-2">
              Contact: {emergencyAction.contact}
            </p>
          )}
        </div>
      )}
    </div>
  );
};

export default QuickActionsGrid;