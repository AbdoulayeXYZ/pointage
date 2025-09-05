import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Select from '../../../components/ui/Select';

const FilterPanel = ({ 
  filters = {},
  onFiltersChange = () => {},
  workspaces = [],
  departments = [],
  className = ""
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const sessionTypes = [
    { value: 'all', label: 'Tous les types' },
    { value: 'normal', label: 'Sessions normales' },
    { value: 'overtime', label: 'Heures supplémentaires' },
    { value: 'corrected', label: 'Sessions corrigées' },
    { value: 'disputed', label: 'Sessions en litige' }
  ];

  const workspaceOptions = [
    { value: 'all', label: 'Tous les espaces' },
    ...workspaces?.map(ws => ({ value: ws?.id, label: ws?.name }))
  ];

  const departmentOptions = [
    { value: 'all', label: 'Tous les départements' },
    ...departments?.map(dept => ({ value: dept?.id, label: dept?.name }))
  ];

  const handleFilterChange = (key, value) => {
    onFiltersChange({
      ...filters,
      [key]: value
    });
  };

  const clearFilters = () => {
    onFiltersChange({
      workspace: 'all',
      department: 'all',
      sessionType: 'all'
    });
  };

  const getActiveFiltersCount = () => {
    return Object.values(filters)?.filter(value => value && value !== 'all')?.length;
  };

  return (
    <div className={`bg-card border border-border rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center space-x-2">
          <Icon name="Filter" size={20} className="text-muted-foreground" />
          <h3 className="font-medium text-foreground">Filtres</h3>
          {getActiveFiltersCount() > 0 && (
            <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
              {getActiveFiltersCount()}
            </span>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          {getActiveFiltersCount() > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-xs"
            >
              Effacer
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsExpanded(!isExpanded)}
            className="h-8 w-8 lg:hidden"
          >
            <Icon name={isExpanded ? "ChevronUp" : "ChevronDown"} size={16} />
          </Button>
        </div>
      </div>
      {/* Filters */}
      <div className={`border-t border-border p-4 space-y-4 ${isExpanded ? 'block' : 'hidden lg:block'}`}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Workspace Filter */}
          <Select
            label="Espace de travail"
            options={workspaceOptions}
            value={filters?.workspace || 'all'}
            onChange={(value) => handleFilterChange('workspace', value)}
            className="w-full"
          />

          {/* Department Filter */}
          <Select
            label="Département"
            options={departmentOptions}
            value={filters?.department || 'all'}
            onChange={(value) => handleFilterChange('department', value)}
            className="w-full"
          />

          {/* Session Type Filter */}
          <Select
            label="Type de session"
            options={sessionTypes}
            value={filters?.sessionType || 'all'}
            onChange={(value) => handleFilterChange('sessionType', value)}
            className="w-full"
          />
        </div>

        {/* Quick Filter Buttons */}
        <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
          <Button
            variant={filters?.sessionType === 'overtime' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleFilterChange('sessionType', 
              filters?.sessionType === 'overtime' ? 'all' : 'overtime')}
            iconName="Clock"
            iconPosition="left"
          >
            Heures sup.
          </Button>
          
          <Button
            variant={filters?.sessionType === 'corrected' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleFilterChange('sessionType', 
              filters?.sessionType === 'corrected' ? 'all' : 'corrected')}
            iconName="Edit"
            iconPosition="left"
          >
            Corrigées
          </Button>
          
          <Button
            variant={filters?.sessionType === 'disputed' ? 'default' : 'outline'}
            size="sm"
            onClick={() => handleFilterChange('sessionType', 
              filters?.sessionType === 'disputed' ? 'all' : 'disputed')}
            iconName="AlertTriangle"
            iconPosition="left"
          >
            En litige
          </Button>
        </div>
      </div>
    </div>
  );
};

export default FilterPanel;