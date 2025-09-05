import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';

// Import des hooks dynamiques
import { useEmployees } from '../../../hooks/useEmployees';
import { useDepartments } from '../../../hooks/useDepartments';

const UserTrainingPanel = ({ 
  trainingSessions = [], // Données dynamiques des sessions de formation
  onTrainingAction = () => {},
  onCreateSession = () => {},
  onAssignTraining = () => {},
  isLoading = false 
}) => {
  const [activeTab, setActiveTab] = useState('sessions');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [showCreateSession, setShowCreateSession] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Hooks dynamiques pour les employés et départements
  const { employees, loading: employeesLoading, error: employeesError } = useEmployees();
  const { departments, loading: departmentsLoading, error: departmentsError } = useDepartments();

  // Filtrer les nouveaux utilisateurs (employés récents nécessitant une formation)
  const newUsers = employees?.filter(employee => {
    // Logique pour identifier les nouveaux employés (ex: créés dans les 30 derniers jours)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const createdAt = new Date(employee.createdAt || employee.hireDate || employee.startDate);
    return createdAt >= thirtyDaysAgo;
  }) || [];

  const [newSession, setNewSession] = useState({
    title: '',
    description: '',
    type: 'onboarding',
    duration: 30,
    modules: [],
    autoAssign: true,
    roles: ['employee'],
    departments: []
  });

  const sessionTypes = [
    { value: 'onboarding', label: 'Formation d\'accueil' },
    { value: 'advanced', label: 'Formation avancée' },
    { value: 'supervisor', label: 'Formation superviseur' },
    { value: 'refresher', label: 'Formation de rappel' }
  ];

  const roleOptions = [
    { value: 'employee', label: 'Employé' },
    { value: 'supervisor', label: 'Superviseur' },
    { value: 'admin', label: 'Administrateur' }
  ];

  // Options de départements basées sur les données dynamiques
  const departmentOptions = departments?.map(dept => ({
    value: dept.name?.toLowerCase(),
    label: dept.name
  })) || [];

  const availableModules = [
    'Scan QR',
    'Gestion temps', 
    'Corrections',
    'Rapports',
    'Navigation',
    'Transferts',
    'Sessions',
    'Validation',
    'Gestion équipe'
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'text-success';
      case 'in_progress': return 'text-warning';
      case 'not_started': return 'text-muted-foreground';
      case 'active': return 'text-success';
      case 'draft': return 'text-muted-foreground';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'completed': return 'Terminé';
      case 'in_progress': return 'En cours';
      case 'not_started': return 'Non démarré';
      case 'active': return 'Actif';
      case 'draft': return 'Brouillon';
      default: return status;
    }
  };

  const getTypeColor = (type) => {
    switch (type) {
      case 'onboarding': return 'bg-primary text-primary-foreground';
      case 'advanced': return 'bg-accent text-accent-foreground';
      case 'supervisor': return 'bg-warning text-warning-foreground';
      case 'refresher': return 'bg-muted text-muted-foreground';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  const handleCreateSession = () => {
    onCreateSession(newSession);
    setNewSession({
      title: '',
      description: '',
      type: 'onboarding',
      duration: 30,
      modules: [],
      autoAssign: true,
      roles: ['employee'],
      departments: []
    });
    setShowCreateSession(false);
  };

  const handleUserSelect = (userId) => {
    setSelectedUsers(prev => 
      prev?.includes(userId) 
        ? prev?.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const filteredUsers = newUsers?.filter(user =>
    user?.name?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
    user?.email?.toLowerCase()?.includes(searchTerm?.toLowerCase())
  );

  const renderSessionsTab = () => (
    <div className="space-y-6">
      {/* Sessions Header */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Sessions de formation</h3>
          <p className="text-sm text-muted-foreground">
            {trainingSessions?.length} sessions • {trainingSessions?.filter(s => s?.status === 'active')?.length} actives
          </p>
        </div>
        <Button
          iconName="Plus"
          iconPosition="left"
          onClick={() => setShowCreateSession(true)}
        >
          Nouvelle session
        </Button>
      </div>

      {/* Sessions Grid */}
      <div className="grid gap-4">
        {trainingSessions?.length === 0 ? (
          <div className="bg-card border border-border rounded-lg p-8 text-center">
            <div className="flex flex-col items-center space-y-4">
              <Icon name="BookOpen" size={48} className="text-muted-foreground opacity-50" />
              <div>
                <h3 className="text-lg font-medium text-foreground mb-2">Aucune session de formation</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Commencez par créer votre première session de formation pour vos employés
                </p>
                <Button
                  iconName="Plus"
                  iconPosition="left"
                  onClick={() => setShowCreateSession(true)}
                >
                  Créer une session
                </Button>
              </div>
            </div>
          </div>
        ) : (
          trainingSessions?.map((session) => (
            <div key={session?.id} className="bg-card border border-border rounded-lg p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h4 className="text-lg font-medium text-foreground">{session?.title}</h4>
                    <span className={`px-2 py-1 rounded-md text-xs font-medium ${getTypeColor(session?.type)}`}>
                      {sessionTypes?.find(t => t?.value === session?.type)?.label}
                    </span>
                    <span className={`text-sm font-medium ${getStatusColor(session?.status)}`}>
                      {getStatusBadge(session?.status)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mb-3">{session?.description}</p>
                  
                  <div className="flex items-center space-x-6 text-sm">
                    <div className="flex items-center space-x-2">
                      <Icon name="Clock" size={16} className="text-muted-foreground" />
                      <span className="text-muted-foreground">{session?.duration} minutes</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Icon name="Users" size={16} className="text-muted-foreground" />
                      <span className="text-foreground">{session?.completedBy || 0}/{session?.totalAssigned || 0}</span>
                      <span className="text-muted-foreground">participants</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Icon name="BookOpen" size={16} className="text-muted-foreground" />
                      <span className="text-muted-foreground">{session?.modules?.length || 0} modules</span>
                    </div>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Button
                    variant="outline"
                    size="sm"
                    iconName="Edit"
                    onClick={() => onTrainingAction('edit', session)}
                  >
                    Modifier
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    iconName="Users"
                    onClick={() => onTrainingAction('assign', session)}
                  >
                    Assigner
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    iconName="BarChart3"
                    onClick={() => onTrainingAction('stats', session)}
                  >
                    Statistiques
                  </Button>
                </div>
              </div>
              
              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-muted-foreground">Progression</span>
                  <span className="text-foreground">
                    {session?.totalAssigned > 0 ? Math.round(((session?.completedBy || 0) / session?.totalAssigned) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div 
                    className="bg-primary h-2 rounded-full transition-all duration-300"
                    style={{ 
                      width: `${session?.totalAssigned > 0 ? ((session?.completedBy || 0) / session?.totalAssigned) * 100 : 0}%` 
                    }}
                  />
                </div>
              </div>
              
              {/* Modules */}
              <div className="flex flex-wrap gap-2">
                {session?.modules?.map((module, index) => (
                  <span 
                    key={index}
                    className="px-2 py-1 bg-muted text-muted-foreground text-xs rounded-md"
                  >
                    {module}
                  </span>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  const renderUsersTab = () => (
    <div className="space-y-6">
      {/* Users Header */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Nouveaux utilisateurs</h3>
          <p className="text-sm text-muted-foreground">
            {newUsers?.length} nouveaux utilisateurs • {newUsers?.filter(u => u?.trainingStatus === 'not_started')?.length} à former
          </p>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            iconName="UserPlus"
            disabled={selectedUsers?.length === 0}
            onClick={() => onAssignTraining('bulk', selectedUsers)}
          >
            Assigner formation ({selectedUsers?.length})
          </Button>
        </div>
      </div>

      {/* Search */}
      <Input
        type="search"
        placeholder="Rechercher par nom ou email..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e?.target?.value)}
      />

      {/* Users List */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="text-left p-4">
                  <Checkbox
                    checked={selectedUsers?.length === filteredUsers?.length && filteredUsers?.length > 0}
                    onChange={() => {
                      if (selectedUsers?.length === filteredUsers?.length) {
                        setSelectedUsers([]);
                      } else {
                        setSelectedUsers(filteredUsers?.map(u => u?.id));
                      }
                    }}
                  />
                </th>
                <th className="text-left p-4 font-medium text-foreground">Utilisateur</th>
                <th className="text-left p-4 font-medium text-foreground">Département</th>
                <th className="text-left p-4 font-medium text-foreground">Date d'arrivée</th>
                <th className="text-left p-4 font-medium text-foreground">Statut formation</th>
                <th className="text-left p-4 font-medium text-foreground">Sessions assignées</th>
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
                        <h3 className="text-lg font-medium text-foreground mb-1">Aucun nouvel utilisateur</h3>
                        <p className="text-sm text-muted-foreground">
                          {searchTerm ? 'Aucun utilisateur ne correspond à votre recherche' : 'Aucun nouvel employé nécessitant une formation dans les 30 derniers jours'}
                        </p>
                      </div>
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
                      <span className="text-sm text-foreground">{user?.department || user?.departmentName}</span>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-muted-foreground">
                        {user?.startDate || user?.createdAt || user?.hireDate ? 
                          new Date(user?.startDate || user?.createdAt || user?.hireDate)?.toLocaleDateString('fr-FR') :
                          'Non définie'
                        }
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${
                          user?.trainingStatus === 'completed' ? 'bg-success' :
                          user?.trainingStatus === 'in_progress' ? 'bg-warning' : 'bg-muted-foreground'
                        }`} />
                        <span className={`text-sm ${getStatusColor(user?.trainingStatus || 'not_started')}`}>
                          {getStatusBadge(user?.trainingStatus || 'not_started')}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-foreground">
                        {user?.assignedSessions?.length || 0} session(s)
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onAssignTraining('individual', user)}
                        >
                          <Icon name="UserPlus" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onTrainingAction('progress', user)}
                        >
                          <Icon name="BarChart3" size={16} />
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
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Navigation Tabs */}
      <div className="border-b border-border">
        <nav className="flex space-x-8">
          <button
            onClick={() => setActiveTab('sessions')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-micro ${
              activeTab === 'sessions' ?'border-primary text-primary' :'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Icon name="BookOpen" size={18} />
              <span>Sessions de formation</span>
            </div>
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`py-2 px-1 border-b-2 font-medium text-sm transition-micro ${
              activeTab === 'users' ?'border-primary text-primary' :'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <div className="flex items-center space-x-2">
              <Icon name="Users" size={18} />
              <span>Nouveaux utilisateurs</span>
            </div>
          </button>
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'sessions' ? renderSessionsTab() : renderUsersTab()}

      {/* Create Session Modal */}
      {showCreateSession && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
          <div className="bg-popover border border-border rounded-lg shadow-soft-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-popover-foreground">Créer une session de formation</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowCreateSession(false)}
                >
                  <Icon name="X" size={20} />
                </Button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Titre de la session"
                    type="text"
                    value={newSession?.title}
                    onChange={(e) => setNewSession(prev => ({ ...prev, title: e?.target?.value }))}
                    required
                    placeholder="Ex: Formation système de pointage"
                  />

                  <Select
                    label="Type de formation"
                    options={sessionTypes}
                    value={newSession?.type}
                    onChange={(value) => setNewSession(prev => ({ ...prev, type: value }))}
                    required
                  />
                </div>

                <Input
                  label="Description"
                  type="textarea"
                  rows={3}
                  value={newSession?.description}
                  onChange={(e) => setNewSession(prev => ({ ...prev, description: e?.target?.value }))}
                  placeholder="Décrivez les objectifs et le contenu de la formation..."
                />

                <Input
                  label="Durée (minutes)"
                  type="number"
                  min="15"
                  max="240"
                  value={newSession?.duration}
                  onChange={(e) => setNewSession(prev => ({ ...prev, duration: parseInt(e?.target?.value) }))}
                />

                <div className="space-y-3">
                  <label className="block text-sm font-medium text-popover-foreground">
                    Modules de formation
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {availableModules?.map((module) => (
                      <Checkbox
                        key={module}
                        label={module}
                        checked={newSession?.modules?.includes(module)}
                        onChange={(e) => {
                          if (e?.target?.checked) {
                            setNewSession(prev => ({
                              ...prev,
                              modules: [...prev?.modules, module]
                            }));
                          } else {
                            setNewSession(prev => ({
                              ...prev,
                              modules: prev?.modules?.filter(m => m !== module)
                            }));
                          }
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <Checkbox
                    label="Assigner automatiquement aux nouveaux utilisateurs"
                    checked={newSession?.autoAssign}
                    onChange={(e) => setNewSession(prev => ({ ...prev, autoAssign: e?.target?.checked }))}
                  />

                  {newSession?.autoAssign && (
                    <div className="pl-6 space-y-4">
                      <Select
                        label="Rôles concernés"
                        options={roleOptions}
                        value={newSession?.roles}
                        onChange={(value) => setNewSession(prev => ({ ...prev, roles: value }))}
                        multiple
                      />

                      <Select
                        label="Départements (optionnel)"
                        options={departmentOptions}
                        value={newSession?.departments}
                        onChange={(value) => setNewSession(prev => ({ ...prev, departments: value }))}
                        multiple
                        placeholder="Tous les départements si vide"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => setShowCreateSession(false)}
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleCreateSession}
                  loading={isLoading}
                  iconName="Plus"
                  iconPosition="left"
                >
                  Créer la session
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserTrainingPanel;