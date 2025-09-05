import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useDepartments } from '../../hooks/useDepartments';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import Header from '../../components/ui/Header';
import Sidebar from '../../components/ui/Sidebar';
import DepartmentModal from '../../components/modals/DepartmentModal';

const DepartmentManagement = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  
  const {
    departments,
    loading,
    error,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    toggleDepartmentStatus,
    refreshDepartments
  } = useDepartments();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // Redirect if not authenticated or not admin/manager
  React.useEffect(() => {
    if (!authLoading && (!user || !['admin', 'manager'].includes(profile?.role))) {
      navigate('/employee-dashboard');
    }
  }, [user, profile, authLoading, navigate]);

  // Filter departments
  const filteredDepartments = departments.filter(dept => {
    const matchesSearch = dept.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         dept.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && dept.is_active) ||
                         (statusFilter === 'inactive' && !dept.is_active);
    
    return matchesSearch && matchesStatus;
  });

  const handleCreateDepartment = () => {
    setSelectedDepartment(null);
    setIsModalOpen(true);
  };

  const handleEditDepartment = (department) => {
    setSelectedDepartment(department);
    setIsModalOpen(true);
  };

  const handleSaveDepartment = async (departmentData) => {
    setActionLoading(true);
    try {
      if (selectedDepartment) {
        await updateDepartment(selectedDepartment.id, departmentData);
      } else {
        await createDepartment(departmentData);
      }
      setIsModalOpen(false);
    } catch (error) {
      console.error('Error saving department:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleStatus = async (department) => {
    const action = department.is_active ? 'désactiver' : 'activer';
    if (window.confirm(`Êtes-vous sûr de vouloir ${action} le département "${department.name}" ?`)) {
      setActionLoading(true);
      try {
        await toggleDepartmentStatus(department.id);
      } catch (error) {
        console.error('Error toggling department status:', error);
      } finally {
        setActionLoading(false);
      }
    }
  };

  const handleDeleteDepartment = async (department) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le département "${department.name}" ? Cette action est irréversible.`)) {
      setActionLoading(true);
      try {
        await deleteDepartment(department.id);
      } catch (error) {
        console.error('Error deleting department:', error);
      } finally {
        setActionLoading(false);
      }
    }
  };

  // Loading state
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <LoadingSpinner 
            fullScreen 
            text="Chargement des départements..." 
            size="lg" 
          />
        </main>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <EmptyState
            icon="AlertTriangle"
            title="Erreur de chargement"
            description={error}
            action={{
              label: 'Réessayer',
              onClick: refreshDepartments,
              icon: 'RefreshCw',
              variant: 'default'
            }}
            className="min-h-[60vh]"
          />
        </main>
      </div>
    );
  }

  const statusOptions = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'active', label: 'Actifs' },
    { value: 'inactive', label: 'Inactifs' }
  ];

  const DepartmentCard = ({ department }) => (
    <div className="bg-card border border-border rounded-lg p-6 hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-2">
            <h3 className="text-lg font-semibold text-foreground">{department.name}</h3>
            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
              department.is_active 
                ? 'bg-success/10 text-success' 
                : 'bg-muted text-muted-foreground'
            }`}>
              {department.is_active ? 'Actif' : 'Inactif'}
            </span>
          </div>
          
          {department.description && (
            <p className="text-muted-foreground text-sm mb-3 line-clamp-2">
              {department.description}
            </p>
          )}
          
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <Icon name="Users" size={14} />
              <span>{department.employeeCount} employés</span>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name="Building" size={14} />
              <span>{department.workspaceCount} espaces</span>
            </div>
            {department.managerName && (
              <div className="flex items-center space-x-1">
                <Icon name="UserCheck" size={14} />
                <span>{department.managerName}</span>
              </div>
            )}
          </div>
        </div>
        
        <div className="flex items-center space-x-2 ml-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleEditDepartment(department)}
            iconName="Edit"
            disabled={actionLoading}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleToggleStatus(department)}
            iconName={department.is_active ? 'Eye' : 'EyeOff'}
            disabled={actionLoading}
          />
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleDeleteDepartment(department)}
            iconName="Trash2"
            disabled={actionLoading || department.employeeCount > 0 || department.workspaceCount > 0}
            className="text-error hover:text-error hover:bg-error/10"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header user={user} notifications={[]} onNotificationClick={() => {}} />
      <Sidebar
        user={user}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={setIsSidebarCollapsed}
      />
      
      <main className={`pt-16 transition-all duration-300 ${
        isSidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'
      }`}>
        <div className="p-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-3xl font-semibold text-foreground">Gestion des départements</h1>
                <p className="text-muted-foreground mt-1">
                  Gérez les départements de votre entreprise et leurs responsables
                </p>
              </div>
              
              <Button
                onClick={handleCreateDepartment}
                iconName="Plus"
                iconPosition="left"
                disabled={actionLoading}
              >
                Créer un département
              </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center space-y-3 sm:space-y-0 sm:space-x-4">
              <Input
                type="search"
                placeholder="Rechercher un département..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="sm:max-w-xs"
              />
              
              <Select
                placeholder="Statut"
                options={statusOptions}
                value={statusFilter}
                onChange={setStatusFilter}
                className="sm:max-w-xs"
              />

              <Button
                variant="outline"
                size="sm"
                onClick={refreshDepartments}
                iconName="RefreshCw"
                disabled={loading}
              >
                Actualiser
              </Button>
            </div>
          </div>

          {/* Statistics */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                  <Icon name="Building2" size={20} className="text-primary" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-foreground">{departments.length}</p>
                  <p className="text-sm text-muted-foreground">Total départements</p>
                </div>
              </div>
            </div>
            
            <div className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-success/10 rounded-lg flex items-center justify-center">
                  <Icon name="CheckCircle" size={20} className="text-success" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-foreground">
                    {departments.filter(d => d.is_active).length}
                  </p>
                  <p className="text-sm text-muted-foreground">Actifs</p>
                </div>
              </div>
            </div>
            
            <div className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
                  <Icon name="Users" size={20} className="text-accent" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-foreground">
                    {departments.reduce((sum, dept) => sum + dept.employeeCount, 0)}
                  </p>
                  <p className="text-sm text-muted-foreground">Total employés</p>
                </div>
              </div>
            </div>
            
            <div className="bg-card border border-border rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center">
                  <Icon name="MapPin" size={20} className="text-warning" />
                </div>
                <div>
                  <p className="text-2xl font-semibold text-foreground">
                    {departments.reduce((sum, dept) => sum + dept.workspaceCount, 0)}
                  </p>
                  <p className="text-sm text-muted-foreground">Total espaces</p>
                </div>
              </div>
            </div>
          </div>

          {/* Results */}
          <div className="mb-6">
            <h2 className="text-xl font-semibold text-foreground mb-4">
              Départements ({filteredDepartments.length})
            </h2>
          </div>

          {/* Departments List */}
          {filteredDepartments.length === 0 ? (
            <EmptyState
              icon="Building2"
              title="Aucun département trouvé"
              description={
                searchQuery || statusFilter !== 'all'
                  ? "Aucun département ne correspond à vos critères de recherche."
                  : "Commencez par créer votre premier département."
              }
              action={
                !searchQuery && statusFilter === 'all'
                  ? {
                      label: 'Créer un département',
                      onClick: handleCreateDepartment,
                      icon: 'Plus',
                      variant: 'default'
                    }
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredDepartments.map((department) => (
                <DepartmentCard key={department.id} department={department} />
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Department Modal */}
      <DepartmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveDepartment}
        department={selectedDepartment}
        isLoading={actionLoading}
      />
    </div>
  );
};

export default DepartmentManagement;
