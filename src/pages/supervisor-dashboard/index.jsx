import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/ui/Header';
import Sidebar from '../../components/ui/Sidebar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

import QuickActionFAB from '../../components/ui/QuickActionFAB';
import KPICard from './components/KPICard';
import WorkspaceMap from './components/WorkspaceMap';
import EmployeeList from './components/EmployeeList';
import AlertsPanel from './components/AlertsPanel';
import ObjectiveManager from './components/ObjectiveManager';
import QuickActions from './components/QuickActions';

import Button from '../../components/ui/Button';

// Import des hooks dynamiques
import { useUser } from '../../hooks/useUser';
import { useEmployees } from '../../hooks/useEmployees';
import { useWorkspaces } from '../../hooks/useWorkspaces';
import { useKPIData } from '../../hooks/useKPIData';
import { useAlerts } from '../../hooks/useAlerts';
import { useDepartments } from '../../hooks/useDepartments';
import { useObjectives } from '../../hooks/useObjectives';
import { useNotifications } from '../../hooks/useNotifications';

const SupervisorDashboard = () => {
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [selectedTimeRange, setSelectedTimeRange] = useState('today');

  // Hooks pour récupérer les données dynamiques
  const { user: currentUser, loading: userLoading } = useUser();
  const { employees: employeesData, loading: employeesLoading, refetch: refetchEmployees } = useEmployees();
  const { workspaces: workspacesData, loading: workspacesLoading } = useWorkspaces();
  const { kpiData, loading: kpiLoading } = useKPIData();
  const { alerts: alertsData, loading: alertsLoading, dismissAlert, handleAlertAction: handleAlertFromHook } = useAlerts();
  const { departments: departmentsData, loading: departmentsLoading } = useDepartments();
  const { objectives: objectivesData, initiatives: initiativesData, loading: objectivesLoading, saveObjective } = useObjectives();
  const { notifications: notificationsData, loading: notificationsLoading, markAsRead } = useNotifications();
  
  // Calculer l'état de chargement global
  const isLoading = userLoading || employeesLoading || workspacesLoading || kpiLoading;
  
  // Si l'utilisateur n'est pas chargé ou n'existe pas, afficher le chargement
  if (isLoading || !currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" text="Chargement du tableau de bord..." />
      </div>
    );
  }


  // Event handlers
  const handleNotificationAction = (action, notification) => {
    console.log(`Action ${action} for notification:`, notification);
  };

  const handleNotificationClick = (notification) => {
    console.log('Notification clicked:', notification);
  };

  const handleKPIClick = (kpi) => {
    console.log('KPI clicked:', kpi);
  };

  const handleEmployeeAction = (action, employee) => {
    console.log(`Employee action ${action}:`, employee);
    if (action === 'approve') {
      // Navigate to approvals page
      navigate('/time-corrections-approvals');
    } else if (action === 'edit') {
      // Handle edit action
      console.log('Edit employee:', employee);
    }
  };

  const handleViewEmployeeDetails = (employee) => {
    console.log('View employee details:', employee);
  };

  const handleWorkspaceClick = (workspace) => {
    console.log('Workspace clicked:', workspace);
  };

  const handleEmployeeClick = (employee) => {
    console.log('Employee clicked:', employee);
  };

  const handleAlertAction = (alert) => {
    console.log('Alert action:', alert);
    if (alert?.type === 'approval_needed') {
      navigate('/time-corrections-approvals');
    }
  };

  const handleDismissAlert = (alertId) => {
    console.log('Dismiss alert:', alertId);
  };

  const handleSaveObjective = (objectiveData) => {
    console.log('Save objective:', objectiveData);
  };

  const handleViewInitiatives = (departmentId, initiativeId = null) => {
    console.log('View initiatives:', { departmentId, initiativeId });
  };

  const handleQuickAction = (action) => {
    console.log('Quick action:', action);
    if (action === 'export') {
      // Handle export action
      console.log('Exporting data...');
    }
  };

  const handleFABAction = (action, data) => {
    console.log('FAB action:', action, data);
    if (action === 'navigate') {
      navigate(data);
    } else if (action === 'quick-report') {
      navigate('/reporting-analytics');
    } else if (action === 'system-status') {
      console.log('Show system status');
    }
  };

  const pendingApprovals = employeesData?.filter(emp => emp?.needsApproval)?.length + 
                          alertsData?.filter(alert => alert?.actionRequired)?.length;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <Header 
        user={currentUser}
        notifications={notificationsData}
        onNotificationClick={handleNotificationClick}
      />
      {/* Sidebar */}
      <Sidebar
        user={currentUser}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
      {/* Main Content */}
      <main className={`pt-16 transition-all duration-300 ${
        isSidebarCollapsed ? 'ml-16' : 'ml-64'
      }`}>
        <div className="p-6 space-y-6">
          {/* Page Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Tableau de bord superviseur</h1>
              <p className="text-muted-foreground">
                Vue d'ensemble de votre équipe • {new Date()?.toLocaleDateString('fr-FR', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                })}
              </p>
            </div>
            
            <div className="flex items-center space-x-3">
              <select
                value={selectedTimeRange}
                onChange={(e) => setSelectedTimeRange(e?.target?.value)}
                className="px-3 py-2 bg-card border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="today">Aujourd'hui</option>
                <option value="week">Cette semaine</option>
                <option value="month">Ce mois</option>
              </select>
              
              <Button variant="outline">
                🔄 Actualiser
              </Button>
            </div>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {kpiData?.map((kpi, index) => (
              <KPICard
                key={index}
                title={kpi?.title}
                value={kpi?.value}
                unit={kpi?.unit}
                trend={kpi?.trend}
                icon={kpi?.icon}
                color={kpi?.color}
                onClick={() => handleKPIClick(kpi)}
              />
            ))}
          </div>

          {/* Main Dashboard Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Workspace Map & Employee List */}
            <div className="lg:col-span-2 space-y-6">
              <WorkspaceMap
                workspaces={workspacesData}
                employees={employeesData}
                onEmployeeClick={handleEmployeeClick}
                onWorkspaceClick={handleWorkspaceClick}
              />
              
              <EmployeeList
                employees={employeesData}
                onEmployeeAction={handleEmployeeAction}
                onViewDetails={handleViewEmployeeDetails}
              />
            </div>

            {/* Right Column - Alerts & Objectives */}
            <div className="space-y-6">
              <AlertsPanel
                alerts={alertsData}
                onAlertAction={handleAlertAction}
                onDismissAlert={handleDismissAlert}
              />
              
              <ObjectiveManager
                departments={departmentsData}
                objectives={objectivesData}
                initiatives={initiativesData}
                onSaveObjective={handleSaveObjective}
                onViewInitiatives={handleViewInitiatives}
              />
            </div>
          </div>

          {/* Quick Actions */}
          <QuickActions
            pendingApprovals={pendingApprovals}
            onQuickAction={handleQuickAction}
          />
        </div>
      </main>
      {/* Floating Action Button */}
      <QuickActionFAB
        user={currentUser}
        currentPath="/supervisor-dashboard"
        onAction={handleFABAction}
      />
    </div>
  );
};

export default SupervisorDashboard;