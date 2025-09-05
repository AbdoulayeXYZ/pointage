import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/ui/Header';
import Sidebar from '../../components/ui/Sidebar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import NotificationCenter from '../../components/ui/NotificationCenter';
import QuickActionFAB from '../../components/ui/QuickActionFAB';
import CompanySettingsPanel from './components/CompanySettingsPanel';
import UserManagementPanel from './components/UserManagementPanel';
import HolidayManagementPanel from './components/HolidayManagementPanel';
import IntegrationPanel from './components/IntegrationPanel';
import AuditLogPanel from './components/AuditLogPanel';
import SystemHealthPanel from './components/SystemHealthPanel';
import UserTrainingPanel from './components/UserTrainingPanel';
import QRCodeMaintenancePanel from './components/QRCodeMaintenancePanel';
import DepartmentManagementPanel from '../../components/panels/DepartmentManagementPanel';
import Icon from '../../components/AppIcon';

// Import des hooks dynamiques
import { useUser } from '../../hooks/useUser';
import { useNotifications } from '../../hooks/useNotifications';
import { useEmployees } from '../../hooks/useEmployees';
import { useWorkspaces } from '../../hooks/useWorkspaces';
import { useDepartments } from '../../hooks/useDepartments';


const EnterpriseAdministration = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('company');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Hooks dynamiques
  const { user: currentUser, loading: userLoading, error: userError } = useUser();
  const { 
    notifications, 
    loading: notificationsLoading,
    markAsRead,
    markAllAsRead,
    clearAll
  } = useNotifications();
  const { 
    employees, 
    loading: employeesLoading,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    toggleEmployeeStatus,
    bulkImportEmployees
  } = useEmployees();
  const { workspaces, loading: workspacesLoading } = useWorkspaces();
  const { departments, loading: departmentsLoading } = useDepartments();

  const tabs = [
    { 
      key: 'company', 
      label: 'Paramètres entreprise', 
      icon: 'Building',
      description: 'Configuration générale et règles de travail'
    },
    { 
      key: 'users', 
      label: 'Gestion utilisateurs', 
      icon: 'Users',
      description: 'Comptes, rôles et permissions'
    },
    { 
      key: 'departments', 
      label: 'Gestion départements', 
      icon: 'Building2',
      description: 'Départements et responsables'
    },
    { 
      key: 'training', 
      label: 'Formation utilisateurs', 
      icon: 'GraduationCap',
      description: 'Formation des nouveaux utilisateurs'
    },
    { 
      key: 'holidays', 
      label: 'Jours fériés', 
      icon: 'Calendar',
      description: 'Calendrier des jours fériés et fermetures'
    },
    { 
      key: 'integrations', 
      label: 'Intégrations', 
      icon: 'Settings',
      description: 'API, webhooks et exports'
    },
    { 
      key: 'qr-maintenance', 
      label: 'Maintenance QR', 
      icon: 'QrCode',
      description: 'Maintenance et réimpression des codes QR'
    },
    { 
      key: 'audit', 
      label: 'Journal d\'audit', 
      icon: 'FileText',
      description: 'Historique des actions et conformité'
    },
    { 
      key: 'health', 
      label: 'État système', 
      icon: 'Activity',
      description: 'Performances et surveillance'
    }
  ];

  const handleNotificationClick = (notification) => {
    // Navigation ou action spécifique selon le type de notification
    if (notification.type === 'approval') {
      navigate('/time-corrections-approvals');
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    try {
      await markAsRead(notificationId);
    } catch (error) {
      console.error('Erreur lors du marquage comme lu:', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead();
    } catch (error) {
      console.error('Erreur lors du marquage de toutes les notifications:', error);
    }
  };

  const handleClearAll = async () => {
    try {
      await clearAll();
    } catch (error) {
      console.error('Erreur lors de la suppression des notifications:', error);
    }
  };

  const handleQuickAction = (action, data) => {
    switch (action) {
      case 'navigate':
        navigate(data);
        break;
      case 'system-status': setActiveTab('health');
        break;
      case 'bulk-approve': navigate('/time-corrections-approvals');
        break;
      default:
        console.log('Quick action:', action, data);
    }
  };

  // TODO: Implémenter le hook useCompanySettings
  const handleSettingsSave = async (settings) => {
    throw new Error('Handler non implémenté - Créer useCompanySettings hook');
  };

  // Implémentation des handlers d'employés utilisant le hook useEmployees
  const handleUserAction = async (action, userData) => {
    try {
      switch (action) {
        case 'create':
          await createEmployee(userData);
          console.log('Utilisateur créé avec succès');
          break;
        case 'update':
          await updateEmployee(userData.id, userData);
          console.log('Utilisateur mis à jour avec succès');
          break;
        case 'delete':
          await deleteEmployee(userData.id);
          console.log('Utilisateur supprimé avec succès');
          break;
        case 'toggle-status':
          await toggleEmployeeStatus(userData.id, !userData.isActive);
          console.log('Statut utilisateur modifié avec succès');
          break;
        default:
          console.log('Action utilisateur non reconnue:', action, userData);
      }
    } catch (error) {
      console.error('Erreur lors de l\'action utilisateur:', error);
      throw error;
    }
  };

  const handleBulkImport = async (employeesData) => {
    try {
      await bulkImportEmployees(employeesData);
      console.log('Import en lot réussi');
    } catch (error) {
      console.error('Erreur lors de l\'import en lot:', error);
      throw error;
    }
  };

  // Handlers pour la gestion des départements
  const handleDepartmentAction = async (action, departmentData) => {
    console.log('Department action:', action, departmentData);
    // Les actions CRUD sont déjà gérées dans le DepartmentManagementPanel via useDepartments
    // Ce handler peut être utilisé pour des actions supplémentaires ou des notifications
  };

  const handleDepartmentBulkImport = async () => {
    console.log('Department bulk import');
    // TODO: Implémenter import en lot pour les départements
  };

  // Hook useHolidays maintenant implémenté dans le composant HolidayManagementPanel
  // Plus besoin de handlers ici car le composant est maintenant autonome

  // TODO: Implémenter le hook useIntegrations
  const handleIntegrationUpdate = async (type, config) => {
    throw new Error('Handler non implémenté - Créer useIntegrations hook');
  };

  const handleTestConnection = async (type) => {
    throw new Error('Handler non implémenté - Méthode testConnection dans useIntegrations');
  };

  // TODO: Implémenter le hook useAuditLogs
  const handleExportLogs = (logs) => {
    throw new Error('Handler non implémenté - Créer useAuditLogs hook');
  };

  // TODO: Implémenter le hook useSystemHealth
  const handleRefreshMetrics = () => {
    throw new Error('Handler non implémenté - Créer useSystemHealth hook');
  };

  const handleConfigureAlert = () => {
    throw new Error('Handler non implémenté - Méthode configureAlert dans useSystemHealth');
  };

  // TODO: Implémenter le hook useTraining
  const handleTrainingAction = async (action, data) => {
    throw new Error('Handler non implémenté - Créer useTraining hook');
  };

  const handleCreateSession = async (sessionData) => {
    throw new Error('Handler non implémenté - Méthode createSession dans useTraining');
  };

  const handleAssignTraining = async (type, data) => {
    throw new Error('Handler non implémenté - Méthode assignTraining dans useTraining');
  };

  // TODO: Implémenter le hook useQRCodeMaintenance
  const handleMaintenanceAction = async (action, data) => {
    throw new Error('Handler non implémenté - Créer useQRCodeMaintenance hook');
  };

  const handleBulkReprint = async (codes, options) => {
    throw new Error('Handler non implémenté - Méthode bulkReprint dans useQRCodeMaintenance');
  };

  const handleReplaceQRCode = async (type, data) => {
    throw new Error('Handler non implémenté - Méthode replaceQRCode dans useQRCodeMaintenance');
  };

  const renderTabContent = () => {
    switch (activeTab) {
      case 'company':
        return (
          <CompanySettingsPanel
            onSave={handleSettingsSave}
          />
        );
      case 'users':
        return (
          <UserManagementPanel
            employees={employees}
            onUserAction={handleUserAction}
            onBulkImport={handleBulkImport}
          />
        );
      case 'departments':
        return (
          <DepartmentManagementPanel
            onDepartmentAction={handleDepartmentAction}
            onBulkImport={handleDepartmentBulkImport}
          />
        );
      case 'training':
        return (
          <UserTrainingPanel
            onTrainingAction={handleTrainingAction}
            onCreateSession={handleCreateSession}
            onAssignTraining={handleAssignTraining}
          />
        );
      case 'holidays':
        return (
          <HolidayManagementPanel />
        );
      case 'integrations':
        return (
          <IntegrationPanel
            onIntegrationUpdate={handleIntegrationUpdate}
            onTestConnection={handleTestConnection}
          />
        );
      case 'qr-maintenance':
        return (
          <QRCodeMaintenancePanel
            onMaintenanceAction={handleMaintenanceAction}
            onBulkReprint={handleBulkReprint}
            onReplaceQRCode={handleReplaceQRCode}
          />
        );
      case 'audit':
        return (
          <AuditLogPanel
            onExportLogs={handleExportLogs}
          />
        );
      case 'health':
        return (
          <SystemHealthPanel
            onRefreshMetrics={handleRefreshMetrics}
            onConfigureAlert={handleConfigureAlert}
          />
        );
      default:
        return null;
    }
  };

  // Gestion des états de chargement et d'erreur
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
          <Icon name="AlertTriangle" size={48} className="mx-auto mb-4 text-error" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Erreur de chargement</h2>
          <p className="text-muted-foreground mb-4">
            {userError?.message || 'Une erreur est survenue lors du chargement des données utilisateur'}
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90"
          >
            Réessayer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <Header 
        user={currentUser}
        notifications={notifications}
        onNotificationClick={handleNotificationClick}
      />
      {/* Sidebar */}
      <Sidebar
        user={currentUser}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />
      {/* Main Content */}
      <main className={`transition-all duration-300 pt-16 ${
        isSidebarCollapsed ? 'ml-16' : 'ml-64'
      }`}>
        <div className="p-6">
          {/* Page Header */}
          <div className="mb-8">
            <div className="flex items-center space-x-3 mb-2">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Icon name="Settings" size={24} color="white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Administration d'entreprise</h1>
                <p className="text-muted-foreground">
                  Configuration système et gestion des paramètres globaux
                </p>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mt-6">
              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Icon name="Users" size={20} className="text-primary" />
                  <div>
                    {employeesLoading ? (
                      <div className="animate-pulse">
                        <div className="h-8 bg-muted rounded mb-1"></div>
                        <div className="h-3 bg-muted rounded w-20"></div>
                      </div>
                    ) : (
                      <>
                        <p className="text-2xl font-bold text-foreground">{employees?.filter(emp => emp.isActive)?.length || 0}</p>
                        <p className="text-sm text-muted-foreground">Utilisateurs actifs</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Icon name="Building" size={20} className="text-accent" />
                  <div>
                    {workspacesLoading ? (
                      <div className="animate-pulse">
                        <div className="h-8 bg-muted rounded mb-1"></div>
                        <div className="h-3 bg-muted rounded w-24"></div>
                      </div>
                    ) : (
                      <>
                        <p className="text-2xl font-bold text-foreground">{workspaces?.length || 0}</p>
                        <p className="text-sm text-muted-foreground">Espaces de travail</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-card border border-border rounded-lg p-4 cursor-pointer hover:bg-muted/50 transition-micro" onClick={() => setActiveTab('departments')}>
                <div className="flex items-center space-x-2">
                  <Icon name="Building2" size={20} className="text-secondary" />
                  <div>
                    {departmentsLoading ? (
                      <div className="animate-pulse">
                        <div className="h-8 bg-muted rounded mb-1"></div>
                        <div className="h-3 bg-muted rounded w-20"></div>
                      </div>
                    ) : (
                      <>
                        <p className="text-2xl font-bold text-foreground">{departments?.filter(dept => dept.is_active)?.length || 0}</p>
                        <p className="text-sm text-muted-foreground">Départements actifs</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Icon name="CheckCircle" size={20} className="text-success" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">99.97%</p>
                    <p className="text-sm text-muted-foreground">Disponibilité</p>
                  </div>
                </div>
              </div>

              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-2">
                  <Icon name="AlertTriangle" size={20} className="text-warning" />
                  <div>
                    <p className="text-2xl font-bold text-foreground">{notifications?.filter(n => !n.read && n.type === 'warning')?.length || 0}</p>
                    <p className="text-sm text-muted-foreground">Alertes actives</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="bg-card border border-border rounded-lg mb-6">
            <div className="border-b border-border">
              <nav className="flex overflow-x-auto">
                {tabs?.map((tab) => (
                  <button
                    key={tab?.key}
                    onClick={() => setActiveTab(tab?.key)}
                    className={`flex items-center space-x-3 px-6 py-4 border-b-2 font-medium text-sm whitespace-nowrap transition-micro ${
                      activeTab === tab?.key
                        ? 'border-primary text-primary bg-primary/5' :'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'
                    }`}
                  >
                    <Icon name={tab?.icon} size={18} />
                    <div className="text-left">
                      <div>{tab?.label}</div>
                      <div className="text-xs opacity-75 hidden sm:block">
                        {tab?.description}
                      </div>
                    </div>
                  </button>
                ))}
              </nav>
            </div>

            {/* Tab Content */}
            <div className="p-6">
              {renderTabContent()}
            </div>
          </div>
        </div>
      </main>
      {/* Notification Center */}
      <div className="fixed top-4 right-4 z-200">
        <NotificationCenter
          notifications={notifications}
          onNotificationClick={handleNotificationClick}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onClearAll={handleClearAll}
        />
      </div>
      {/* Quick Action FAB */}
      <QuickActionFAB
        user={currentUser}
        currentPath="/enterprise-administration"
        onAction={handleQuickAction}
      />
    </div>
  );
};

export default EnterpriseAdministration;