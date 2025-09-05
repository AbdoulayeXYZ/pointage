import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const EmployeeList = ({ 
  employees = [],
  onEmployeeAction = () => {},
  onViewDetails = () => {},
  className = ""
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');

  const statusOptions = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'active', label: 'En activité' },
    { value: 'paused', label: 'En pause' },
    { value: 'absent', label: 'Absent' },
    { value: 'overtime', label: 'Heures supplémentaires' }
  ];

  const departmentOptions = [
    { value: 'all', label: 'Tous les départements' },
    ...Array.from(new Set(employees.map(emp => emp.department)))?.map(dept => ({ value: dept, label: dept }))
  ];

  const getFilteredEmployees = () => {
    return employees?.filter(employee => {
      const matchesSearch = employee?.name?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                           employee?.email?.toLowerCase()?.includes(searchTerm?.toLowerCase());
      const matchesStatus = statusFilter === 'all' || employee?.status === statusFilter;
      const matchesDepartment = departmentFilter === 'all' || employee?.department === departmentFilter;
      
      return matchesSearch && matchesStatus && matchesDepartment;
    });
  };

  const getStatusConfig = (status) => {
    switch (status) {
      case 'active':
        return { 
          label: 'En activité', 
          color: 'text-success', 
          bgColor: 'bg-success/10',
          icon: 'Play'
        };
      case 'paused':
        return { 
          label: 'En pause', 
          color: 'text-warning', 
          bgColor: 'bg-warning/10',
          icon: 'Pause'
        };
      case 'absent':
        return { 
          label: 'Absent', 
          color: 'text-error', 
          bgColor: 'bg-error/10',
          icon: 'XCircle'
        };
      case 'overtime':
        return { 
          label: 'Heures sup.', 
          color: 'text-accent', 
          bgColor: 'bg-accent/10',
          icon: 'AlertTriangle'
        };
      default:
        return { 
          label: 'Inconnu', 
          color: 'text-muted-foreground', 
          bgColor: 'bg-muted',
          icon: 'Circle'
        };
    }
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h${mins?.toString()?.padStart(2, '0')}`;
  };

  const formatTime = (timeString) => {
    return new Date(timeString)?.toLocaleTimeString('fr-FR', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const filteredEmployees = getFilteredEmployees();

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-secondary/10 rounded-lg flex items-center justify-center">
              <Icon name="Users" size={20} className="text-secondary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">Équipe en temps réel</h3>
              <p className="text-sm text-muted-foreground">
                {filteredEmployees?.length} employé{filteredEmployees?.length > 1 ? 's' : ''}
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            type="search"
            placeholder="Rechercher un employé..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e?.target?.value)}
            className="w-full"
          />
          
          <Select
            placeholder="Filtrer par statut"
            options={statusOptions}
            value={statusFilter}
            onChange={setStatusFilter}
          />
          
          <Select
            placeholder="Filtrer par département"
            options={departmentOptions}
            value={departmentFilter}
            onChange={setDepartmentFilter}
          />
        </div>
      </div>
      <div className="divide-y divide-border max-h-96 overflow-y-auto">
        {filteredEmployees?.length === 0 ? (
          <div className="p-8 text-center">
            <Icon name="Search" size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground">Aucun employé trouvé</p>
          </div>
        ) : (
          filteredEmployees?.map((employee) => {
            const statusConfig = getStatusConfig(employee?.status);
            
            return (
              <div key={employee?.id} className="p-4 hover:bg-muted/30 transition-micro">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    {/* Avatar */}
                    <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary-foreground">
                        {employee?.name?.charAt(0)}
                      </span>
                    </div>
                    
                    {/* Employee Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2 mb-1">
                        <h4 className="font-medium text-foreground">{employee?.name}</h4>
                        <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs ${statusConfig?.bgColor}`}>
                          <Icon name={statusConfig?.icon} size={12} className={statusConfig?.color} />
                          <span className={statusConfig?.color}>{statusConfig?.label}</span>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                        <span>{employee?.department}</span>
                        {employee?.currentWorkspace && (
                          <>
                            <span>•</span>
                            <div className="flex items-center space-x-1">
                              <Icon name="MapPin" size={12} />
                              <span>{employee?.currentWorkspace}</span>
                            </div>
                          </>
                        )}
                        {employee?.sessionDuration > 0 && (
                          <>
                            <span>•</span>
                            <div className="flex items-center space-x-1">
                              <Icon name="Clock" size={12} />
                              <span>{formatDuration(employee?.sessionDuration)}</span>
                            </div>
                          </>
                        )}
                      </div>
                      
                      {employee?.checkInTime && (
                        <div className="flex items-center space-x-4 text-xs text-muted-foreground mt-1">
                          <span>Arrivée: {formatTime(employee?.checkInTime)}</span>
                          {employee?.pauseDuration > 0 && (
                            <span>Pause: {formatDuration(employee?.pauseDuration)}</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Actions */}
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      iconName="Eye"
                      onClick={() => onViewDetails(employee)}
                    >
                      Voir
                    </Button>
                    
                    {employee?.needsApproval && (
                      <Button
                        variant="outline"
                        size="sm"
                        iconName="CheckCircle"
                        onClick={() => onEmployeeAction('approve', employee)}
                        className="text-success border-success hover:bg-success/10"
                      >
                        Approuver
                      </Button>
                    )}
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      iconName="Edit"
                      onClick={() => onEmployeeAction('edit', employee)}
                    >
                      Corriger
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default EmployeeList;