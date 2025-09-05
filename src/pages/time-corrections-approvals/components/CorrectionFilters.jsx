import React from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const CorrectionFilters = ({ 
  filters = {},
  onFiltersChange = () => {},
  onClearFilters = () => {},
  pendingCount = 0,
  className = ""
}) => {
  const updateFilter = (key, value) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const statusOptions = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'pending', label: 'En attente' },
    { value: 'approved', label: 'Approuvées' },
    { value: 'rejected', label: 'Rejetées' },
    { value: 'info-requested', label: 'Info demandée' }
  ];

  const typeOptions = [
    { value: 'all', label: 'Tous les types' },
    { value: 'forgotten-clock-in', label: 'Pointage oublié (Entrée)' },
    { value: 'forgotten-clock-out', label: 'Pointage oublié (Sortie)' },
    { value: 'session-modification', label: 'Modification session' },
    { value: 'time-adjustment', label: 'Ajustement horaire' }
  ];

  const urgencyOptions = [
    { value: 'all', label: 'Toutes les urgences' },
    { value: 'high', label: 'Urgent' },
    { value: 'medium', label: 'Modéré' },
    { value: 'low', label: 'Faible' }
  ];

  const departmentOptions = [
    { value: 'all', label: 'Tous les départements' },
    { value: 'production', label: 'Production' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'qualite', label: 'Qualité' },
    { value: 'logistique', label: 'Logistique' },
    { value: 'administration', label: 'Administration' }
  ];

  const hasActiveFilters = Object.values(filters)?.some(value => 
    value && value !== 'all' && value !== ''
  );

  return (
    <div className={`bg-card border border-border rounded-lg p-4 ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <Icon name="Filter" size={20} className="text-primary" />
          <h3 className="font-semibold text-foreground">Filtres</h3>
          {pendingCount > 0 && (
            <span className="bg-error text-error-foreground text-xs px-2 py-1 rounded-full pulse-gentle">
              {pendingCount} en attente
            </span>
          )}
        </div>
        
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            iconName="X"
            onClick={onClearFilters}
            className="text-muted-foreground hover:text-foreground"
          >
            Effacer
          </Button>
        )}
      </div>
      {/* Search */}
      <div className="mb-4">
        <Input
          type="search"
          placeholder="Rechercher par nom d'employé..."
          value={filters?.search || ''}
          onChange={(e) => updateFilter('search', e?.target?.value)}
          className="w-full"
        />
      </div>
      {/* Filter Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <Select
          label="Statut"
          options={statusOptions}
          value={filters?.status || 'pending'}
          onChange={(value) => updateFilter('status', value)}
        />

        <Select
          label="Type de correction"
          options={typeOptions}
          value={filters?.type || 'all'}
          onChange={(value) => updateFilter('type', value)}
        />

        <Select
          label="Urgence"
          options={urgencyOptions}
          value={filters?.urgency || 'all'}
          onChange={(value) => updateFilter('urgency', value)}
        />

        <Select
          label="Département"
          options={departmentOptions}
          value={filters?.department || 'all'}
          onChange={(value) => updateFilter('department', value)}
        />
      </div>
      {/* Date Range */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <Input
          label="Date de début"
          type="date"
          value={filters?.startDate || ''}
          onChange={(e) => updateFilter('startDate', e?.target?.value)}
        />

        <Input
          label="Date de fin"
          type="date"
          value={filters?.endDate || ''}
          onChange={(e) => updateFilter('endDate', e?.target?.value)}
        />
      </div>
      {/* Quick Filters */}
      <div className="flex flex-wrap gap-2">
        <Button
          variant={filters?.status === 'pending' ? 'default' : 'outline'}
          size="sm"
          iconName="Clock"
          onClick={() => updateFilter('status', 'pending')}
        >
          En attente ({pendingCount})
        </Button>

        <Button
          variant={filters?.urgency === 'high' ? 'warning' : 'outline'}
          size="sm"
          iconName="AlertTriangle"
          onClick={() => updateFilter('urgency', 'high')}
        >
          Urgent
        </Button>

        <Button
          variant={filters?.hasDocuments === true ? 'default' : 'outline'}
          size="sm"
          iconName="Paperclip"
          onClick={() => updateFilter('hasDocuments', !filters?.hasDocuments)}
        >
          Avec pièces jointes
        </Button>

        <Button
          variant={filters?.requiresValidation === true ? 'default' : 'outline'}
          size="sm"
          iconName="Shield"
          onClick={() => updateFilter('requiresValidation', !filters?.requiresValidation)}
        >
          Validation requise
        </Button>
      </div>
    </div>
  );
};

export default CorrectionFilters;