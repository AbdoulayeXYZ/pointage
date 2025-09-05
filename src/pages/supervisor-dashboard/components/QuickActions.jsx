import React from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../../../components/AppIcon';


const QuickActions = ({ 
  pendingApprovals = 0,
  onQuickAction = () => {},
  className = ""
}) => {
  const navigate = useNavigate();

  const quickActions = [
    {
      id: 'corrections',
      title: 'Corrections & Approbations',
      description: 'Traiter les demandes de correction de temps',
      icon: 'CheckCircle',
      color: 'bg-success/10 text-success border-success/20',
      badge: pendingApprovals,
      onClick: () => navigate('/time-corrections-approvals')
    },
    {
      id: 'reports',
      title: 'Rapports & Analytics',
      description: 'Consulter les rapports de productivité',
      icon: 'BarChart3',
      color: 'bg-primary/10 text-primary border-primary/20',
      onClick: () => navigate('/reporting-analytics')
    },
    {
      id: 'workspace',
      title: 'Gestion des espaces',
      description: 'Configurer et surveiller les espaces de travail',
      icon: 'Building',
      color: 'bg-secondary/10 text-secondary border-secondary/20',
      onClick: () => navigate('/workspace-management')
    },
    {
      id: 'export',
      title: 'Export données',
      description: 'Exporter les données pour la paie',
      icon: 'Download',
      color: 'bg-accent/10 text-accent border-accent/20',
      onClick: () => onQuickAction('export')
    }
  ];

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
            <Icon name="Zap" size={20} className="text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">Actions rapides</h3>
            <p className="text-sm text-muted-foreground">Accès direct aux fonctions principales</p>
          </div>
        </div>
      </div>
      <div className="p-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {quickActions?.map((action) => (
            <div
              key={action?.id}
              onClick={action?.onClick}
              className={`relative p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-soft-md hover:scale-105 ${action?.color}`}
            >
              {action?.badge > 0 && (
                <div className="absolute -top-2 -right-2 w-6 h-6 bg-error text-error-foreground rounded-full flex items-center justify-center text-xs font-medium pulse-gentle">
                  {action?.badge > 9 ? '9+' : action?.badge}
                </div>
              )}
              
              <div className="flex items-start space-x-3">
                <div className="w-12 h-12 bg-card rounded-lg flex items-center justify-center shadow-soft">
                  <Icon name={action?.icon} size={24} />
                </div>
                
                <div className="flex-1 min-w-0">
                  <h4 className="font-medium text-foreground mb-1">{action?.title}</h4>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {action?.description}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default QuickActions;