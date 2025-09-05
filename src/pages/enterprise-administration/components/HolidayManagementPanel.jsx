import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';
import { useHolidays } from '../../../hooks/useHolidays';
import LoadingSpinner from '../../../components/ui/LoadingSpinner';
import EmptyState from '../../../components/ui/EmptyState';

const HolidayManagementPanel = () => {
  const {
    holidays,
    isLoading,
    error,
    createHoliday,
    updateHoliday,
    deleteHoliday,
    getHolidaysByYear,
    getHolidaysStats,
    getYearOptions,
    getTypeOptions
  } = useHolidays();
  
  // Get current year for default selection
  const currentYear = new Date().getFullYear().toString();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Define empty state for holiday list
  const [newHoliday, setNewHoliday] = useState({
    name: '',
    date: '',
    type: 'company',
    is_recurring: false,
    affects_pay: true,
    description: ''
  });

  // Get options from the hook
  const yearOptions = getYearOptions();
  const typeOptions = getTypeOptions();

  const getTypeColor = (type) => {
    switch (type) {
      case 'legal': return 'text-primary';
      case 'company': return 'text-accent';
      case 'regional': return 'text-secondary';
      case 'custom': return 'text-warning';
      default: return 'text-muted-foreground';
    }
  };

  const getTypeBadge = (type) => {
    switch (type) {
      case 'legal': return 'Légal';
      case 'company': return 'Entreprise';
      case 'regional': return 'Régional';
      case 'custom': return 'Personnalisé';
      default: return type;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString)?.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  };

  const handleCreateHoliday = async () => {
    try {
      setActionLoading(true);
      await createHoliday(newHoliday);
      setNewHoliday({
        name: '',
        date: '',
        type: 'company',
        is_recurring: false,
        affects_pay: true,
        description: ''
      });
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error creating holiday:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleEditHoliday = (holiday) => {
    // Convert DB field names to camelCase for form fields if needed
    const formattedHoliday = {
      ...holiday,
      is_recurring: holiday.is_recurring,
      affects_pay: holiday.affects_pay
    };
    
    setEditingHoliday(holiday);
    setNewHoliday(formattedHoliday);
    setShowCreateForm(true);
  };

  const handleSaveEdit = async () => {
    try {
      setActionLoading(true);
      await updateHoliday(editingHoliday?.id, newHoliday);
      setEditingHoliday(null);
      setNewHoliday({
        name: '',
        date: '',
        type: 'company',
        is_recurring: false,
        affects_pay: true,
        description: ''
      });
      setShowCreateForm(false);
    } catch (error) {
      console.error('Error updating holiday:', error);
    } finally {
      setActionLoading(false);
    }
  };
  
  const handleDeleteHoliday = async (holiday) => {
    try {
      setActionLoading(true);
      await deleteHoliday(holiday.id);
    } catch (error) {
      console.error('Error deleting holiday:', error);
    } finally {
      setActionLoading(false);
    }
  };

  // Get holidays for the selected year
  const filteredHolidays = getHolidaysByYear(selectedYear);
  
  // Get statistics for the selected year
  const stats = getHolidaysStats(filteredHolidays);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Gestion des jours fériés</h3>
          <p className="text-sm text-muted-foreground">
            Configuration des jours fériés et fermetures d'entreprise
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <Select
            options={yearOptions}
            value={selectedYear}
            onChange={setSelectedYear}
            className="w-32"
            disabled={isLoading}
          />
          <Button
            iconName="Plus"
            iconPosition="left"
            onClick={() => setShowCreateForm(true)}
            disabled={isLoading}
          >
            Ajouter un jour férié
          </Button>
        </div>
      </div>
      
      {/* Error Message */}
      {error && (
        <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <Icon name="AlertTriangle" size={20} className="text-destructive mt-0.5" />
            <div>
              <h4 className="font-medium text-destructive mb-1">Erreur</h4>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          </div>
        </div>
      )}
      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="Calendar" size={20} className="text-primary" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {isLoading ? <LoadingSpinner size="sm" /> : stats.legal}
              </p>
              <p className="text-sm text-muted-foreground">Jours fériés légaux</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="Building" size={20} className="text-accent" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {isLoading ? <LoadingSpinner size="sm" /> : stats.company}
              </p>
              <p className="text-sm text-muted-foreground">Fermetures entreprise</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="Euro" size={20} className="text-success" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {isLoading ? <LoadingSpinner size="sm" /> : stats.paid}
              </p>
              <p className="text-sm text-muted-foreground">Jours payés</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="Repeat" size={20} className="text-secondary" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {isLoading ? <LoadingSpinner size="sm" /> : stats.recurring}
              </p>
              <p className="text-sm text-muted-foreground">Jours récurrents</p>
            </div>
          </div>
        </div>
      </div>
      {/* Holidays List */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        {isLoading ? (
          <div className="flex justify-center items-center p-8">
            <LoadingSpinner size="lg" className="text-primary" />
            <span className="ml-3 text-muted-foreground">Chargement des jours fériés...</span>
          </div>
        ) : filteredHolidays.length === 0 ? (
          <EmptyState
            icon="Calendar"
            title="Aucun jour férié pour cette année"
            description={`Aucun jour férié n'est défini pour l'année ${selectedYear}. Vous pouvez en ajouter un en cliquant sur le bouton ci-dessus.`}
            className="py-16"
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted border-b border-border">
                <tr>
                  <th className="text-left p-4 font-medium text-foreground">Date</th>
                  <th className="text-left p-4 font-medium text-foreground">Nom</th>
                  <th className="text-left p-4 font-medium text-foreground">Type</th>
                  <th className="text-left p-4 font-medium text-foreground">Propriétés</th>
                  <th className="text-left p-4 font-medium text-foreground">Description</th>
                  <th className="text-left p-4 font-medium text-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredHolidays?.map((holiday) => (
                  <tr key={holiday?.id} className="hover:bg-muted/50 transition-micro">
                    <td className="p-4">
                      <div>
                        <p className="font-medium text-foreground">
                          {new Date(holiday.date)?.toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: '2-digit'
                          })}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(holiday.date)?.toLocaleDateString('fr-FR', {
                            weekday: 'short'
                          })}
                        </p>
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="font-medium text-foreground">{holiday?.name}</p>
                    </td>
                    <td className="p-4">
                      <span className={`text-sm font-medium ${getTypeColor(holiday?.type)}`}>
                        {getTypeBadge(holiday?.type)}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col space-y-1">
                        {holiday?.affects_pay && (
                          <div className="flex items-center space-x-1">
                            <Icon name="Euro" size={14} className="text-success" />
                            <span className="text-xs text-success">Payé</span>
                          </div>
                        )}
                        {holiday?.is_recurring && (
                          <div className="flex items-center space-x-1">
                            <Icon name="Repeat" size={14} className="text-secondary" />
                            <span className="text-xs text-secondary">Récurrent</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <p className="text-sm text-muted-foreground">{holiday?.description}</p>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleEditHoliday(holiday)}
                          disabled={actionLoading}
                        >
                          <Icon name="Edit" size={16} />
                        </Button>
                        {holiday?.type !== 'legal' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeleteHoliday(holiday)}
                            disabled={actionLoading}
                          >
                            <Icon name="Trash2" size={16} className="text-destructive" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {/* Legal Compliance Info */}
      <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Icon name="Info" size={20} className="text-primary mt-0.5" />
          <div>
            <h4 className="font-medium text-primary mb-2">Information légale</h4>
            <p className="text-sm text-muted-foreground">
              Les jours fériés légaux sont définis par le Code du travail français. 
              Le lundi de Pentecôte est un jour de solidarité (travaillé non payé) depuis 2005. 
              Certains jours fériés peuvent être régionaux (Alsace-Moselle).
            </p>
          </div>
        </div>
      </div>
      {/* Create/Edit Holiday Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
          <div className="bg-popover border border-border rounded-lg shadow-soft-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-popover-foreground">
                  {editingHoliday ? 'Modifier le jour férié' : 'Ajouter un jour férié'}
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingHoliday(null);
                    setNewHoliday({
                      name: '',
                      date: '',
                      type: 'company',
                      is_recurring: false,
                      affects_pay: true,
                      description: ''
                    });
                  }}
                >
                  <Icon name="X" size={20} />
                </Button>
              </div>

              <div className="space-y-4">
                <Input
                  label="Nom du jour férié"
                  type="text"
                  value={newHoliday?.name}
                  onChange={(e) => setNewHoliday(prev => ({ ...prev, name: e?.target?.value }))}
                  required
                  placeholder="Ex: Fête de l'entreprise"
                />

                <Input
                  label="Date"
                  type="date"
                  value={newHoliday?.date}
                  onChange={(e) => setNewHoliday(prev => ({ ...prev, date: e?.target?.value }))}
                  required
                />

                <Select
                  label="Type"
                  options={typeOptions}
                  value={newHoliday?.type}
                  onChange={(value) => setNewHoliday(prev => ({ ...prev, type: value }))}
                  required
                />

                <Input
                  label="Description"
                  type="text"
                  value={newHoliday?.description}
                  onChange={(e) => setNewHoliday(prev => ({ ...prev, description: e?.target?.value }))}
                  placeholder="Description optionnelle"
                />

                <div className="space-y-3">
                  <Checkbox
                    label="Jour récurrent (chaque année)"
                    checked={newHoliday?.is_recurring}
                    onChange={(e) => setNewHoliday(prev => ({ ...prev, is_recurring: e?.target?.checked }))}
                  />

                  <Checkbox
                    label="Jour payé"
                    description="Ce jour sera payé normalement aux employés"
                    checked={newHoliday?.affects_pay}
                    onChange={(e) => setNewHoliday(prev => ({ ...prev, affects_pay: e?.target?.checked }))}
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowCreateForm(false);
                    setEditingHoliday(null);
                  }}
                  disabled={actionLoading}
                >
                  Annuler
                </Button>
                <Button
                  onClick={editingHoliday ? handleSaveEdit : handleCreateHoliday}
                  loading={actionLoading}
                  iconName={editingHoliday ? "Save" : "Plus"}
                  iconPosition="left"
                >
                  {editingHoliday ? 'Enregistrer' : 'Ajouter'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HolidayManagementPanel;