import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useWorkspaces } from '../../hooks/useWorkspaces';
import { useWorkspaceStats } from '../../hooks/useWorkspaceStats';
import { useNotifications } from '../../hooks/useNotifications';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Header from '../../components/ui/Header';
import Sidebar from '../../components/ui/Sidebar';
import NotificationCenter from '../../components/ui/NotificationCenter';
import QuickActionFAB from '../../components/ui/QuickActionFAB';

// Import components
import WorkspaceCard from './components/WorkspaceCard';
import WorkspaceModal from './components/WorkspaceModal';
import WorkspaceStats from './components/WorkspaceStats';
import BulkActionsBar from './components/BulkActionsBar';
import QRCodeGenerator from './components/QRCodeGenerator';

const WorkspaceManagement = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const { showNotification } = useNotifications();

  // Dynamic data hooks
  const {
    workspaces,
    departments,
    loading: workspacesLoading,
    error: workspacesError,
    refreshWorkspaces,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    toggleWorkspaceStatus,
    bulkToggleStatus,
    bulkDelete,
    generateQRCodes,
    // getFilteredWorkspaces - removed from simplified hook
  } = useWorkspaces(30000); // Refresh every 30 seconds
  
  const workspaceStats = useWorkspaceStats(workspaces);

  // UI State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [isQRGeneratorOpen, setIsQRGeneratorOpen] = useState(false);
  const [selectedWorkspace, setSelectedWorkspace] = useState(null);
  const [selectedWorkspaceIds, setSelectedWorkspaceIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  const [actionLoading, setActionLoading] = useState(false);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // Filter options
  const statusFilterOptions = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'active', label: 'Actifs' },
    { value: 'inactive', label: 'Inactifs' },
    { value: 'maintenance', label: 'En maintenance' }
  ];

  const departmentFilterOptions = [
    { value: 'all', label: 'Tous les départements' },
    ...departments?.map(dept => ({ value: dept?.id, label: dept?.name }))
  ];

  // Filtered workspaces - implemented locally since removed from simplified hook
  const filteredWorkspaces = workspaces?.filter(workspace => {
    // Search filter
    const matchesSearch = !searchQuery || 
      workspace?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      workspace?.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      workspace?.location?.toLowerCase().includes(searchQuery.toLowerCase());
    
    // Status filter
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && workspace?.is_active) ||
      (statusFilter === 'inactive' && !workspace?.is_active) ||
      (statusFilter === 'maintenance' && workspace?.status === 'maintenance');
    
    // Department filter
    const matchesDepartment = departmentFilter === 'all' || 
      workspace?.department_id === departmentFilter;
    
    return matchesSearch && matchesStatus && matchesDepartment;
  }) || [];

  // Handlers
  const handleCreateWorkspace = () => {
    setSelectedWorkspace(null);
    setIsWorkspaceModalOpen(true);
  };

  const handleEditWorkspace = (workspace) => {
    setSelectedWorkspace(workspace);
    setIsWorkspaceModalOpen(true);
  };

  const handleSaveWorkspace = async (workspaceData) => {
    setActionLoading(true);
    
    try {
      if (workspaceData?.id) {
        // Update existing workspace
        await updateWorkspace(workspaceData.id, workspaceData);
      } else {
        // Create new workspace
        await createWorkspace(workspaceData);
      }
      
      setIsWorkspaceModalOpen(false);
      setSelectedWorkspace(null);
    } catch (error) {
      console.error('Error saving workspace:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadQR = async (workspace) => {
    try {
      setActionLoading(true);
      
      // Generate new QR code for this workspace
      await generateQRCodes([workspace.id]);
      
      // Simulate QR code download
      const link = document.createElement('a');
      link.href = `data:text/plain;charset=utf-8,QR Code for ${workspace?.name} - ${workspace.qr_code}`;
      link.download = `qr_${workspace?.name?.toLowerCase()?.replace(/\s+/g, '_')}.png`;
      link?.click();
      
    } catch (error) {
      console.error('Error downloading QR code:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleViewHistory = (workspace) => {
    navigate('/reporting-analytics', { 
      state: { 
        workspaceId: workspace?.id,
        workspaceName: workspace?.name 
      } 
    });
  };

  const handleToggleStatus = async (workspace) => {
    try {
      setActionLoading(true);
      await toggleWorkspaceStatus(workspace.id);
    } catch (error) {
      console.error('Error toggling workspace status:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteWorkspace = async (workspace) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer l'espace "${workspace?.name}" ?`)) {
      try {
        setActionLoading(true);
        await deleteWorkspace(workspace.id);
      } catch (error) {
        console.error('Error deleting workspace:', error);
      } finally {
        setActionLoading(false);
      }
    }
  };

  const handleWorkspaceSelection = (workspaceId, isSelected) => {
    setSelectedWorkspaceIds(prev => 
      isSelected 
        ? [...prev, workspaceId]
        : prev?.filter(id => id !== workspaceId)
    );
  };

  const handleSelectAll = () => {
    const allIds = filteredWorkspaces?.map(w => w?.id);
    setSelectedWorkspaceIds(allIds);
  };

  const handleClearSelection = () => {
    setSelectedWorkspaceIds([]);
  };

  const handleBulkActivate = async () => {
    try {
      setActionLoading(true);
      await bulkToggleStatus(selectedWorkspaceIds, true);
      setSelectedWorkspaceIds([]);
    } catch (error) {
      console.error('Error bulk activating workspaces:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkDeactivate = async () => {
    try {
      setActionLoading(true);
      await bulkToggleStatus(selectedWorkspaceIds, false);
      setSelectedWorkspaceIds([]);
    } catch (error) {
      console.error('Error bulk deactivating workspaces:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBulkGenerateQR = () => {
    setIsQRGeneratorOpen(true);
  };

  const handleBulkDelete = async () => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer ${selectedWorkspaceIds.length} espace(s) sélectionné(s) ?`)) {
      try {
        setActionLoading(true);
        await bulkDelete(selectedWorkspaceIds);
        setSelectedWorkspaceIds([]);
      } catch (error) {
        console.error('Error bulk deleting workspaces:', error);
      } finally {
        setActionLoading(false);
      }
    }
  };

  const handleGenerateQRCodes = async (data) => {
    try {
      setActionLoading(true);
      
      const workspaceIds = data?.workspaces?.map(w => w.id) || [];
      await generateQRCodes(workspaceIds);
      
      // Simulate batch file download
      const link = document.createElement('a');
      link.href = 'data:text/plain;charset=utf-8,QR Codes generated successfully';
      link.download = `qr_codes_batch_${new Date()?.getTime()}.zip`;
      link?.click();
      
      setIsQRGeneratorOpen(false);
      setSelectedWorkspaceIds([]);
    } catch (error) {
      console.error('Error generating QR codes:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleQuickAction = (action, data) => {
    switch (action) {
      case 'navigate':
        navigate(data);
        break;
      case 'create-workspace':
        handleCreateWorkspace();
        break;
      case 'bulk-qr':
        setIsQRGeneratorOpen(true);
        break;
      default:
        console.log('Quick action:', action, data);
    }
  };

  const handleNotificationClick = (notification) => {
    console.log('Notification clicked:', notification);
  };

  // Show loading state
  if (authLoading || workspacesLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <LoadingSpinner 
            fullScreen 
            text="Chargement des espaces de travail..." 
            size="lg" 
          />
        </main>
      </div>
    );
  }

  // Show error state
  if (workspacesError) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <EmptyState
            icon="AlertTriangle"
            title="Erreur de chargement"
            description={workspacesError}
            action={{
              label: 'Réessayer',
              onClick: refreshWorkspaces,
              icon: 'RefreshCw',
              variant: 'default'
            }}
            className="min-h-[60vh]"
          />
        </main>
      </div>
    );
  }

  // Show profile required state
  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <EmptyState
            icon="User"
            title="Profil introuvable"
            description="Votre profil n'a pas pu être chargé. Contactez votre administrateur."
            className="min-h-[60vh]"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <Header 
        user={user} 
        notifications={[]} 
        onNotificationClick={handleNotificationClick}
      />
      {/* Sidebar */}
      <Sidebar
        user={user}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={setIsSidebarCollapsed}
      />
      {/* Main Content */}
      <main className={`pt-16 transition-all duration-300 ${
        isSidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'
      }`}>
        <div className="p-6">
          {/* Page Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-semibold text-foreground">Gestion des espaces de travail</h1>
                <p className="text-muted-foreground mt-1">
                  Configurez et gérez vos espaces de travail, codes QR et paramètres d'accès
                </p>
              </div>
              
              <div className="flex items-center space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setIsQRGeneratorOpen(true)}
                  iconName="QrCode"
                  iconPosition="left"
                >
                  Générer QR
                </Button>
                
                <Button
                  onClick={handleCreateWorkspace}
                  iconName="Plus"
                  iconPosition="left"
                >
                  Créer un espace
                </Button>
              </div>
            </div>

            {/* Filters and Search */}
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0 lg:space-x-4">
              <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4 flex-1">
                <Input
                  type="search"
                  placeholder="Rechercher un espace..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e?.target?.value)}
                  className="sm:max-w-xs"
                />
                
                <Select
                  placeholder="Statut"
                  options={statusFilterOptions}
                  value={statusFilter}
                  onChange={setStatusFilter}
                  className="sm:max-w-xs"
                />
                
                <Select
                  placeholder="Département"
                  options={departmentFilterOptions}
                  value={departmentFilter}
                  onChange={setDepartmentFilter}
                  className="sm:max-w-xs"
                />
              </div>

              <div className="flex items-center space-x-2">
                {filteredWorkspaces?.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={selectedWorkspaceIds?.length === filteredWorkspaces?.length ? handleClearSelection : handleSelectAll}
                    iconName={selectedWorkspaceIds?.length === filteredWorkspaces?.length ? "Square" : "CheckSquare"}
                  >
                    {selectedWorkspaceIds?.length === filteredWorkspaces?.length ? 'Désélectionner' : 'Tout sélectionner'}
                  </Button>
                )}
                
                <div className="flex items-center border border-border rounded-lg">
                  <Button
                    variant={viewMode === 'grid' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('grid')}
                    iconName="Grid3X3"
                    className="rounded-r-none border-r-0"
                  />
                  <Button
                    variant={viewMode === 'list' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setViewMode('list')}
                    iconName="List"
                    className="rounded-l-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Statistics */}
          <WorkspaceStats stats={workspaceStats} className="mb-8" />

          {/* Results Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-4">
              <h2 className="text-xl font-semibold text-foreground">
                Espaces de travail ({filteredWorkspaces?.length})
              </h2>
              
              {selectedWorkspaceIds?.length > 0 && (
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <Icon name="CheckSquare" size={16} />
                  <span>{selectedWorkspaceIds?.length} sélectionné{selectedWorkspaceIds?.length > 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
          </div>

          {/* Workspaces Grid/List */}
          {filteredWorkspaces?.length === 0 ? (
            <div className="text-center py-12">
              <Icon name="Building" size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium text-foreground mb-2">Aucun espace trouvé</h3>
              <p className="text-muted-foreground mb-6">
                {searchQuery || statusFilter !== 'all' || departmentFilter !== 'all' ?'Aucun espace ne correspond à vos critères de recherche.' :'Commencez par créer votre premier espace de travail.'
                }
              </p>
              
              {(!searchQuery && statusFilter === 'all' && departmentFilter === 'all') && (
                <Button
                  onClick={handleCreateWorkspace}
                  iconName="Plus"
                  iconPosition="left"
                >
                  Créer un espace
                </Button>
              )}
            </div>
          ) : (
            <div className={
              viewMode === 'grid' ?'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6' :'space-y-4'
            }>
              {filteredWorkspaces?.map((workspace) => (
                <WorkspaceCard
                  key={workspace?.id}
                  workspace={workspace}
                  onEdit={handleEditWorkspace}
                  onDownloadQR={handleDownloadQR}
                  onViewHistory={handleViewHistory}
                  onToggleStatus={handleToggleStatus}
                  onDelete={handleDeleteWorkspace}
                  isSelected={selectedWorkspaceIds?.includes(workspace?.id)}
                  onSelect={handleWorkspaceSelection}
                />
              ))}
            </div>
          )}
        </div>
      </main>
      {/* Modals */}
      <WorkspaceModal
        isOpen={isWorkspaceModalOpen}
        onClose={() => setIsWorkspaceModalOpen(false)}
        workspace={selectedWorkspace}
        onSave={handleSaveWorkspace}
        departments={departments}
        isLoading={actionLoading}
      />
      <QRCodeGenerator
        isOpen={isQRGeneratorOpen}
        onClose={() => setIsQRGeneratorOpen(false)}
        workspaces={selectedWorkspaceIds?.length > 0 
          ? workspaces?.filter(w => selectedWorkspaceIds?.includes(w?.id))
          : workspaces
        }
        onGenerate={handleGenerateQRCodes}
        isLoading={actionLoading}
      />
      {/* Bulk Actions Bar */}
      <BulkActionsBar
        selectedCount={selectedWorkspaceIds?.length}
        onClearSelection={handleClearSelection}
        onBulkActivate={handleBulkActivate}
        onBulkDeactivate={handleBulkDeactivate}
        onBulkGenerateQR={handleBulkGenerateQR}
        onBulkDelete={handleBulkDelete}
        isLoading={actionLoading}
      />
      {/* Quick Action FAB */}
      <QuickActionFAB
        user={user}
        currentPath="/workspace-management"
        onAction={handleQuickAction}
      />
    </div>
  );
};

export default WorkspaceManagement;