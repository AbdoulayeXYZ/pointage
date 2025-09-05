import React from 'react';
import Icon from '../../../components/AppIcon';


const CorrectionRequestCard = ({ 
  request, 
  isSelected = false, 
  onClick = () => {},
  className = ""
}) => {
  const getUrgencyConfig = (urgency) => {
    switch (urgency) {
      case 'high':
        return { color: 'text-error', bgColor: 'bg-error/10', icon: 'AlertTriangle', label: 'Urgent' };
      case 'medium':
        return { color: 'text-warning', bgColor: 'bg-warning/10', icon: 'Clock', label: 'Modéré' };
      case 'low':
        return { color: 'text-success', bgColor: 'bg-success/10', icon: 'Info', label: 'Faible' };
      default:
        return { color: 'text-muted-foreground', bgColor: 'bg-muted', icon: 'Circle', label: 'Normal' };
    }
  };

  const getTypeConfig = (type) => {
    switch (type) {
      case 'forgotten-clock-in':
        return { icon: 'LogIn', label: 'Pointage oublié (Entrée)', color: 'text-primary' };
      case 'forgotten-clock-out':
        return { icon: 'LogOut', label: 'Pointage oublié (Sortie)', color: 'text-primary' };
      case 'session-modification':
        return { icon: 'Edit', label: 'Modification session', color: 'text-accent' };
      case 'time-adjustment':
        return { icon: 'Clock', label: 'Ajustement horaire', color: 'text-secondary' };
      default:
        return { icon: 'FileText', label: 'Autre', color: 'text-muted-foreground' };
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date?.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  const formatTime = (timeString) => {
    if (!timeString) return '--:--';
    const time = new Date(timeString);
    return time?.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const urgencyConfig = getUrgencyConfig(request?.urgency);
  const typeConfig = getTypeConfig(request?.type);

  return (
    <div
      onClick={onClick}
      className={`p-4 border border-border rounded-lg cursor-pointer transition-all duration-200 hover:shadow-soft-md ${
        isSelected ? 'bg-primary/5 border-primary shadow-soft' : 'bg-card hover:bg-muted/30'
      } ${className}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-primary-foreground">
              {request?.employeeName?.charAt(0) || 'U'}
            </span>
          </div>
          <div>
            <h4 className="font-medium text-foreground">{request?.employeeName}</h4>
            <p className="text-sm text-muted-foreground">{request?.department}</p>
          </div>
        </div>
        
        <div className={`px-2 py-1 rounded-full text-xs font-medium ${urgencyConfig?.bgColor} ${urgencyConfig?.color}`}>
          <Icon name={urgencyConfig?.icon} size={12} className="inline mr-1" />
          {urgencyConfig?.label}
        </div>
      </div>
      {/* Request Details */}
      <div className="space-y-2 mb-3">
        <div className="flex items-center space-x-2">
          <Icon name={typeConfig?.icon} size={16} className={typeConfig?.color} />
          <span className="text-sm font-medium text-foreground">{typeConfig?.label}</span>
        </div>
        
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <Icon name="Calendar" size={14} />
          <span>{formatDate(request?.date)}</span>
        </div>

        {request?.originalTime && request?.requestedTime && (
          <div className="text-sm">
            <span className="text-muted-foreground">De </span>
            <span className="font-medium text-error">{formatTime(request?.originalTime)}</span>
            <span className="text-muted-foreground"> à </span>
            <span className="font-medium text-success">{formatTime(request?.requestedTime)}</span>
          </div>
        )}
      </div>
      {/* Status and Timestamp */}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <div className="flex items-center space-x-2">
          <Icon name="Clock" size={12} />
          <span>Soumis {formatDate(request?.submittedAt)}</span>
        </div>
        
        {request?.hasDocuments && (
          <div className="flex items-center space-x-1">
            <Icon name="Paperclip" size={12} />
            <span>Pièces jointes</span>
          </div>
        )}
      </div>
      {/* Quick Preview of Justification */}
      {request?.justification && (
        <div className="mt-2 p-2 bg-muted/50 rounded text-xs text-muted-foreground line-clamp-2">
          {request?.justification}
        </div>
      )}
    </div>
  );
};

export default CorrectionRequestCard;