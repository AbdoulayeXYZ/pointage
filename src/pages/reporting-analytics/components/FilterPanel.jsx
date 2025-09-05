import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const FilterPanel = ({ 
  onFiltersChange = () => {},
  savedFilters = [],
  onSaveFilter = () => {},
  onLoadFilter = () => {},
  className = ""
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [filters, setFilters] = useState({
    dateRange: 'last30days',
    startDate: '',
    endDate: '',
    department: '',
    employee: '',
    workspace: '',
    reportType: 'all'
  });

  const dateRangeOptions = [
    { value: 'today', label: 'Aujourd\'hui' },
    { value: 'yesterday', label: 'Hier' },
    { value: 'last7days', label: '7 derniers jours' },
    { value: 'last30days', label: '30 derniers jours' },
    { value: 'thisMonth', label: 'Ce mois' },
    { value: 'lastMonth', label: 'Mois dernier' },
    { value: 'thisYear', label: 'Cette année' },
    { value: 'custom', label: 'Période personnalisée' }
  ];

  const departmentOptions = [
    { value: '', label: 'Tous les départements' },
    { value: 'production', label: 'Production' },
    { value: 'logistique', label: 'Logistique' },
    { value: 'qualite', label: 'Qualité' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'administration', label: 'Administration' }
  ];

  const employeeOptions = [
    { value: '', label: 'Tous les employés' },
    { value: 'marie.dubois', label: 'Marie Dubois' },
    { value: 'jean.martin', label: 'Jean Martin' },
    { value: 'sophie.bernard', label: 'Sophie Bernard' },
    { value: 'pierre.durand', label: 'Pierre Durand' },
    { value: 'claire.moreau', label: 'Claire Moreau' }
  ];

  const workspaceOptions = [
    { value: '', label: 'Tous les espaces' },
    { value: 'atelier-a', label: 'Atelier A' },
    { value: 'atelier-b', label: 'Atelier B' },
    { value: 'entrepot', label: 'Entrepôt' },
    { value: 'bureau', label: 'Bureau' },
    { value: 'laboratoire', label: 'Laboratoire' }
  ];

  const reportTypeOptions = [
    { value: 'all', label: 'Tous les rapports' },
    { value: 'attendance', label: 'Présence' },
    { value: 'productivity', label: 'Productivité' },
    { value: 'overtime', label: 'Heures supplémentaires' },
    { value: 'absences', label: 'Absences' },
    { value: 'compliance', label: 'Conformité' }
  ];

  const handleFilterChange = (key, value) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    onFiltersChange(newFilters);
  };

  const handleReset = () => {
    const resetFilters = {
      dateRange: 'last30days',
      startDate: '',
      endDate: '',
      department: '',
      employee: '',
      workspace: '',
      reportType: 'all'
    };
    setFilters(resetFilters);
    onFiltersChange(resetFilters);
  };

  const handleSaveCurrentFilter = () => {
    const filterName = prompt('Nom du filtre:');
    if (filterName) {
      onSaveFilter(filterName, filters);
    }
  };

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center space-x-2">
          <Icon name="Filter" size={20} className="text-primary" />
          <h3 className="font-semibold text-foreground">Filtres</h3>
        </div>
        <div className="flex items-center space-x-2">
          {savedFilters?.length > 0 && (
            <Select
              placeholder="Filtres sauvegardés"
              options={savedFilters?.map(filter => ({ value: filter?.id, label: filter?.name }))}
              value=""
              onChange={(value) => onLoadFilter(value)}
              className="w-48"
            />
          )}
          <Button
            variant="ghost"
            size="sm"
            iconName={isExpanded ? "ChevronUp" : "ChevronDown"}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? 'Réduire' : 'Étendre'}
          </Button>
        </div>
      </div>
      <div className="p-4">
        {/* Quick Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
          <Select
            label="Période"
            options={dateRangeOptions}
            value={filters?.dateRange}
            onChange={(value) => handleFilterChange('dateRange', value)}
          />
          
          <Select
            label="Département"
            options={departmentOptions}
            value={filters?.department}
            onChange={(value) => handleFilterChange('department', value)}
          />
          
          <Select
            label="Type de rapport"
            options={reportTypeOptions}
            value={filters?.reportType}
            onChange={(value) => handleFilterChange('reportType', value)}
          />
          
          <div className="flex items-end">
            <Button
              variant="outline"
              iconName="RotateCcw"
              onClick={handleReset}
              className="w-full"
            >
              Réinitialiser
            </Button>
          </div>
          
          <div className="flex items-end">
            <Button
              variant="default"
              iconName="Search"
              className="w-full"
            >
              Appliquer
            </Button>
          </div>
        </div>

        {/* Extended Filters */}
        {isExpanded && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-border">
            {filters?.dateRange === 'custom' && (
              <>
                <Input
                  label="Date de début"
                  type="date"
                  value={filters?.startDate}
                  onChange={(e) => handleFilterChange('startDate', e?.target?.value)}
                />
                <Input
                  label="Date de fin"
                  type="date"
                  value={filters?.endDate}
                  onChange={(e) => handleFilterChange('endDate', e?.target?.value)}
                />
              </>
            )}
            
            <Select
              label="Employé"
              options={employeeOptions}
              value={filters?.employee}
              onChange={(value) => handleFilterChange('employee', value)}
              searchable
            />
            
            <Select
              label="Espace de travail"
              options={workspaceOptions}
              value={filters?.workspace}
              onChange={(value) => handleFilterChange('workspace', value)}
            />
            
            <div className="flex items-end space-x-2">
              <Button
                variant="outline"
                iconName="Save"
                onClick={handleSaveCurrentFilter}
                className="flex-1"
              >
                Sauvegarder
              </Button>
              <Button
                variant="outline"
                iconName="Download"
                className="flex-1"
              >
                Exporter
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FilterPanel;