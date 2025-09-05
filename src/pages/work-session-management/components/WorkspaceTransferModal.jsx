import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';

const WorkspaceTransferModal = ({ 
  isOpen = false,
  onClose = () => {},
  onTransfer = () => {},
  currentWorkspace = null,
  availableWorkspaces = [],
  isLoading = false,
  className = ""
}) => {
  const [selectedWorkspace, setSelectedWorkspace] = useState('');
  const [transferReason, setTransferReason] = useState('');

  const workspaceOptions = availableWorkspaces?.filter(workspace => workspace?.id !== currentWorkspace?.id)?.map(workspace => ({
      value: workspace?.id,
      label: workspace?.name,
      description: `${workspace?.department} - ${workspace?.occupancy?.current || 0}/${workspace?.occupancy?.capacity || 0} occupé`
    }));

  const reasonOptions = [
    { value: 'task_change', label: 'Changement de tâche' },
    { value: 'equipment_needed', label: 'Équipement nécessaire' },
    { value: 'team_collaboration', label: 'Collaboration équipe' },
    { value: 'workspace_issue', label: 'Problème espace actuel' },
    { value: 'other', label: 'Autre raison' }
  ];

  const handleTransfer = async () => {
    if (!selectedWorkspace) return;
    
    const transferData = {
      fromWorkspaceId: currentWorkspace?.id,
      toWorkspaceId: selectedWorkspace,
      reason: transferReason,
      timestamp: new Date()?.toISOString()
    };

    await onTransfer(transferData);
    
    // Reset form
    setSelectedWorkspace('');
    setTransferReason('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
      <div className={`bg-card border border-border rounded-lg shadow-soft-xl w-full max-w-md ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Icon name="ArrowRightLeft" size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">Changer d'espace</h3>
              <p className="text-sm text-muted-foreground">Transférer vers un nouvel espace</p>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
          >
            <Icon name="X" size={16} />
          </Button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Current Workspace */}
          <div className="bg-muted rounded-lg p-4">
            <div className="flex items-center space-x-3">
              <Icon name="MapPin" size={16} className="text-muted-foreground" />
              <div>
                <p className="text-sm font-medium text-foreground">Espace actuel</p>
                <p className="text-sm text-muted-foreground">
                  {currentWorkspace?.name || 'Non défini'}
                </p>
              </div>
            </div>
          </div>

          {/* New Workspace Selection */}
          <div>
            <Select
              label="Nouvel espace de travail"
              placeholder="Sélectionner un espace"
              options={workspaceOptions}
              value={selectedWorkspace}
              onChange={setSelectedWorkspace}
              searchable
              required
            />
          </div>

          {/* Transfer Reason */}
          <div>
            <Select
              label="Raison du transfert"
              placeholder="Sélectionner une raison"
              options={reasonOptions}
              value={transferReason}
              onChange={setTransferReason}
            />
          </div>

          {/* Selected Workspace Info */}
          {selectedWorkspace && (
            <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
              {(() => {
                const workspace = availableWorkspaces?.find(w => w?.id === selectedWorkspace);
                if (!workspace) return null;
                
                return (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">
                        {workspace?.name}
                      </span>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        workspace?.status === 'active' ?'bg-success text-success-foreground' :'bg-warning text-warning-foreground'
                      }`}>
                        {workspace?.status === 'active' ? 'Disponible' : 'Limité'}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Département:</span>
                        <span className="ml-2 text-foreground">{workspace?.department}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Occupation:</span>
                        <span className="ml-2 text-foreground">
                          {workspace?.occupancy?.current || 0}/{workspace?.occupancy?.capacity || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-border">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Annuler
          </Button>
          
          <Button
            variant="default"
            onClick={handleTransfer}
            loading={isLoading}
            disabled={!selectedWorkspace}
            iconName="ArrowRightLeft"
            iconPosition="left"
          >
            Transférer
          </Button>
        </div>

        {/* Warning */}
        <div className="px-6 pb-6">
          <div className="bg-warning/10 border border-warning/20 rounded-lg p-3">
            <div className="flex items-start space-x-2">
              <Icon name="AlertTriangle" size={16} className="text-warning mt-0.5" />
              <div className="text-sm">
                <p className="text-warning font-medium">Important</p>
                <p className="text-muted-foreground">
                  Le transfert maintiendra votre session active mais changera votre localisation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceTransferModal;