import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';

const ScanConfirmationModal = ({ 
  isOpen = false,
  workspace = null,
  user = null,
  departments = [],
  actionType = 'clock-in', // 'clock-in' | 'clock-out'
  onConfirm = () => {},
  onCancel = () => {},
  className = ""
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState(user?.department || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !workspace) return null;

  const departmentOptions = departments?.map(dept => ({
    value: dept?.id,
    label: dept?.name,
    description: `${dept?.employeeCount || 0} employés`
  }));

  const handleConfirm = async () => {
    setIsSubmitting(true);
    
    try {
      await onConfirm({
        workspace,
        department: selectedDepartment,
        actionType,
        timestamp: new Date()?.toISOString()
      });
    } catch (error) {
      console.error('Confirmation error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getActionConfig = () => {
    if (actionType === 'clock-out') {
      return {
        title: 'Confirmer la sortie',
        description: 'Vous allez vous déconnecter de cet espace de travail',
        icon: 'LogOut',
        color: 'text-warning',
        bgColor: 'bg-warning/10',
        buttonText: 'Confirmer la sortie',
        buttonVariant: 'outline'
      };
    }
    
    return {
      title: 'Confirmer l\'entrée',
      description: 'Vous allez vous connecter à cet espace de travail',
      icon: 'LogIn',
      color: 'text-success',
      bgColor: 'bg-success/10',
      buttonText: 'Confirmer l\'entrée',
      buttonVariant: 'default'
    };
  };

  const actionConfig = getActionConfig();
  const currentTime = new Date()?.toLocaleTimeString('fr-FR', { 
    hour: '2-digit', 
    minute: '2-digit' 
  });

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
      <div className={`bg-card border border-border rounded-lg shadow-soft-xl w-full max-w-md ${className}`}>
        {/* Header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-lg ${actionConfig?.bgColor} flex items-center justify-center`}>
              <Icon name={actionConfig?.icon} size={24} className={actionConfig?.color} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">{actionConfig?.title}</h2>
              <p className="text-sm text-muted-foreground">{actionConfig?.description}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Workspace Info */}
          <div className="bg-muted rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <Icon name="Building" size={20} className="text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-foreground">{workspace?.name}</h3>
                <p className="text-sm text-muted-foreground">{workspace?.location}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-medium text-foreground">{currentTime}</p>
                <p className="text-xs text-muted-foreground">Maintenant</p>
              </div>
            </div>
          </div>

          {/* User Info */}
          <div className="flex items-center space-x-3 p-3 bg-card border border-border rounded-lg">
            <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
              <span className="text-sm font-semibold text-primary-foreground">
                {user?.name?.charAt(0) || 'U'}
              </span>
            </div>
            <div>
              <p className="font-medium text-foreground">{user?.name || 'Utilisateur'}</p>
              <p className="text-sm text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          {/* Department Selection */}
          {departments?.length > 1 && (
            <Select
              label="Département"
              placeholder="Sélectionnez votre département"
              options={departmentOptions}
              value={selectedDepartment}
              onChange={setSelectedDepartment}
              required
            />
          )}

          {/* Today's Objective (for clock-in) */}
          {actionType === 'clock-in' && (
            <div className="bg-accent/5 border border-accent/20 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <Icon name="Target" size={16} className="text-accent mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-accent">Objectif du jour</p>
                  <p className="text-sm text-foreground mt-1">
                    "Finaliser la présentation client et préparer les documents de suivi pour la réunion de demain."
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Session Summary (for clock-out) */}
          {actionType === 'clock-out' && (
            <div className="bg-muted rounded-lg p-4">
              <h4 className="font-medium text-foreground mb-3">Résumé de la session</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Début</p>
                  <p className="font-medium text-foreground">09:15</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Durée</p>
                  <p className="font-medium text-foreground">7h 45m</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Pauses</p>
                  <p className="font-medium text-foreground">2 (45m)</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Temps effectif</p>
                  <p className="font-medium text-foreground">7h 00m</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-border">
          <div className="flex space-x-3">
            <Button
              variant="outline"
              fullWidth
              onClick={onCancel}
              disabled={isSubmitting}
            >
              Annuler
            </Button>
            <Button
              variant={actionConfig?.buttonVariant}
              fullWidth
              onClick={handleConfirm}
              loading={isSubmitting}
              disabled={departments?.length > 1 && !selectedDepartment}
              iconName={actionConfig?.icon}
              iconPosition="right"
            >
              {actionConfig?.buttonText}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScanConfirmationModal;