import React, { useState } from 'react';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import { Checkbox } from '../../components/ui/Checkbox';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { useDepartments } from '../../hooks/useDepartments';

const DepartmentManagementPanel = ({ 
  onDepartmentAction = () => {},
  onBulkImport = () => {},
  isLoading = false 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedDepartments, setSelectedDepartments] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);

  // Hook pour les départements dynamiques
  const { 
    departments, 
    loading: departmentsLoading, 
    error: departmentsError,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    toggleDepartmentStatus
  } = useDepartments();

  // États pour la création/modification
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  const statusOptions = [
    { value: "all", label: "Tous les statuts" },
    { value: "active", label: "Actifs" },
    { value: "inactive", label: "Inactifs" }
  ];

  const [newDepartment, setNewDepartment] = useState({
    name: '',
    description: '',
    managerId: '',
    isActive: true
  });

  // Filtrage des départements
  const filteredDepartments = departments?.filter(department => {
    const matchesSearch = department?.name?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                         department?.description?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                         department?.managerName?.toLowerCase()?.includes(searchTerm?.toLowerCase());
    const matchesStatus = selectedStatus === 'all' || 
                         (selectedStatus === 'active' && department?.is_active) ||
                         (selectedStatus === 'inactive' && !department?.is_active);
    
    return matchesSearch && matchesStatus;
  }) || [];

  const handleDepartmentSelect = (departmentId) => {
    setSelectedDepartments(prev => 
      prev?.includes(departmentId) 
        ? prev?.filter(id => id !== departmentId)
        : [...prev, departmentId]
    );
  };

  const handleSelectAll = () => {
    if (selectedDepartments?.length === filteredDepartments?.length) {
      setSelectedDepartments([]);
    } else {
      setSelectedDepartments(filteredDepartments?.map(dept => dept?.id));
    }
  };

  const getStatusColor = (isActive) => {
    return isActive ? 'text-success' : 'text-muted-foreground';
  };

  const getStatusBadge = (isActive) => {
    return isActive ? 'Actif' : 'Inactif';
  };

  const formatDate = (dateString) => {
    return new Date(dateString)?.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleCreateDepartment = async () => {
    setActionLoading(true);
    try {
      if (editingDepartment) {
        await updateDepartment(editingDepartment.id, newDepartment);
        onDepartmentAction('update', { ...editingDepartment, ...newDepartment });
      } else {
        const createdDepartment = await createDepartment(newDepartment);
        onDepartmentAction('create', createdDepartment);
      }
      
      setNewDepartment({
        name: '',
        description: '',
        managerId: '',
        isActive: true
      });
      setEditingDepartment(null);
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error saving department:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditDepartment = (department) => {
    setEditingDepartment(department);
    setNewDepartment({
      name: department.name || '',
      description: department.description || '',
      managerId: department.manager_id || '',
      isActive: department.is_active ?? true
    });
    setShowCreateForm(true);
  };

  const handleToggleStatus = async (department) => {
    setActionLoading(true);
    try {
      await toggleDepartmentStatus(department.id);
      onDepartmentAction('toggle', department);
    } catch (error) {
      console.error('Error toggling department status:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteDepartment = async (department) => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le département "${department.name}" ?`)) {
      setActionLoading(true);
      try {
        await deleteDepartment(department.id);
        onDepartmentAction('delete', department);
      } catch (error) {
        console.error('Error deleting department:', error);
      } finally {
        setActionLoading(false);
      }
    }
  };

  const handleBulkAction = (action) => {
    const selectedDepts = filteredDepartments?.filter(dept => 
      selectedDepartments?.includes(dept?.id)
    );
    onDepartmentAction(action, selectedDepts);
  };

  if (departmentsLoading && !departments?.length) {
    return (
      <div className="flex items-center justify-center p-12">
        <LoadingSpinner size="lg" text="Chargement des départements..." />
      </div>
    );
  }

  if (departmentsError) {
    return (
      <div className="flex flex-col items-center justify-center p-12 space-y-4">
        <Icon name="AlertTriangle" size={48} className="text-error" />
        <div className="text-center">
          <h3 className="text-lg font-medium text-foreground mb-1">Erreur de chargement</h3>
          <p className="text-sm text-muted-foreground">{departmentsError}</p>
        </div>
        <Button onClick={() => window.location.reload()}>
          Réessayer
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Gestion des départements</h3>
          <p className="text-sm text-muted-foreground">
            {departments?.length || 0} départements • {departments?.filter(d => d?.is_active)?.length || 0} actifs
          </p>
        </div>
        
        <div className="flex space-x-2">
          <Button
            variant="outline"
            iconName="Upload"
            iconPosition="left"
            onClick={() => setShowBulkImport(true)}
          >
            Import CSV
          </Button>
          <Button
            iconName="Plus"
            iconPosition="left"
            onClick={() => {
              setEditingDepartment(null);
              setNewDepartment({
                name: '',
                description: '',
                managerId: '',
                isActive: true
              });
              setShowCreateForm(true);
            }}
          >
            Nouveau département
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            type="search"
            placeholder="Rechercher par nom, description ou responsable..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e?.target?.value)}
          />
          
          <Select
            placeholder="Filtrer par statut"
            options={statusOptions}
            value={selectedStatus}
            onChange={setSelectedStatus}
          />
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              iconName="Settings"
              disabled={selectedDepartments?.length === 0}
              onClick={() => handleBulkAction('bulk')}
            >
              Actions groupées ({selectedDepartments?.length})
            </Button>
          </div>
        </div>
      </div>

      {/* Departments Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="text-left p-4">
                  <Checkbox
                    checked={selectedDepartments?.length === filteredDepartments?.length && filteredDepartments?.length > 0}
                    onChange={handleSelectAll}
                    indeterminate={selectedDepartments?.length > 0 && selectedDepartments?.length < filteredDepartments?.length}
                  />
                </th>
                <th className="text-left p-4 font-medium text-foreground">Département</th>
                <th className="text-left p-4 font-medium text-foreground">Responsable</th>
                <th className="text-left p-4 font-medium text-foreground">Employés</th>
                <th className="text-left p-4 font-medium text-foreground">Espaces</th>
                <th className="text-left p-4 font-medium text-foreground">Statut</th>
                <th className="text-left p-4 font-medium text-foreground">Date création</th>
                <th className="text-left p-4 font-medium text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredDepartments?.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center">
                    <div className="flex flex-col items-center space-y-3">
                      <Icon name="Building2" size={48} className="text-muted-foreground opacity-50" />
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">Aucun département trouvé</h3>
                        <p className="text-sm text-muted-foreground">
                          {searchTerm || selectedStatus !== 'all'
                            ? 'Aucun département ne correspond à vos critères de recherche'
                            : 'Aucun département créé dans le système'
                          }
                        </p>
                      </div>
                      {(!searchTerm && selectedStatus === 'all') && (
                        <Button
                          iconName="Plus"
                          iconPosition="left"
                          onClick={() => {
                            setEditingDepartment(null);
                            setNewDepartment({
                              name: '',
                              description: '',
                              managerId: '',
                              isActive: true
                            });
                            setShowCreateForm(true);
                          }}
                        >
                          Créer le premier département
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredDepartments?.map((department) => (
                  <tr key={department?.id} className="hover:bg-muted/50 transition-micro">
                    <td className="p-4">
                      <Checkbox
                        checked={selectedDepartments?.includes(department?.id)}
                        onChange={() => handleDepartmentSelect(department?.id)}
                      />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <Icon name="Building2" size={18} className="text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{department?.name}</p>
                          {department?.description && (
                            <p className="text-sm text-muted-foreground line-clamp-1">
                              {department?.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-foreground">
                        {department?.managerName || 'Non assigné'}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1">
                        <Icon name="Users" size={14} className="text-muted-foreground" />
                        <span className="text-sm text-foreground">
                          {department?.employeeCount || 0}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1">
                        <Icon name="MapPin" size={14} className="text-muted-foreground" />
                        <span className="text-sm text-foreground">
                          {department?.workspaceCount || 0}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${department?.is_active ? 'bg-success' : 'bg-muted-foreground'}`} />
                        <span className={`text-sm ${getStatusColor(department?.is_active)}`}>
                          {getStatusBadge(department?.is_active)}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-muted-foreground">
                        {department?.created_at ? formatDate(department?.created_at) : '-'}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditDepartment(department)}
                          disabled={actionLoading}
                        >
                          <Icon name="Edit" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleToggleStatus(department)}
                          disabled={actionLoading}
                        >
                          <Icon name={department?.is_active ? "EyeOff" : "Eye"} size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteDepartment(department)}
                          disabled={actionLoading || department?.employeeCount > 0}
                          className="text-destructive hover:text-destructive"
                        >
                          <Icon name="Trash2" size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Department Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
          <div className="bg-popover border border-border rounded-lg shadow-soft-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-popover-foreground">
                  {editingDepartment ? 'Modifier le département' : 'Créer un département'}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingDepartment(null);
                  }}
                >
                  <Icon name="X" size={20} />
                </Button>
              </div>

              <div className="space-y-4">
                <Input
                  label="Nom du département"
                  type="text"
                  value={newDepartment?.name}
                  onChange={(e) => setNewDepartment(prev => ({ ...prev, name: e?.target?.value }))}
                  required
                  placeholder="Ex: Ressources Humaines"
                />

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Description</label>
                  <textarea
                    className="w-full px-3 py-2 text-sm bg-background border border-border rounded-md focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
                    rows={3}
                    value={newDepartment?.description}
                    onChange={(e) => setNewDepartment(prev => ({ ...prev, description: e?.target?.value }))}
                    placeholder="Description du département et de ses responsabilités..."
                  />
                </div>

                {/* Temporairement désactivé jusqu'à ce que les relations soient configurées */}
                {/*
                <Select
                  label="Responsable du département"
                  options={[
                    { value: '', label: 'Aucun responsable assigné' }
                  ]}
                  value={newDepartment?.managerId}
                  onChange={(value) => setNewDepartment(prev => ({ ...prev, managerId: value }))}
                />
                */}

                {/* Temporairement désactivé - les départements sont actifs par défaut */}
                {/*
                <div className="flex items-center space-x-2">
                  <Checkbox
                    label="Département actif"
                    checked={newDepartment?.isActive}
                    onChange={(checked) => setNewDepartment(prev => ({ ...prev, isActive: checked }))}
                  />
                </div>
                */}
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingDepartment(null);
                  }}
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleCreateDepartment}
                  loading={actionLoading}
                  iconName={editingDepartment ? "Save" : "Plus"}
                  iconPosition="left"
                >
                  {editingDepartment ? 'Sauvegarder' : 'Créer le département'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Import Modal */}
      {showBulkImport && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
          <div className="bg-popover border border-border rounded-lg shadow-soft-xl max-w-lg w-full">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-popover-foreground">Import de départements</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowBulkImport(false)}
                >
                  <Icon name="X" size={20} />
                </Button>
              </div>

              <div className="space-y-4">
                <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
                  <Icon name="Upload" size={32} className="mx-auto mb-4 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mb-2">
                    Glissez-déposez votre fichier CSV ou cliquez pour sélectionner
                  </p>
                  <Button variant="outline" size="sm">
                    Choisir un fichier
                  </Button>
                </div>

                <div className="bg-muted/50 rounded-lg p-4">
                  <h4 className="font-medium text-foreground mb-2">Format CSV requis:</h4>
                  <p className="text-sm text-muted-foreground mb-2">
                    nom,description,responsable,statut
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Exemple: Ressources Humaines,Gestion du personnel,jean.dupont@artbeau.fr,actif
                  </p>
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => setShowBulkImport(false)}
                >
                  Annuler
                </Button>
                <Button
                  onClick={() => onBulkImport()}
                  iconName="Upload"
                  iconPosition="left"
                >
                  Importer
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DepartmentManagementPanel;
