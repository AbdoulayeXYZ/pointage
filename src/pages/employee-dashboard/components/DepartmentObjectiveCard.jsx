import React from 'react';
import Icon from '../../../components/AppIcon';

const DepartmentObjectiveCard = ({ 
  objective = null,
  department = null,
  className = ""
}) => {
  const defaultObjective = {
    id: 1,
    title: "Améliorer la satisfaction client",
    description: "Concentrez-vous sur la qualité du service et la réactivité aux demandes clients pour atteindre un taux de satisfaction de 95%.",
    priority: "high",
    deadline: "2025-08-30",
    progress: 75,
    assignedBy: "Marie Dubois",
    createdAt: "2025-08-26"
  };

  const currentObjective = objective || defaultObjective;
  const currentDepartment = department || { name: "Service Client", color: "#1E40AF" };

  const getPriorityConfig = (priority) => {
    switch (priority) {
      case 'high':
        return { color: 'text-error', bgColor: 'bg-error/10', icon: 'AlertTriangle', label: 'Priorité élevée' };
      case 'medium':
        return { color: 'text-warning', bgColor: 'bg-warning/10', icon: 'Clock', label: 'Priorité moyenne' };
      case 'low':
        return { color: 'text-success', bgColor: 'bg-success/10', icon: 'CheckCircle', label: 'Priorité faible' };
      default:
        return { color: 'text-muted-foreground', bgColor: 'bg-muted', icon: 'Circle', label: 'Non définie' };
    }
  };

  const priorityConfig = getPriorityConfig(currentObjective?.priority);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date?.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const getDaysRemaining = (deadline) => {
    const today = new Date();
    const deadlineDate = new Date(deadline);
    const diffTime = deadlineDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { text: 'Échéance dépassée', color: 'text-error' };
    if (diffDays === 0) return { text: 'Échéance aujourd\'hui', color: 'text-warning' };
    if (diffDays === 1) return { text: '1 jour restant', color: 'text-warning' };
    if (diffDays <= 7) return { text: `${diffDays} jours restants`, color: 'text-warning' };
    return { text: `${diffDays} jours restants`, color: 'text-muted-foreground' };
  };

  const daysRemaining = getDaysRemaining(currentObjective?.deadline);

  return (
    <div className={`bg-card border border-border rounded-lg p-6 shadow-soft ${className}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div 
            className="w-12 h-12 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: `${currentDepartment?.color}20` }}
          >
            <Icon name="Target" size={24} style={{ color: currentDepartment?.color }} />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Objectif du jour</h3>
            <p className="text-sm text-muted-foreground">{currentDepartment?.name}</p>
          </div>
        </div>
        
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${priorityConfig?.bgColor}`}>
          <Icon name={priorityConfig?.icon} size={14} className={priorityConfig?.color} />
          <span className={`text-xs font-medium ${priorityConfig?.color}`}>
            {priorityConfig?.label}
          </span>
        </div>
      </div>
      {/* Objective Content */}
      <div className="mb-4">
        <h4 className="text-lg font-medium text-foreground mb-2">
          {currentObjective?.title}
        </h4>
        <p className="text-sm text-muted-foreground leading-relaxed">
          {currentObjective?.description}
        </p>
      </div>
      {/* Progress Bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Progression</span>
          <span className="text-sm font-medium text-foreground">
            {currentObjective?.progress}%
          </span>
        </div>
        <div className="w-full bg-muted rounded-full h-2">
          <div 
            className="h-2 rounded-full transition-all duration-300"
            style={{ 
              width: `${Math.min(currentObjective?.progress, 100)}%`,
              backgroundColor: currentDepartment?.color
            }}
          />
        </div>
      </div>
      {/* Footer Info */}
      <div className="flex items-center justify-between text-sm">
        <div className="flex items-center space-x-2 text-muted-foreground">
          <Icon name="User" size={14} />
          <span>Assigné par {currentObjective?.assignedBy}</span>
        </div>
        
        <div className="flex items-center space-x-2">
          <Icon name="Calendar" size={14} className={daysRemaining?.color} />
          <span className={daysRemaining?.color}>{daysRemaining?.text}</span>
        </div>
      </div>
    </div>
  );
};

export default DepartmentObjectiveCard;