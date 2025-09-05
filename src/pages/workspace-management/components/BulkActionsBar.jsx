import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const BulkActionsBar = ({ 
  selectedCount, 
  onClearSelection,
  onBulkActivate,
  onBulkDeactivate,
  onBulkGenerateQR,
  onBulkDelete,
  isLoading = false
}) => {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const handleBulkDelete = () => {
    if (showConfirmDelete) {
      onBulkDelete();
      setShowConfirmDelete(false);
    } else {
      setShowConfirmDelete(true);
      // Auto-hide confirmation after 5 seconds
      setTimeout(() => setShowConfirmDelete(false), 5000);
    }
  };

  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-200 animate-slide-in">
      <div className="bg-card border border-border rounded-lg shadow-soft-xl p-4 min-w-96">
        <div className="flex items-center justify-between">
          {/* Selection Info */}
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
              <Icon name="CheckSquare" size={20} color="white" />
            </div>
            <div>
              <p className="font-medium text-foreground">
                {selectedCount} espace{selectedCount > 1 ? 's' : ''} sélectionné{selectedCount > 1 ? 's' : ''}
              </p>
              <p className="text-sm text-muted-foreground">
                Choisissez une action à appliquer
              </p>
            </div>
          </div>

          {/* Clear Selection */}
          <Button
            variant="ghost"
            size="icon"
            onClick={onClearSelection}
            disabled={isLoading}
            className="h-8 w-8"
          >
            <Icon name="X" size={16} />
          </Button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={onBulkActivate}
            disabled={isLoading}
            iconName="Play"
            iconPosition="left"
          >
            Activer
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onBulkDeactivate}
            disabled={isLoading}
            iconName="Pause"
            iconPosition="left"
          >
            Désactiver
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onBulkGenerateQR}
            disabled={isLoading}
            iconName="QrCode"
            iconPosition="left"
          >
            Générer QR
          </Button>

          <div className="w-px h-6 bg-border mx-2" />

          <Button
            variant={showConfirmDelete ? "destructive" : "outline"}
            size="sm"
            onClick={handleBulkDelete}
            disabled={isLoading}
            iconName={showConfirmDelete ? "AlertTriangle" : "Trash2"}
            iconPosition="left"
            className={showConfirmDelete ? "animate-pulse" : ""}
          >
            {showConfirmDelete ? "Confirmer ?" : "Supprimer"}
          </Button>
        </div>

        {/* Confirmation Message */}
        {showConfirmDelete && (
          <div className="mt-3 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
            <div className="flex items-center space-x-2">
              <Icon name="AlertTriangle" size={16} className="text-destructive" />
              <p className="text-sm text-destructive">
                Cette action est irréversible. Cliquez à nouveau pour confirmer.
              </p>
            </div>
          </div>
        )}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="mt-3 flex items-center justify-center space-x-2 text-sm text-muted-foreground">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span>Traitement en cours...</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default BulkActionsBar;