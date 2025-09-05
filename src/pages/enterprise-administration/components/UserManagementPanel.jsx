import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';

// Import du hook pour les départements
import { useDepartments } from '../../../hooks/useDepartments';

const UserManagementPanel = ({ 
  employees = [], // Données dynamiques des employés
  onUserAction = () => {},
  onBulkImport = () => {},
  isLoading = false 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState('all');
  const [selectedRole, setSelectedRole] = useState('all');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showBulkImport, setShowBulkImport] = useState(false);

  // Hook pour les départements dynamiques
  const { departments, loading: departmentsLoading, error: departmentsError } = useDepartments();

  // Transformation des données employés vers le format utilisateur si nécessaire
  const users = employees || [];

  const roleOptions = [
    { value: "all", label: "Tous les rôles" },
    { value: "employee", label: "Employé" },
    { value: "supervisor", label: "Superviseur" },
    { value: "admin", label: "Administrateur" }
  ];

  // Options de filtrage des départements basées sur les données dynamiques
  const departmentFilterOptions = [
    { value: "all", label: "Tous les départements" },
    ...(departments?.map(dept => ({ 
      value: dept.name?.toLowerCase(), 
      label: dept.name 
    })) || [])
  ];

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'employee',
    department: '',
    temporaryPassword: '',
    sendWelcomeEmail: true
  });

  // Filtrage des utilisateurs basé sur les données dynamiques
  const filteredUsers = users?.filter(user => {
    const matchesSearch = user?.name?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                         user?.email?.toLowerCase()?.includes(searchTerm?.toLowerCase());
    const matchesDepartment = selectedDepartment === 'all' || 
                             user?.department?.toLowerCase() === selectedDepartment ||
                             user?.departmentName?.toLowerCase() === selectedDepartment;
    const matchesRole = selectedRole === 'all' || user?.role === selectedRole;
    
    return matchesSearch && matchesDepartment && matchesRole;
  }) || [];

  const handleUserSelect = (userId) => {
    setSelectedUsers(prev => 
      prev?.includes(userId) 
        ? prev?.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSelectAll = () => {
    if (selectedUsers?.length === filteredUsers?.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(filteredUsers?.map(user => user?.id));
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin': return 'text-error';
      case 'supervisor': return 'text-warning';
      case 'employee': return 'text-primary';
      default: return 'text-muted-foreground';
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin': return 'Admin';
      case 'supervisor': return 'Superviseur';
      case 'employee': return 'Employé';
      default: return role;
    }
  };

  const getStatusColor = (status) => {
    return status === 'active' ? 'text-success' : 'text-muted-foreground';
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

  const handleCreateUser = () => {
    onUserAction('create', newUser);
    setNewUser({
      name: '',
      email: '',
      role: 'employee',
      department: '',
      temporaryPassword: '',
      sendWelcomeEmail: true
    });
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Gestion des utilisateurs</h3>
          <p className="text-sm text-muted-foreground">
            {users?.length || 0} utilisateurs • {users?.filter(u => u?.isActive || u?.status === 'active')?.length || 0} actifs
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
            onClick={() => setShowCreateForm(true)}
          >
            Nouvel utilisateur
          </Button>
        </div>
      </div>
      {/* Filters */}
      <div className="bg-card border border-border rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            type="search"
            placeholder="Rechercher par nom ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e?.target?.value)}
          />
          
          <Select
            placeholder="Filtrer par département"
            options={departmentFilterOptions}
            value={selectedDepartment}
            onChange={setSelectedDepartment}
          />
          
          <Select
            placeholder="Filtrer par rôle"
            options={roleOptions}
            value={selectedRole}
            onChange={setSelectedRole}
          />
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              iconName="Filter"
              disabled={selectedUsers?.length === 0}
            >
              Actions groupées ({selectedUsers?.length})
            </Button>
          </div>
        </div>
      </div>
      {/* Users Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="text-left p-4">
                  <Checkbox
                    checked={selectedUsers?.length === filteredUsers?.length && filteredUsers?.length > 0}
                    onChange={handleSelectAll}
                    indeterminate={selectedUsers?.length > 0 && selectedUsers?.length < filteredUsers?.length}
                  />
                </th>
                <th className="text-left p-4 font-medium text-foreground">Utilisateur</th>
                <th className="text-left p-4 font-medium text-foreground">Rôle</th>
                <th className="text-left p-4 font-medium text-foreground">Département</th>
                <th className="text-left p-4 font-medium text-foreground">Statut</th>
                <th className="text-left p-4 font-medium text-foreground">Dernière connexion</th>
                <th className="text-left p-4 font-medium text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredUsers?.length === 0 ? (
                <tr>
                  <td colSpan="7" className="p-8 text-center">
                    <div className="flex flex-col items-center space-y-3">
                      <Icon name="Users" size={48} className="text-muted-foreground opacity-50" />
                      <div>
                        <h3 className="text-lg font-medium text-foreground mb-1">Aucun utilisateur trouvé</h3>
                        <p className="text-sm text-muted-foreground">
                          {searchTerm || selectedDepartment !== 'all' || selectedRole !== 'all'
                            ? 'Aucun utilisateur ne correspond à vos critères de recherche'
                            : 'Aucun utilisateur enregistré dans le système'
                          }
                        </p>
                      </div>
                      {(!searchTerm && selectedDepartment === 'all' && selectedRole === 'all') && (
                        <Button
                          iconName="Plus"
                          iconPosition="left"
                          onClick={() => setShowCreateForm(true)}
                        >
                          Créer le premier utilisateur
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredUsers?.map((user) => (
                  <tr key={user?.id} className="hover:bg-muted/50 transition-micro">
                    <td className="p-4">
                      <Checkbox
                        checked={selectedUsers?.includes(user?.id)}
                        onChange={() => handleUserSelect(user?.id)}
                      />
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary rounded-full flex items-center justify-center">
                          <span className="text-sm font-medium text-primary-foreground">
                            {user?.name?.charAt(0)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{user?.name}</p>
                          <p className="text-sm text-muted-foreground">{user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`text-sm font-medium ${getRoleColor(user?.role)}`}>
                        {getRoleBadge(user?.role)}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-foreground">{user?.department || user?.departmentName}</span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${(user?.isActive || user?.status === 'active') ? 'bg-success' : 'bg-muted-foreground'}`} />
                        <span className={`text-sm ${getStatusColor(user?.isActive || user?.status === 'active' ? 'active' : 'inactive')}`}>
                          {(user?.isActive || user?.status === 'active') ? 'Actif' : 'Inactif'}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-muted-foreground">
                        {user?.lastLogin ? formatDate(user?.lastLogin) : 'Jamais connecté'}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onUserAction('edit', user)}
                        >
                          <Icon name="Edit" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onUserAction('resetPassword', user)}
                        >
                          <Icon name="Key" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onUserAction('delete', user)}
                        >
                          <Icon name="Trash2" size={16} className="text-destructive" />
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
      {/* Create User Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
          <div className="bg-popover border border-border rounded-lg shadow-soft-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-popover-foreground">Créer un utilisateur</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowCreateForm(false)}
                >
                  <Icon name="X" size={20} />
                </Button>
              </div>

              <div className="space-y-4">
                <Input
                  label="Nom complet"
                  type="text"
                  value={newUser?.name}
                  onChange={(e) => setNewUser(prev => ({ ...prev, name: e?.target?.value }))}
                  required
                  placeholder="Prénom Nom"
                />

                <Input
                  label="Adresse email"
                  type="email"
                  value={newUser?.email}
                  onChange={(e) => setNewUser(prev => ({ ...prev, email: e?.target?.value }))}
                  required
                  placeholder="utilisateur@artbeau.fr"
                />

                <Select
                  label="Rôle"
                  options={roleOptions?.filter(r => r?.value !== 'all')}
                  value={newUser?.role}
                  onChange={(value) => setNewUser(prev => ({ ...prev, role: value }))}
                  required
                />

                <Select
                  label="Département"
                  options={departments?.map(dept => ({ 
                    value: dept.name?.toLowerCase(), 
                    label: dept.name 
                  })) || []}
                  value={newUser?.department}
                  onChange={(value) => setNewUser(prev => ({ ...prev, department: value }))}
                  required
                />

                <Input
                  label="Mot de passe temporaire"
                  type="password"
                  value={newUser?.temporaryPassword}
                  onChange={(e) => setNewUser(prev => ({ ...prev, temporaryPassword: e?.target?.value }))}
                  description="L'utilisateur devra le changer à la première connexion"
                />

                <Checkbox
                  label="Envoyer un email de bienvenue"
                  checked={newUser?.sendWelcomeEmail}
                  onChange={(e) => setNewUser(prev => ({ ...prev, sendWelcomeEmail: e?.target?.checked }))}
                />
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => setShowCreateForm(false)}
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleCreateUser}
                  loading={isLoading}
                  iconName="Plus"
                  iconPosition="left"
                >
                  Créer l'utilisateur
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
                <h3 className="text-lg font-semibold text-popover-foreground">Import en masse</h3>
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
                    nom,email,role,departement
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Exemple: Marie Dubois,marie.dubois@artbeau.fr,employee,production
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

export default UserManagementPanel;