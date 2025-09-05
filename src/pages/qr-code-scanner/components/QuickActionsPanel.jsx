import React from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const QuickActionsPanel = ({ 
  user = null,
  onEmergencyAction = () => {},
  className = ""
}) => {
  const quickActions = [
    {
      key: 'dashboard',
      label: 'Tableau de bord',
      description: 'Voir votre activité',
      icon: 'LayoutDashboard',
      color: 'text-primary',
      bgColor: 'bg-primary/10',
      path: '/employee-dashboard'
    },
    {
      key: 'session-management',
      label: 'Gérer session',
      description: 'Contrôler votre temps',
      icon: 'Timer',
      color: 'text-accent',
      bgColor: 'bg-accent/10',
      path: '/work-session-management'
    },
    {
      key: 'history',
      label: 'Historique',
      description: 'Consulter vos données',
      icon: 'History',
      color: 'text-secondary',
      bgColor: 'bg-secondary/10',
      path: '/time-history-analytics'
    }
  ];

  return (
    <div className={`bg-card border border-border rounded-lg p-4 shadow-soft ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">Actions rapides</h3>
        <Icon name="Zap" size={16} className="text-muted-foreground" />
      </div>
      {/* Quick Actions Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {quickActions?.map((action) => (
          <Link
            key={action?.key}
            to={action?.path}
            className="group block p-3 rounded-lg border border-border hover:border-primary/20 transition-all duration-200 hover-lift"
          >
            <div className="flex items-center space-x-3">
              <div className={`w-10 h-10 rounded-lg ${action?.bgColor} flex items-center justify-center group-hover:scale-110 transition-transform`}>
                <Icon name={action?.icon} size={18} className={action?.color} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-foreground group-hover:text-primary transition-colors">
                  {action?.label}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {action?.description}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
      {/* Emergency Action */}
      <div className="pt-4 border-t border-border">
        <Button
          variant="outline"
          fullWidth
          onClick={onEmergencyAction}
          iconName="AlertTriangle"
          iconPosition="left"
          className="text-warning border-warning/20 hover:bg-warning/10 hover:border-warning/30"
        >
          Signaler une urgence
        </Button>
      </div>
      {/* Help Section */}
      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-start space-x-2">
          <Icon name="HelpCircle" size={16} className="text-muted-foreground mt-0.5" />
          <div>
            <p className="text-xs font-medium text-foreground mb-1">Besoin d'aide ?</p>
            <p className="text-xs text-muted-foreground">
              Contactez votre superviseur ou consultez le guide d'utilisation.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickActionsPanel;