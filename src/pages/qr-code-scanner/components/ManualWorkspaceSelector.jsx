import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Select from '../../../components/ui/Select';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';

const ManualWorkspaceSelector = ({ 
  workspaces = [],
  onWorkspaceSelect = () => {},
  isDegradedMode = false,
  className = ""
}) => {
  const [selectedWorkspace, setSelectedWorkspace] = useState('');
  const [justification, setJustification] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const workspaceOptions = workspaces?.map(workspace => ({
    value: workspace?.id,
    label: workspace?.name,
    description: `${workspace?.location} • ${workspace?.occupancy?.current || 0}/${workspace?.occupancy?.capacity || 0} personnes`,
    disabled: workspace?.status !== 'active'
  }));

  const handleSubmit = async () => {
    if (!selectedWorkspace) return;

    setIsSubmitting(true);
    
    try {
      const selectedWorkspaceData = workspaces?.find(w => w?.id === selectedWorkspace);
      await onWorkspaceSelect({
        workspace: selectedWorkspaceData,
        method: isDegradedMode ? 'manual_degraded' : 'manual',
        justification: isDegradedMode ? justification : null
      });
    } catch (error) {
      console.error('Manual workspace selection error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid = selectedWorkspace && (!isDegradedMode || justification?.trim()?.length > 0);

  return (
    <div className={`bg-card border border-border rounded-lg p-4 shadow-soft ${className}`}>
      {/* Header */}
      <div className="flex items-center space-x-3 mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
          isDegradedMode ? 'bg-warning/10' : 'bg-accent/10'
        }`}>
          <Icon 
            name={isDegradedMode ? "AlertTriangle" : "MapPin"} 
            size={20} 
            className={isDegradedMode ? 'text-warning' : 'text-accent'} 
          />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">
            {isDegradedMode ? 'Mode dégradé' : 'Sélection manuelle'}
          </h3>
          <p className="text-sm text-muted-foreground">
            {isDegradedMode 
              ? 'QR code indisponible - Sélection manuelle requise' :'Choisissez votre espace de travail'
            }
          </p>
        </div>
      </div>
      {/* Degraded Mode Warning */}
      {isDegradedMode && (
        <div className="bg-warning/10 border border-warning/20 rounded-lg p-3 mb-4">
          <div className="flex items-start space-x-2">
            <Icon name="AlertTriangle" size={16} className="text-warning mt-0.5" />
            <div>
              <p className="text-sm font-medium text-warning">Mode dégradé activé</p>
              <p className="text-xs text-warning/80 mt-1">
                Une justification est requise pour cette sélection manuelle.
              </p>
            </div>
          </div>
        </div>
      )}
      {/* Workspace Selection */}
      <div className="space-y-4">
        <Select
          label="Espace de travail"
          placeholder="Sélectionnez un espace de travail"
          options={workspaceOptions}
          value={selectedWorkspace}
          onChange={setSelectedWorkspace}
          searchable
          required
        />

        {/* Justification for Degraded Mode */}
        {isDegradedMode && (
          <Input
            label="Justification"
            type="text"
            placeholder="Expliquez pourquoi vous utilisez la sélection manuelle..."
            description="Décrivez brièvement la raison (QR code endommagé, problème technique, etc.)"
            value={justification}
            onChange={(e) => setJustification(e?.target?.value)}
            required
            minLength={10}
          />
        )}

        {/* Selected Workspace Info */}
        {selectedWorkspace && (
          <div className="bg-muted rounded-lg p-3">
            {(() => {
              const workspace = workspaces?.find(w => w?.id === selectedWorkspace);
              if (!workspace) return null;
              
              return (
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Icon name="Building" size={16} className="text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{workspace?.name}</p>
                      <p className="text-sm text-muted-foreground">{workspace?.location}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">
                      {workspace?.occupancy?.current || 0}/{workspace?.occupancy?.capacity || 0}
                    </p>
                    <p className="text-xs text-muted-foreground">Occupation</p>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Submit Button */}
        <Button
          variant="default"
          fullWidth
          disabled={!isFormValid}
          loading={isSubmitting}
          onClick={handleSubmit}
          iconName="ArrowRight"
          iconPosition="right"
        >
          {isDegradedMode ? 'Confirmer en mode dégradé' : 'Sélectionner cet espace'}
        </Button>
      </div>
      {/* Help Text */}
      <div className="mt-4 pt-4 border-t border-border">
        <div className="flex items-start space-x-2">
          <Icon name="Info" size={16} className="text-muted-foreground mt-0.5" />
          <div>
            <p className="text-xs text-muted-foreground">
              {isDegradedMode 
                ? 'En mode dégradé, toutes les sélections sont enregistrées pour validation ultérieure.' :'Utilisez cette option si le QR code n\'est pas accessible ou lisible.'
              }
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManualWorkspaceSelector;