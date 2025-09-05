import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const HistoricalCorrectionsTab = ({ 
  historicalCorrections = [],
  onRevertCorrection = () => {},
  className = ""
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date-desc');

  const statusOptions = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'approved', label: 'Approuvées' },
    { value: 'rejected', label: 'Rejetées' },
    { value: 'reverted', label: 'Annulées' }
  ];

  const sortOptions = [
    { value: 'date-desc', label: 'Plus récent' },
    { value: 'date-asc', label: 'Plus ancien' },
    { value: 'employee', label: 'Par employé' },
    { value: 'type', label: 'Par type' }
  ];

  const getStatusConfig = (status) => {
    switch (status) {
      case 'approved':
        return { color: 'text-success', bgColor: 'bg-success/10', icon: 'CheckCircle', label: 'Approuvée' };
      case 'rejected':
        return { color: 'text-error', bgColor: 'bg-error/10', icon: 'XCircle', label: 'Rejetée' };
      case 'reverted':
        return { color: 'text-warning', bgColor: 'bg-warning/10', icon: 'RotateCcw', label: 'Annulée' };
      default:
        return { color: 'text-muted-foreground', bgColor: 'bg-muted', icon: 'Circle', label: 'Inconnu' };
    }
  };

  const getTypeConfig = (type) => {
    switch (type) {
      case 'forgotten-clock-in':
        return { icon: 'LogIn', label: 'Pointage oublié (Entrée)' };
      case 'forgotten-clock-out':
        return { icon: 'LogOut', label: 'Pointage oublié (Sortie)' };
      case 'session-modification':
        return { icon: 'Edit', label: 'Modification session' };
      case 'time-adjustment':
        return { icon: 'Clock', label: 'Ajustement horaire' };
      default:
        return { icon: 'FileText', label: 'Autre' };
    }
  };

  const filteredAndSortedCorrections = historicalCorrections?.filter(correction => {
      const matchesSearch = correction?.employeeName?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                           correction?.department?.toLowerCase()?.includes(searchTerm?.toLowerCase());
      const matchesStatus = statusFilter === 'all' || correction?.status === statusFilter;
      return matchesSearch && matchesStatus;
    })?.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return new Date(b.processedAt) - new Date(a.processedAt);
        case 'date-asc':
          return new Date(a.processedAt) - new Date(b.processedAt);
        case 'employee':
          return a?.employeeName?.localeCompare(b?.employeeName);
        case 'type':
          return a?.type?.localeCompare(b?.type);
        default:
          return 0;
      }
    });

  const formatDateTime = (dateString) => {
    return new Date(dateString)?.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Filters */}
      <div className="bg-card border border-border rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            type="search"
            placeholder="Rechercher par employé ou département..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e?.target?.value)}
          />
          
          <Select
            label="Statut"
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          
          <Select
            label="Trier par"
            options={sortOptions}
            value={sortBy}
            onChange={setSortBy}
          />
        </div>
      </div>
      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filteredAndSortedCorrections?.length} correction{filteredAndSortedCorrections?.length > 1 ? 's' : ''} trouvée{filteredAndSortedCorrections?.length > 1 ? 's' : ''}
        </p>
        
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" iconName="Download">
            Exporter
          </Button>
        </div>
      </div>
      {/* Corrections List */}
      <div className="space-y-4">
        {filteredAndSortedCorrections?.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-8 text-center">
            <Icon name="History" size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="text-lg font-medium text-foreground mb-2">Aucune correction trouvée</h3>
            <p className="text-muted-foreground">
              Aucune correction ne correspond à vos critères de recherche
            </p>
          </div>
        ) : (
          filteredAndSortedCorrections?.map((correction) => {
            const statusConfig = getStatusConfig(correction?.status);
            const typeConfig = getTypeConfig(correction?.type);

            return (
              <div key={correction?.id} className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-4">
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary-foreground">
                        {correction?.employeeName?.charAt(0) || 'U'}
                      </span>
                    </div>
                    <div>
                      <h4 className="font-medium text-foreground">{correction?.employeeName}</h4>
                      <p className="text-sm text-muted-foreground">{correction?.department}</p>
                    </div>
                  </div>
                  
                  <div className={`px-3 py-1 rounded-full text-sm font-medium ${statusConfig?.bgColor} ${statusConfig?.color}`}>
                    <Icon name={statusConfig?.icon} size={14} className="inline mr-1" />
                    {statusConfig?.label}
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Type</p>
                    <div className="flex items-center space-x-2">
                      <Icon name={typeConfig?.icon} size={16} className="text-primary" />
                      <span className="text-sm font-medium">{typeConfig?.label}</span>
                    </div>
                  </div>
                  
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Date concernée</p>
                    <p className="text-sm font-medium">
                      {new Date(correction.date)?.toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Traité le</p>
                    <p className="text-sm font-medium">{formatDateTime(correction?.processedAt)}</p>
                  </div>
                  
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Traité par</p>
                    <p className="text-sm font-medium">{correction?.processedBy}</p>
                  </div>
                </div>
                {/* Time Changes */}
                {correction?.originalTime && correction?.requestedTime && (
                  <div className="bg-muted/30 rounded-lg p-3 mb-4">
                    <p className="text-sm text-muted-foreground mb-2">Modification horaire</p>
                    <div className="flex items-center space-x-4 text-sm">
                      <span className="text-error font-medium">
                        {new Date(correction.originalTime)?.toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                      <Icon name="ArrowRight" size={16} className="text-muted-foreground" />
                      <span className="text-success font-medium">
                        {new Date(correction.requestedTime)?.toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>
                )}
                {/* Comments */}
                {correction?.comment && (
                  <div className="bg-muted/50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-muted-foreground mb-1">Commentaire</p>
                    <p className="text-sm text-foreground">{correction?.comment}</p>
                  </div>
                )}
                {/* Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Icon name="User" size={14} />
                    <span>ID: {correction?.id}</span>
                  </div>
                  
                  {correction?.status === 'approved' && correction?.canRevert && (
                    <Button
                      variant="outline"
                      size="sm"
                      iconName="RotateCcw"
                      onClick={() => onRevertCorrection(correction?.id)}
                      className="text-warning hover:text-warning"
                    >
                      Annuler
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default HistoricalCorrectionsTab;