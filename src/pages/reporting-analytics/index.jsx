import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/ui/Header';
import Sidebar from '../../components/ui/Sidebar';
import NotificationCenter from '../../components/ui/NotificationCenter';
import QuickActionFAB from '../../components/ui/QuickActionFAB';
import MetricCard from './components/MetricCard';
import ReportChart from './components/ReportChart';
import FilterPanel from './components/FilterPanel';
import ReportTable from './components/ReportTable';
import ExportModal from './components/ExportModal';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

// Import dynamic hooks
import { useUser } from '../../hooks/useUser';
import { useNotifications } from '../../hooks/useNotifications';
import { useReporting } from '../../hooks/useReporting';

const ReportingAnalytics = () => {
  const navigate = useNavigate();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState(null);

  // Use dynamic hooks
  const { user, loading: userLoading, error: userError } = useUser();
  const { 
    notifications, 
    loading: notificationsLoading,
    markAsRead,
    markAllAsRead,
    clearAll
  } = useNotifications();
  
  const {
    // Filters and data management
    filters,
    updateFilters,
    resetFilters,
    getFilterOptions,
    
    // Data from specialized hooks
    metrics,
    chartData,
    employeeReports,
    complianceData,
    complianceLoading,
    
    // Global states
    isRefreshing,
    isLoading,
    hasError,
    
    // Actions
    refreshAllData,
    exportComprehensiveReport
  } = useReporting();

  const tabs = [
    { key: 'overview', label: 'Vue d\'ensemble', icon: 'LayoutDashboard' },
    { key: 'employees', label: 'Employés', icon: 'Users' },
    { key: 'departments', label: 'Départements', icon: 'Building' },
    { key: 'workspaces', label: 'Espaces', icon: 'MapPin' },
    { key: 'compliance', label: 'Conformité', icon: 'Shield' }
  ];

  // Initialize filter options
  useEffect(() => {
    const loadFilterOptions = async () => {
      const options = await getFilterOptions();
      setFilterOptions(options);
    };
    
    loadFilterOptions();
  }, []);

  const handleNotificationClick = (notification) => {
    // Navigation based on notification type
    if (notification.type === 'approval') {
      navigate('/time-corrections-approvals');
    }
  };
  
  const handleMarkAsRead = async (notificationId) => {
    try {
      await markAsRead(notificationId);
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };
  
  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
    }
  };
  
  const handleClearAll = async () => {
    try {
      await clearAll();
    } catch (error) {
      console.error('Error clearing notifications:', error);
    }
  };

  const handleQuickAction = (action, data) => {
    switch (action) {
      case 'navigate':
        navigate(data);
        break;
      case 'export':
        setExportModalOpen(true);
        break;
      case 'quick-report':
        exportComprehensiveReport('json');
        break;
      case 'refresh':
        refreshAllData();
        break;
      default:
        console.log('Quick action:', action, data);
    }
  };

  const handleFiltersChange = (newFilters) => {
    updateFilters(newFilters);
  };

  const handleExport = (config) => {
    if (config.scope === 'comprehensive') {
      exportComprehensiveReport(config.format);
    } else if (config.scope === 'employees') {
      employeeReports.exportReports(config.format, filters);
    } else {
      // Handle other export types
      console.log('Exporting with config:', config);
    }
  };
  
  const handleRefresh = () => {
    refreshAllData();
  };

  // Error state rendering
  const renderError = () => (
    <div className="flex items-center justify-center py-12">
      <div className="text-center">
        <Icon name="AlertTriangle" size={48} className="mx-auto mb-4 text-destructive" />
        <h3 className="text-lg font-semibold text-foreground mb-2">Erreur de chargement</h3>
        <p className="text-muted-foreground mb-4">
          Impossible de charger les données de reporting
        </p>
        <Button onClick={handleRefresh} variant="outline">
          <Icon name="RefreshCw" size={16} className="mr-2" />
          Réessayer
        </Button>
      </div>
    </div>
  );

  const renderTabContent = () => {
    // Show error state if there's an error
    if (hasError && !isLoading) {
      return renderError();
    }

    switch (activeTab) {
      case 'overview':
        return (
          <div className="space-y-6">
            {/* Metrics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {metrics.getMetricCards().map((metric, index) => (
                <MetricCard
                  key={index}
                  {...metric}
                  loading={metrics.isLoading}
                />
              ))}
            </div>
            
            {/* Show empty state if no data */}
            {!metrics.isLoading && (!chartData.getWeeklyHoursData()?.length && !chartData.getDepartmentProductivityData()?.length) ? (
              <EmptyState
                icon="BarChart3"
                title="Aucune donnée disponible"
                description="Il n'y a pas suffisamment de données pour générer les graphiques pour la période sélectionnée."
                className="py-12"
              />
            ) : (
              <>
                {/* Charts */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ReportChart
                    type="bar"
                    data={chartData.getWeeklyHoursData()}
                    title="Heures par jour de la semaine"
                    loading={chartData.isLoading}
                  />
                  <ReportChart
                    type="line"
                    data={chartData.getDepartmentProductivityData()}
                    title="Productivité par département"
                    loading={chartData.isLoading}
                  />
                </div>
                <ReportChart
                  type="pie"
                  data={chartData.getWorkspaceUtilizationData()}
                  title="Utilisation des espaces de travail"
                  height={400}
                  loading={chartData.isLoading}
                />
              </>
            )}
          </div>
        );

      case 'employees':
        return (
          <div className="space-y-6">
            {employeeReports.reports.length === 0 && !employeeReports.isLoading ? (
              <EmptyState
                icon="Users"
                title="Aucun rapport d'employé disponible"
                description="Aucun employé n'a été trouvé pour les critères de filtrage sélectionnés."
                className="py-12"
              />
            ) : (
              <ReportTable
                data={employeeReports.reports}
                columns={employeeReports.getTableColumns()}
                title="Rapport des employés"
                loading={employeeReports.isLoading}
                onExport={() => setExportModalOpen(true)}
                onRowClick={(row) => {
                  // Navigate to employee detail or show modal
                  console.log('Employee clicked:', row);
                }}
                pagination={employeeReports.pagination}
              />
            )}
          </div>
        );

      case 'departments':
        const departmentData = chartData.getDepartmentProductivityData();
        return (
          <div className="space-y-6">
            {departmentData.length === 0 && !chartData.isLoading ? (
              <EmptyState
                icon="Building"
                title="Aucune donnée départementale"
                description="Aucune donnée n'est disponible pour les départements dans la période sélectionnée."
                className="py-12"
              />
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ReportChart
                  type="bar"
                  data={departmentData}
                  title="Performance par département"
                  loading={chartData.isLoading}
                />
                <div className="bg-card border border-border rounded-lg p-6 shadow-soft">
                  <h3 className="text-lg font-semibold text-foreground mb-4">Statistiques départementales</h3>
                  {chartData.isLoading ? (
                    <div className="space-y-4">
                      {[...Array(5)].map((_, i) => (
                        <div key={i} className="animate-pulse">
                          <div className="flex items-center justify-between">
                            <div className="h-4 bg-muted rounded w-24"></div>
                            <div className="flex items-center space-x-2">
                              <div className="w-24 h-2 bg-muted rounded"></div>
                              <div className="h-4 bg-muted rounded w-12"></div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {departmentData?.map((dept, index) => (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-foreground">{dept?.name}</span>
                          <div className="flex items-center space-x-2">
                            <div className="w-24 bg-muted rounded-full h-2">
                              <div 
                                className="bg-primary h-2 rounded-full transition-all duration-300"
                                style={{ width: `${dept?.value}%` }}
                              />
                            </div>
                            <span className="text-sm font-medium text-foreground w-12">{dept?.value}%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      case 'workspaces':
        const workspaceData = chartData.getWorkspaceUtilizationData();
        return (
          <div className="space-y-6">
            {workspaceData.length === 0 && !chartData.isLoading ? (
              <EmptyState
                icon="MapPin"
                title="Aucune donnée d'espace de travail"
                description="Aucune utilisation d'espace de travail n'a été enregistrée pour la période sélectionnée."
                className="py-12"
              />
            ) : (
              <ReportChart
                type="pie"
                data={workspaceData}
                title="Utilisation des espaces"
                height={400}
                loading={chartData.isLoading}
              />
            )}
          </div>
        );

      case 'compliance':
        return (
          <div className="space-y-6">
            <div className="bg-card border border-border rounded-lg p-6 shadow-soft">
              <div className="flex items-center space-x-3 mb-6">
                <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                  <Icon name="Shield" size={24} className="text-success" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-foreground">Conformité réglementaire</h3>
                  <p className="text-sm text-muted-foreground">Statut de conformité aux réglementations du travail</p>
                </div>
              </div>
              
              {complianceLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="animate-pulse bg-muted rounded-lg p-4">
                      <div className="h-6 bg-muted-foreground/20 rounded mb-2"></div>
                      <div className="h-4 bg-muted-foreground/20 rounded w-3/4"></div>
                    </div>
                  ))}
                </div>
              ) : complianceData ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Working Time Compliance */}
                  <div className={`${complianceData.workingTime?.status === 'compliant' ? 'bg-success/5 border-success/20' : 'bg-warning/5 border-warning/20'} border rounded-lg p-4`}>
                    <div className="flex items-center space-x-2 mb-2">
                      <Icon name={complianceData.workingTime?.status === 'compliant' ? "CheckCircle" : "AlertTriangle"} size={16} className={complianceData.workingTime?.status === 'compliant' ? 'text-success' : 'text-warning'} />
                      <span className={`font-medium ${complianceData.workingTime?.status === 'compliant' ? 'text-success' : 'text-warning'}`}>{complianceData.workingTime?.title}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{complianceData.workingTime?.description}</p>
                  </div>
                  
                  {/* Overtime Compliance */}
                  <div className={`${complianceData.overtime?.status === 'compliant' ? 'bg-success/5 border-success/20' : 'bg-warning/5 border-warning/20'} border rounded-lg p-4`}>
                    <div className="flex items-center space-x-2 mb-2">
                      <Icon name={complianceData.overtime?.status === 'compliant' ? "CheckCircle" : "AlertTriangle"} size={16} className={complianceData.overtime?.status === 'compliant' ? 'text-success' : 'text-warning'} />
                      <span className={`font-medium ${complianceData.overtime?.status === 'compliant' ? 'text-success' : 'text-warning'}`}>{complianceData.overtime?.title}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{complianceData.overtime?.description}</p>
                  </div>
                  
                  {/* Weekly Rest Compliance */}
                  <div className={`${complianceData.weeklyRest?.status === 'compliant' ? 'bg-success/5 border-success/20' : 'bg-warning/5 border-warning/20'} border rounded-lg p-4`}>
                    <div className="flex items-center space-x-2 mb-2">
                      <Icon name={complianceData.weeklyRest?.status === 'compliant' ? "CheckCircle" : "AlertTriangle"} size={16} className={complianceData.weeklyRest?.status === 'compliant' ? 'text-success' : 'text-warning'} />
                      <span className={`font-medium ${complianceData.weeklyRest?.status === 'compliant' ? 'text-success' : 'text-warning'}`}>{complianceData.weeklyRest?.title}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">{complianceData.weeklyRest?.description}</p>
                  </div>
                </div>
              ) : (
                <EmptyState
                  icon="Shield"
                  title="Données de conformité indisponibles"
                  description="Impossible de calculer les données de conformité pour la période sélectionnée."
                  className="py-8"
                />
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Handle user loading and error states
  if (userLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (userError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Icon name="AlertTriangle" size={48} className="mx-auto mb-4 text-destructive" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Erreur de chargement</h2>
          <p className="text-muted-foreground mb-4">
            {userError?.message || 'Une erreur est survenue lors du chargement des données utilisateur'}
          </p>
          <Button onClick={() => window.location.reload()}>
            Réessayer
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user} 
        notifications={notifications}
        onNotificationClick={handleNotificationClick}
      />
      <Sidebar 
        user={user}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={setSidebarCollapsed}
      />
      <main className={`pt-16 transition-all duration-300 ${
        sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'
      }`}>
        <div className="p-6">
          {/* Page Header */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-8">
            <div className="mb-4 lg:mb-0">
              <h1 className="text-3xl font-bold text-foreground">Rapports & Analytics</h1>
              <p className="text-muted-foreground mt-1">
                Analyse complète des performances et de la conformité
              </p>
            </div>
            
            <div className="flex items-center space-x-3">
              <Button
                variant="outline"
                iconName="RefreshCw"
                onClick={handleRefresh}
                loading={isRefreshing}
                disabled={isRefreshing}
              >
                Actualiser
              </Button>
              <Button
                variant="default"
                iconName="Download"
                onClick={() => setExportModalOpen(true)}
                disabled={isLoading}
              >
                Exporter
              </Button>
            </div>
          </div>

          {/* Filters */}
          <FilterPanel
            onFiltersChange={handleFiltersChange}
            filterOptions={filterOptions}
            currentFilters={filters}
            savedFilters={[]}
            className="mb-6"
            disabled={isLoading}
          />

          {/* Tabs */}
          <div className="mb-6">
            <div className="border-b border-border">
              <nav className="flex space-x-8 overflow-x-auto">
                {tabs?.map((tab) => (
                  <button
                    key={tab?.key}
                    onClick={() => setActiveTab(tab?.key)}
                    disabled={isLoading}
                    className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap transition-micro disabled:opacity-50 ${
                      activeTab === tab?.key
                        ? 'border-primary text-primary' :'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'
                    }`}
                  >
                    <Icon name={tab?.icon} size={16} />
                    <span>{tab?.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Tab Content */}
          {renderTabContent()}
        </div>
      </main>
      
      {/* Export Modal */}
      <ExportModal
        isOpen={exportModalOpen}
        onClose={() => setExportModalOpen(false)}
        onExport={handleExport}
        reportType={activeTab}
        data={{
          metrics: metrics.metrics,
          chartData: chartData.chartData,
          employeeReports: employeeReports.reports,
          complianceData: complianceData
        }}
      />
      
      {/* Quick Actions */}
      <QuickActionFAB
        user={user}
        currentPath="/reporting-analytics"
        onAction={handleQuickAction}
      />
      
      {/* Notification Center */}
      <div className="fixed top-20 right-6 z-200">
        <NotificationCenter
          notifications={notifications}
          onNotificationClick={handleNotificationClick}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onClearAll={handleClearAll}
        />
      </div>
    </div>
  );
};

export default ReportingAnalytics;