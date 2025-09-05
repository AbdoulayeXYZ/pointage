import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const CorrectionDetailPanel = ({ 
  request, 
  onApprove = () => {},
  onReject = () => {},
  onRequestInfo = () => {},
  className = ""
}) => {
  const [comment, setComment] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (!request) {
    return (
      <div className={`bg-card border border-border rounded-lg p-8 text-center ${className}`}>
        <Icon name="FileText" size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
        <h3 className="text-lg font-medium text-foreground mb-2">Aucune demande sélectionnée</h3>
        <p className="text-muted-foreground">
          Sélectionnez une demande de correction dans la liste pour voir les détails
        </p>
      </div>
    );
  }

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

  const formatDateTime = (dateString) => {
    const date = new Date(dateString);
    return date?.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calculateTimeDifference = () => {
    if (!request?.originalTime || !request?.requestedTime) return null;
    
    const original = new Date(request.originalTime);
    const requested = new Date(request.requestedTime);
    const diffMs = requested - original;
    const diffHours = Math.floor(Math.abs(diffMs) / (1000 * 60 * 60));
    const diffMinutes = Math.floor((Math.abs(diffMs) % (1000 * 60 * 60)) / (1000 * 60));
    
    const sign = diffMs >= 0 ? '+' : '-';
    return `${sign}${diffHours}h${diffMinutes?.toString()?.padStart(2, '0')}`;
  };

  const handleAction = async (action) => {
    if (!comment?.trim() && action !== 'approve') {
      return;
    }

    setIsProcessing(true);
    try {
      switch (action) {
        case 'approve':
          await onApprove(request?.id, comment);
          break;
        case 'reject':
          await onReject(request?.id, comment);
          break;
        case 'request-info':
          await onRequestInfo(request?.id, comment);
          break;
      }
      setComment('');
    } finally {
      setIsProcessing(false);
    }
  };

  const typeConfig = getTypeConfig(request?.type);
  const urgencyConfig = getUrgencyConfig(request?.urgency);
  const timeDiff = calculateTimeDifference();

  return (
    <div className={`bg-card border border-border rounded-lg overflow-hidden ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center space-x-4">
            <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
              <span className="text-lg font-medium text-primary-foreground">
                {request?.employeeName?.charAt(0) || 'U'}
              </span>
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">{request?.employeeName}</h2>
              <p className="text-muted-foreground">{request?.department} • {request?.employeeId}</p>
            </div>
          </div>
          
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${urgencyConfig?.bgColor} ${urgencyConfig?.color}`}>
            <Icon name={urgencyConfig?.icon} size={14} className="inline mr-1" />
            {urgencyConfig?.label}
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Icon name={typeConfig?.icon} size={20} className={typeConfig?.color} />
          <span className="text-lg font-medium text-foreground">{typeConfig?.label}</span>
        </div>
      </div>
      {/* Content */}
      <div className="p-6 space-y-6">
        {/* Time Comparison */}
        <div className="bg-muted/30 rounded-lg p-4">
          <h3 className="font-medium text-foreground mb-3">Comparaison des horaires</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Horaire original</p>
              <p className="text-lg font-semibold text-error">
                {request?.originalTime ? formatDateTime(request?.originalTime) : 'Non renseigné'}
              </p>
            </div>
            <div className="flex items-center justify-center">
              <Icon name="ArrowRight" size={24} className="text-muted-foreground" />
              {timeDiff && (
                <span className={`ml-2 px-2 py-1 rounded text-sm font-medium ${
                  timeDiff?.startsWith('+') ? 'bg-success/10 text-success' : 'bg-error/10 text-error'
                }`}>
                  {timeDiff}
                </span>
              )}
            </div>
            <div className="text-center">
              <p className="text-sm text-muted-foreground mb-1">Horaire demandé</p>
              <p className="text-lg font-semibold text-success">
                {request?.requestedTime ? formatDateTime(request?.requestedTime) : 'Non renseigné'}
              </p>
            </div>
          </div>
        </div>

        {/* Request Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-medium text-foreground mb-2">Détails de la demande</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Date concernée:</span>
                <span className="font-medium">{new Date(request.date)?.toLocaleDateString('fr-FR')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Soumis le:</span>
                <span className="font-medium">{formatDateTime(request?.submittedAt)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Espace de travail:</span>
                <span className="font-medium">{request?.workspace || 'Non spécifié'}</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-medium text-foreground mb-2">Impact sur la paie</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Heures supplémentaires:</span>
                <span className={`font-medium ${request?.overtimeImpact > 0 ? 'text-warning' : 'text-success'}`}>
                  {request?.overtimeImpact > 0 ? `+${request?.overtimeImpact}h` : 'Aucun impact'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Validation requise:</span>
                <span className="font-medium">
                  {request?.requiresValidation ? 'Oui' : 'Non'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Justification */}
        <div>
          <h4 className="font-medium text-foreground mb-2">Justification de l'employé</h4>
          <div className="bg-muted/50 rounded-lg p-4">
            <p className="text-foreground whitespace-pre-wrap">
              {request?.justification || 'Aucune justification fournie'}
            </p>
          </div>
        </div>

        {/* Supporting Documents */}
        {request?.documents && request?.documents?.length > 0 && (
          <div>
            <h4 className="font-medium text-foreground mb-2">Pièces justificatives</h4>
            <div className="space-y-2">
              {request?.documents?.map((doc, index) => (
                <div key={index} className="flex items-center space-x-3 p-3 bg-muted/30 rounded-lg">
                  <Icon name="FileText" size={20} className="text-primary" />
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{doc?.name}</p>
                    <p className="text-sm text-muted-foreground">{doc?.size} • {doc?.type}</p>
                  </div>
                  <Button variant="ghost" size="sm" iconName="Download">
                    Télécharger
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Validation Rules Check */}
        {request?.validationWarnings && request?.validationWarnings?.length > 0 && (
          <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Icon name="AlertTriangle" size={20} className="text-warning" />
              <h4 className="font-medium text-warning">Avertissements de validation</h4>
            </div>
            <ul className="space-y-1 text-sm text-warning">
              {request?.validationWarnings?.map((warning, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <Icon name="Dot" size={16} className="mt-0.5" />
                  <span>{warning}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Comment Section */}
        <div>
          <Input
            label="Commentaire (obligatoire pour rejet/demande d'info)"
            type="textarea"
            placeholder="Ajoutez un commentaire pour expliquer votre décision..."
            value={comment}
            onChange={(e) => setComment(e?.target?.value)}
            rows={3}
            className="mb-4"
          />
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-border">
          <Button
            variant="success"
            iconName="Check"
            onClick={() => handleAction('approve')}
            disabled={isProcessing}
            loading={isProcessing}
            className="flex-1"
          >
            Approuver
          </Button>
          
          <Button
            variant="outline"
            iconName="MessageCircle"
            onClick={() => handleAction('request-info')}
            disabled={isProcessing || !comment?.trim()}
            className="flex-1"
          >
            Demander plus d'infos
          </Button>
          
          <Button
            variant="destructive"
            iconName="X"
            onClick={() => handleAction('reject')}
            disabled={isProcessing || !comment?.trim()}
            className="flex-1"
          >
            Rejeter
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CorrectionDetailPanel;