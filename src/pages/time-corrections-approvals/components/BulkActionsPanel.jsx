import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';


const BulkActionsPanel = ({ 
  selectedRequests = [],
  onBulkApprove = () => {},
  onBulkReject = () => {},
  onClearSelection = () => {},
  className = ""
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [bulkComment, setBulkComment] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  if (selectedRequests?.length === 0) return null;

  const handleBulkAction = async (action) => {
    if (!bulkComment?.trim() && action === 'reject') {
      return;
    }

    setIsProcessing(true);
    try {
      if (action === 'approve') {
        await onBulkApprove(selectedRequests, bulkComment);
      } else if (action === 'reject') {
        await onBulkReject(selectedRequests, bulkComment);
      }
      setBulkComment('');
      setIsExpanded(false);
    } finally {
      setIsProcessing(false);
    }
  };

  const getActionSummary = () => {
    const types = selectedRequests?.reduce((acc, req) => {
      acc[req.type] = (acc?.[req?.type] || 0) + 1;
      return acc;
    }, {});

    const typeLabels = {
      'forgotten-clock-in': 'Pointage oublié (Entrée)',
      'forgotten-clock-out': 'Pointage oublié (Sortie)',
      'session-modification': 'Modification session',
      'time-adjustment': 'Ajustement horaire'
    };

    return Object.entries(types)?.map(([type, count]) => ({
      type,
      label: typeLabels?.[type] || type,
      count
    }));
  };

  const actionSummary = getActionSummary();

  return (
    <div className={`fixed bottom-6 left-1/2 transform -translate-x-1/2 z-200 ${className}`}>
      <div className="bg-card border border-border rounded-lg shadow-soft-xl p-4 min-w-96 animate-slide-in">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <span className="text-sm font-medium text-primary-foreground">
                {selectedRequests?.length}
              </span>
            </div>
            <div>
              <h3 className="font-semibold text-foreground">Actions groupées</h3>
              <p className="text-sm text-muted-foreground">
                {selectedRequests?.length} demande{selectedRequests?.length > 1 ? 's' : ''} sélectionnée{selectedRequests?.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(!isExpanded)}
              className="h-8 w-8"
            >
              <Icon name={isExpanded ? "ChevronUp" : "ChevronDown"} size={16} />
            </Button>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={onClearSelection}
              className="h-8 w-8"
            >
              <Icon name="X" size={16} />
            </Button>
          </div>
        </div>

        {/* Expanded Content */}
        {isExpanded && (
          <div className="space-y-4 animate-fade-in">
            {/* Summary */}
            <div className="bg-muted/30 rounded-lg p-3">
              <h4 className="font-medium text-foreground mb-2">Résumé des demandes</h4>
              <div className="space-y-1">
                {actionSummary?.map(({ type, label, count }) => (
                  <div key={type} className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{label}:</span>
                    <span className="font-medium text-foreground">{count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Comment */}
            <Input
              label="Commentaire (obligatoire pour rejet)"
              type="textarea"
              placeholder="Commentaire pour toutes les demandes sélectionnées..."
              value={bulkComment}
              onChange={(e) => setBulkComment(e?.target?.value)}
              rows={3}
            />

            {/* Validation Warnings */}
            <div className="bg-warning/10 border border-warning/20 rounded-lg p-3">
              <div className="flex items-center space-x-2 mb-2">
                <Icon name="AlertTriangle" size={16} className="text-warning" />
                <span className="text-sm font-medium text-warning">Attention</span>
              </div>
              <p className="text-sm text-warning">
                Cette action sera appliquée à toutes les demandes sélectionnées. 
                Vérifiez que toutes les demandes peuvent être traitées de la même manière.
              </p>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex gap-3 mt-4">
          <Button
            variant="success"
            iconName="Check"
            onClick={() => handleBulkAction('approve')}
            disabled={isProcessing}
            loading={isProcessing}
            className="flex-1"
          >
            Approuver tout
          </Button>
          
          <Button
            variant="destructive"
            iconName="X"
            onClick={() => handleBulkAction('reject')}
            disabled={isProcessing || !bulkComment?.trim()}
            className="flex-1"
          >
            Rejeter tout
          </Button>
        </div>
      </div>
    </div>
  );
};

export default BulkActionsPanel;