import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const WorkspaceMap = ({ 
  workspaces = [],
  employees = [],
  onEmployeeClick = () => {},
  onWorkspaceClick = () => {},
  className = ""
}) => {
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [realTimeData, setRealTimeData] = useState({});

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setRealTimeData(prev => ({
        ...prev,
        lastUpdate: new Date()?.toLocaleTimeString('fr-FR')
      }));
    }, 30000); // Update every 30 seconds

    return () => clearInterval(interval);
  }, []);

  const getWorkspaceEmployees = (workspaceId) => {
    return employees?.filter(emp => emp?.currentWorkspace === workspaceId && emp?.status === 'active');
  };

  const getWorkspaceStatus = (workspace) => {
    const currentEmployees = getWorkspaceEmployees(workspace?.id);
    const occupancyRate = workspace?.capacity > 0 ? (currentEmployees?.length / workspace?.capacity) * 100 : 0;
    
    if (!workspace?.isActive) return { status: 'inactive', color: 'text-muted-foreground', bgColor: 'bg-muted' };
    if (occupancyRate >= 100) return { status: 'full', color: 'text-error', bgColor: 'bg-error/10' };
    if (occupancyRate >= 80) return { status: 'high', color: 'text-warning', bgColor: 'bg-warning/10' };
    if (occupancyRate >= 50) return { status: 'medium', color: 'text-accent', bgColor: 'bg-accent/10' };
    return { status: 'low', color: 'text-success', bgColor: 'bg-success/10' };
  };

  const getEmployeeStatusIcon = (employee) => {
    switch (employee?.sessionStatus) {
      case 'working':
        return { icon: 'Play', color: 'text-success' };
      case 'paused':
        return { icon: 'Pause', color: 'text-warning' };
      case 'overtime':
        return { icon: 'AlertTriangle', color: 'text-error' };
      default:
        return { icon: 'Clock', color: 'text-muted-foreground' };
    }
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h${mins?.toString()?.padStart(2, '0')}`;
  };

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Icon name="Map" size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">Occupation des espaces</h3>
              <p className="text-sm text-muted-foreground">
                Mise à jour: {realTimeData?.lastUpdate || new Date()?.toLocaleTimeString('fr-FR')}
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" iconName="RefreshCw">
            Actualiser
          </Button>
        </div>
      </div>
      <div className="p-6">
        {/* Workspace Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {workspaces?.map((workspace) => {
            const currentEmployees = getWorkspaceEmployees(workspace?.id);
            const status = getWorkspaceStatus(workspace);
            
            return (
              <div
                key={workspace?.id}
                onClick={() => {
                  setSelectedWorkspace(workspace?.id === selectedWorkspace ? null : workspace?.id);
                  onWorkspaceClick(workspace);
                }}
                className={`p-4 rounded-lg border-2 cursor-pointer transition-all duration-200 hover:shadow-soft-md ${
                  selectedWorkspace === workspace?.id 
                    ? 'border-primary bg-primary/5' :'border-border hover:border-primary/50'
                } ${status?.bgColor}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Icon name="Building" size={18} className={status?.color} />
                    <span className="font-medium text-foreground">{workspace?.name}</span>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${
                    workspace?.isActive ? 'bg-success pulse-gentle' : 'bg-muted-foreground'
                  }`} />
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Occupation</span>
                    <span className={`font-medium ${status?.color}`}>
                      {currentEmployees?.length}/{workspace?.capacity}
                    </span>
                  </div>
                  
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className={`h-2 rounded-full transition-all duration-300 ${
                        status?.status === 'full' ? 'bg-error' :
                        status?.status === 'high' ? 'bg-warning' :
                        status?.status === 'medium' ? 'bg-accent' : 'bg-success'
                      }`}
                      style={{ 
                        width: `${Math.min((currentEmployees?.length / workspace?.capacity) * 100, 100)}%` 
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Selected Workspace Details */}
        {selectedWorkspace && (
          <div className="bg-muted/30 rounded-lg p-4 animate-fade-in">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-foreground">
                Employés dans {workspaces?.find(w => w?.id === selectedWorkspace)?.name}
              </h4>
              <Button 
                variant="ghost" 
                size="sm" 
                iconName="X"
                onClick={() => setSelectedWorkspace(null)}
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {getWorkspaceEmployees(selectedWorkspace)?.map((employee) => {
                const statusConfig = getEmployeeStatusIcon(employee);
                
                return (
                  <div
                    key={employee?.id}
                    onClick={() => onEmployeeClick(employee)}
                    className="flex items-center space-x-3 p-3 bg-card rounded-lg border border-border cursor-pointer transition-micro hover:shadow-soft"
                  >
                    <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-sm font-medium text-primary-foreground">
                        {employee?.name?.charAt(0)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center space-x-2">
                        <p className="text-sm font-medium text-foreground truncate">
                          {employee?.name}
                        </p>
                        <Icon 
                          name={statusConfig?.icon} 
                          size={14} 
                          className={statusConfig?.color} 
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {formatDuration(employee?.sessionDuration)} • {employee?.department}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {getWorkspaceEmployees(selectedWorkspace)?.length === 0 && (
              <div className="text-center py-8">
                <Icon name="Users" size={32} className="mx-auto mb-2 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">Aucun employé dans cet espace</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkspaceMap;