import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/ui/Header';
import Sidebar from '../../components/ui/Sidebar';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';
import { Checkbox } from '../../components/ui/Checkbox';
import CorrectionRequestCard from './components/CorrectionRequestCard';
import CorrectionDetailPanel from './components/CorrectionDetailPanel';
import CorrectionFilters from './components/CorrectionFilters';
import BulkActionsPanel from './components/BulkActionsPanel';
import HistoricalCorrectionsTab from './components/HistoricalCorrectionsTab';

// Import des hooks dynamiques
import { useUser } from '../../hooks/useUser';
import { useTimeCorrections } from '../../hooks/useTimeCorrections';
import { useNotifications } from '../../hooks/useNotifications';

const TimeCorrectionsApprovals = () => {
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [selectedRequests, setSelectedRequests] = useState([]);
  const [filters, setFilters] = useState({
    status: 'pending',
    search: '',
    type: 'all',
    urgency: 'all',
    department: 'all',
    startDate: '',
    endDate: '',
    hasDocuments: false,
    requiresValidation: false
  });

  // Hooks dynamiques
  const { user: currentUser, loading: userLoading, error: userError } = useUser();
  const { 
    notifications, 
    loading: notificationsLoading 
  } = useNotifications();
  
  const {
    corrections,
    historicalCorrections,
    stats,
    loading: correctionsLoading,
    error: correctionsError,
    approveCorrection,
    rejectCorrection,
    requestMoreInfo,
    revertCorrection,
    bulkApproveCorrections,
    bulkRejectCorrections
  } = useTimeCorrections();

  // Filtrage des demandes en attente basé sur les données dynamiques
  const filteredRequests = corrections?.filter(request => {
    const matchesSearch = !filters?.search || 
      request?.employeeName?.toLowerCase()?.includes(filters?.search?.toLowerCase()) ||
      request?.department?.toLowerCase()?.includes(filters?.search?.toLowerCase());
    
    const matchesType = filters?.type === 'all' || request?.type === filters?.type;
    const matchesUrgency = filters?.urgency === 'all' || request?.urgency === filters?.urgency;
    const matchesDepartment = filters?.department === 'all' || request?.department?.toLowerCase() === filters?.department;
    const matchesDocuments = !filters?.hasDocuments || request?.hasDocuments;
    const matchesValidation = !filters?.requiresValidation || request?.requiresValidation;

    return matchesSearch && matchesType && matchesUrgency && matchesDepartment && 
           matchesDocuments && matchesValidation;
  }) || [];

  const pendingCount = stats?.pendingCount || 0;

  const handleRequestSelect = (request) => {
    setSelectedRequest(request);
  };

  const handleBulkSelect = (requestId, isSelected) => {
    if (isSelected) {
      setSelectedRequests(prev => [...prev, requestId]);
    } else {
      setSelectedRequests(prev => prev?.filter(id => id !== requestId));
    }
  };

  const handleSelectAll = (isSelected) => {
    if (isSelected) {
      setSelectedRequests(filteredRequests?.map(req => req?.id));
    } else {
      setSelectedRequests([]);
    }
  };

  const handleApproveRequest = async (requestId, comment) => {
    try {
      await approveCorrection(requestId, comment);
      setSelectedRequest(null);
    } catch (error) {
      console.error('Erreur lors de l\'approbation:', error);
    }
  };

  const handleRejectRequest = async (requestId, comment) => {
    try {
      await rejectCorrection(requestId, comment);
      setSelectedRequest(null);
    } catch (error) {
      console.error('Erreur lors du rejet:', error);
    }
  };

  const handleRequestInfo = async (requestId, comment) => {
    try {
      await requestMoreInfo(requestId, comment);
      setSelectedRequest(null);
    } catch (error) {
      console.error('Erreur lors de la demande d\'informations:', error);
    }
  };

  const handleBulkApprove = async (requestIds, comment) => {
    try {
      await bulkApproveCorrections(requestIds, comment);
      setSelectedRequests([]);
    } catch (error) {
      console.error('Erreur lors de l\'approbation en lot:', error);
    }
  };

  const handleBulkReject = async (requestIds, comment) => {
    try {
      await bulkRejectCorrections(requestIds, comment);
      setSelectedRequests([]);
    } catch (error) {
      console.error('Erreur lors du rejet en lot:', error);
    }
  };

  const handleRevertCorrection = async (correctionId) => {
    try {
      await revertCorrection(correctionId);
    } catch (error) {
      console.error('Erreur lors de l\'annulation:', error);
    }
  };

  const handleNotificationClick = (notification) => {
    console.log('Notification clicked:', notification);
  };

  const handleClearFilters = () => {
    setFilters({
      status: 'pending',
      search: '',
      type: 'all',
      urgency: 'all',
      department: 'all',
      startDate: '',
      endDate: '',
      hasDocuments: false,
      requiresValidation: false
    });
  };

  // Auto-select first request when filters change
  useEffect(() => {
    if (filteredRequests?.length > 0 && !selectedRequest) {
      setSelectedRequest(filteredRequests?.[0]);
    } else if (filteredRequests?.length === 0) {
      setSelectedRequest(null);
    }
  }, [filteredRequests, selectedRequest]);

  // Gestion des états de chargement et d'erreur
  if (userLoading || correctionsLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  if (userError || correctionsError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Icon name="AlertTriangle" size={48} className="mx-auto mb-4 text-error" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Erreur de chargement</h2>
          <p className="text-muted-foreground mb-4">
            {userError?.message || correctionsError?.message || 'Une erreur est survenue lors du chargement des données'}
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
        user={currentUser}
        notifications={notifications}
        onNotificationClick={handleNotificationClick}
      />
      <Sidebar
        user={currentUser}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={setIsSidebarCollapsed}
      />
      <main className={`pt-16 transition-all duration-300 ${
        isSidebarCollapsed ? 'ml-16' : 'ml-64'
      }`}>
        <div className="p-6">
          {/* Page Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-semibold text-foreground">Corrections & Approbations</h1>
                <p className="text-muted-foreground">
                  Gérez les demandes de correction de temps et maintenez la conformité des audits
                </p>
              </div>
              
              <div className="flex items-center space-x-3">
                <Button variant="outline" iconName="Download">
                  Exporter
                </Button>
                <Button variant="outline" iconName="Settings">
                  Paramètres
                </Button>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-error/10 rounded-lg flex items-center justify-center">
                    <Icon name="Clock" size={20} className="text-error" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{pendingCount}</p>
                    <p className="text-sm text-muted-foreground">En attente</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-success/10 rounded-lg flex items-center justify-center">
                    <Icon name="CheckCircle" size={20} className="text-success" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{stats?.approvedToday || 0}</p>
                    <p className="text-sm text-muted-foreground">Approuvées aujourd'hui</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center">
                    <Icon name="AlertTriangle" size={20} className="text-warning" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{stats?.urgentCount || 0}</p>
                    <p className="text-sm text-muted-foreground">Urgentes</p>
                  </div>
                </div>
              </div>
              
              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Icon name="TrendingUp" size={20} className="text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-semibold text-foreground">{stats?.approvalRate ? `${Math.round(stats.approvalRate)}%` : '0%'}</p>
                    <p className="text-sm text-muted-foreground">Taux d'approbation</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex space-x-1 bg-muted p-1 rounded-lg w-fit">
              <button
                onClick={() => setActiveTab('pending')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-micro ${
                  activeTab === 'pending' ?'bg-card text-foreground shadow-soft' :'text-muted-foreground hover:text-foreground'
                }`}
              >
                Demandes en attente ({pendingCount})
              </button>
              <button
                onClick={() => setActiveTab('historical')}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-micro ${
                  activeTab === 'historical' ?'bg-card text-foreground shadow-soft' :'text-muted-foreground hover:text-foreground'
                }`}
              >
                Historique
              </button>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'pending' ? (
            <>
              {/* Filters */}
              <CorrectionFilters
                filters={filters}
                onFiltersChange={setFilters}
                onClearFilters={handleClearFilters}
                pendingCount={pendingCount}
                className="mb-6"
              />

              {/* Main Content */}
              <div className="grid grid-cols-12 gap-6">
                {/* Left Panel - Request List */}
                <div className="col-span-12 lg:col-span-4 space-y-4">
                  {/* Bulk Selection Header */}
                  {filteredRequests?.length > 0 && (
                    <div className="bg-card border border-border rounded-lg p-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Checkbox
                            checked={selectedRequests?.length === filteredRequests?.length}
                            indeterminate={selectedRequests?.length > 0 && selectedRequests?.length < filteredRequests?.length}
                            onChange={(e) => handleSelectAll(e?.target?.checked)}
                          />
                          <span className="text-sm font-medium text-foreground">
                            {selectedRequests?.length > 0 
                              ? `${selectedRequests?.length} sélectionnée${selectedRequests?.length > 1 ? 's' : ''}`
                              : 'Tout sélectionner'
                            }
                          </span>
                        </div>
                        
                        {selectedRequests?.length > 0 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            iconName="X"
                            onClick={() => setSelectedRequests([])}
                          >
                            Effacer
                          </Button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Request Cards */}
                  <div className="space-y-3 max-h-[calc(100vh-400px)] overflow-y-auto">
                    {filteredRequests?.length === 0 ? (
                      <div className="bg-card border border-border rounded-lg p-8 text-center">
                        <Icon name="FileText" size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
                        <h3 className="text-lg font-medium text-foreground mb-2">Aucune demande trouvée</h3>
                        <p className="text-muted-foreground">
                          Aucune demande ne correspond à vos critères de recherche
                        </p>
                      </div>
                    ) : (
                      filteredRequests?.map((request) => (
                        <div key={request?.id} className="relative">
                          <div className="absolute top-4 left-4 z-10">
                            <Checkbox
                              checked={selectedRequests?.includes(request?.id)}
                              onChange={(e) => handleBulkSelect(request?.id, e?.target?.checked)}
                              onClick={(e) => e?.stopPropagation()}
                            />
                          </div>
                          <CorrectionRequestCard
                            request={request}
                            isSelected={selectedRequest?.id === request?.id}
                            onClick={() => handleRequestSelect(request)}
                            className="pl-12"
                          />
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Right Panel - Request Details */}
                <div className="col-span-12 lg:col-span-8">
                  <CorrectionDetailPanel
                    request={selectedRequest}
                    onApprove={handleApproveRequest}
                    onReject={handleRejectRequest}
                    onRequestInfo={handleRequestInfo}
                  />
                </div>
              </div>

              {/* Bulk Actions Panel */}
              <BulkActionsPanel
                selectedRequests={selectedRequests?.map(id => 
                  filteredRequests?.find(req => req?.id === id)
                )?.filter(Boolean)}
                onBulkApprove={handleBulkApprove}
                onBulkReject={handleBulkReject}
                onClearSelection={() => setSelectedRequests([])}
              />
            </>
          ) : (
            /* Historical Tab */
            (<HistoricalCorrectionsTab
              historicalCorrections={historicalCorrections || []}
              onRevertCorrection={handleRevertCorrection}
            />)
          )}
        </div>
      </main>
    </div>
  );
};

export default TimeCorrectionsApprovals;