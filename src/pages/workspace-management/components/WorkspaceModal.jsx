import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';

const WorkspaceModal = ({ 
  isOpen, 
  onClose, 
  workspace = null, 
  onSave,
  departments = [],
  isLoading = false
}) => {
  const [formData, setFormData] = useState({
    name: '',
    location: '',
    capacity: '',
    department: '',
    description: '',
    breakDurationLimit: '60',
    overtimeThreshold: '480',
    accessRestrictions: [],
    allowedTimeSlots: {
      start: '06:00',
      end: '22:00'
    },
    requiresApproval: false,
    autoClockOut: true,
    autoClockOutTime: '23:59'
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (workspace) {
      setFormData({
        name: workspace?.name || '',
        location: workspace?.location || '',
        capacity: workspace?.capacity?.toString() || '',
        department: workspace?.department || '',
        description: workspace?.description || '',
        breakDurationLimit: workspace?.breakDurationLimit?.toString() || '60',
        overtimeThreshold: workspace?.overtimeThreshold?.toString() || '480',
        accessRestrictions: workspace?.accessRestrictions || [],
        allowedTimeSlots: workspace?.allowedTimeSlots || {
          start: '06:00',
          end: '22:00'
        },
        requiresApproval: workspace?.requiresApproval || false,
        autoClockOut: workspace?.autoClockOut !== false,
        autoClockOutTime: workspace?.autoClockOutTime || '23:59'
      });
    } else {
      setFormData({
        name: '',
        location: '',
        capacity: '',
        department: '',
        description: '',
        breakDurationLimit: '60',
        overtimeThreshold: '480',
        accessRestrictions: [],
        allowedTimeSlots: {
          start: '06:00',
          end: '22:00'
        },
        requiresApproval: false,
        autoClockOut: true,
        autoClockOutTime: '23:59'
      });
    }
    setErrors({});
  }, [workspace, isOpen]);

  const departmentOptions = departments?.map(dept => ({
    value: dept?.id,
    label: dept?.name,
    description: `${dept?.employeeCount || 0} employés`
  }));

  const accessRestrictionOptions = [
    { value: 'badge_required', label: 'Badge requis' },
    { value: 'supervisor_approval', label: 'Approbation superviseur' },
    { value: 'time_restricted', label: 'Restriction horaire' },
    { value: 'department_only', label: 'Département uniquement' }
  ];

  const validateForm = () => {
    const newErrors = {};

    if (!formData?.name?.trim()) {
      newErrors.name = 'Le nom est requis';
    }

    if (!formData?.location?.trim()) {
      newErrors.location = 'L\'emplacement est requis';
    }

    if (!formData?.capacity || parseInt(formData?.capacity) < 1) {
      newErrors.capacity = 'La capacité doit être supérieure à 0';
    }

    if (parseInt(formData?.breakDurationLimit) < 0) {
      newErrors.breakDurationLimit = 'La durée de pause ne peut pas être négative';
    }

    if (parseInt(formData?.overtimeThreshold) < 0) {
      newErrors.overtimeThreshold = 'Le seuil d\'heures supplémentaires ne peut pas être négatif';
    }

    if (formData?.allowedTimeSlots?.start >= formData?.allowedTimeSlots?.end) {
      newErrors.allowedTimeSlots = 'L\'heure de fin doit être après l\'heure de début';
    }

    setErrors(newErrors);
    return Object.keys(newErrors)?.length === 0;
  };

  const handleSubmit = (e) => {
    e?.preventDefault();
    
    if (!validateForm()) return;

    const workspaceData = {
      ...formData,
      capacity: parseInt(formData?.capacity),
      breakDurationLimit: parseInt(formData?.breakDurationLimit),
      overtimeThreshold: parseInt(formData?.overtimeThreshold),
      id: workspace?.id
    };

    onSave(workspaceData);
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors?.[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  const handleTimeSlotChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      allowedTimeSlots: {
        ...prev?.allowedTimeSlots,
        [field]: value
      }
    }));
  };

  const handleAccessRestrictionChange = (value, checked) => {
    setFormData(prev => ({
      ...prev,
      accessRestrictions: checked
        ? [...prev?.accessRestrictions, value]
        : prev?.accessRestrictions?.filter(item => item !== value)
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-lg shadow-soft-xl w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-xl font-semibold text-foreground">
              {workspace ? 'Modifier l\'espace de travail' : 'Créer un espace de travail'}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {workspace ? 'Modifiez les paramètres de l\'espace de travail' : 'Configurez un nouvel espace de travail'}
            </p>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isLoading}
          >
            <Icon name="X" size={20} />
          </Button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="p-6 space-y-6">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-foreground">Informations de base</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Nom de l'espace"
                  type="text"
                  placeholder="Ex: Atelier Principal"
                  value={formData?.name}
                  onChange={(e) => handleInputChange('name', e?.target?.value)}
                  error={errors?.name}
                  required
                />
                
                <Input
                  label="Emplacement"
                  type="text"
                  placeholder="Ex: Bâtiment A, Étage 2"
                  value={formData?.location}
                  onChange={(e) => handleInputChange('location', e?.target?.value)}
                  error={errors?.location}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Capacité maximale"
                  type="number"
                  placeholder="Ex: 50"
                  value={formData?.capacity}
                  onChange={(e) => handleInputChange('capacity', e?.target?.value)}
                  error={errors?.capacity}
                  min="1"
                  required
                />
                
                <Select
                  label="Département assigné"
                  placeholder="Sélectionner un département"
                  options={[
                    { value: '', label: 'Tous les départements' },
                    ...departmentOptions
                  ]}
                  value={formData?.department}
                  onChange={(value) => handleInputChange('department', value)}
                  searchable
                />
              </div>

              <Input
                label="Description"
                type="text"
                placeholder="Description optionnelle de l'espace"
                value={formData?.description}
                onChange={(e) => handleInputChange('description', e?.target?.value)}
              />
            </div>

            {/* Time Configuration */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-foreground">Configuration horaire</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Heure d'ouverture"
                  type="time"
                  value={formData?.allowedTimeSlots?.start}
                  onChange={(e) => handleTimeSlotChange('start', e?.target?.value)}
                />
                
                <Input
                  label="Heure de fermeture"
                  type="time"
                  value={formData?.allowedTimeSlots?.end}
                  onChange={(e) => handleTimeSlotChange('end', e?.target?.value)}
                />
              </div>

              {errors?.allowedTimeSlots && (
                <p className="text-sm text-destructive">{errors?.allowedTimeSlots}</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Limite de pause (minutes)"
                  type="number"
                  placeholder="60"
                  value={formData?.breakDurationLimit}
                  onChange={(e) => handleInputChange('breakDurationLimit', e?.target?.value)}
                  error={errors?.breakDurationLimit}
                  min="0"
                />
                
                <Input
                  label="Seuil heures sup. (minutes)"
                  type="number"
                  placeholder="480"
                  value={formData?.overtimeThreshold}
                  onChange={(e) => handleInputChange('overtimeThreshold', e?.target?.value)}
                  error={errors?.overtimeThreshold}
                  min="0"
                />
              </div>
            </div>

            {/* Access Control */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-foreground">Contrôle d'accès</h3>
              
              <div className="space-y-3">
                {accessRestrictionOptions?.map((option) => (
                  <Checkbox
                    key={option?.value}
                    label={option?.label}
                    checked={formData?.accessRestrictions?.includes(option?.value)}
                    onChange={(e) => handleAccessRestrictionChange(option?.value, e?.target?.checked)}
                  />
                ))}
              </div>
            </div>

            {/* Automation Settings */}
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-foreground">Paramètres d'automatisation</h3>
              
              <div className="space-y-3">
                <Checkbox
                  label="Nécessite une approbation superviseur"
                  description="Les employés doivent être approuvés avant d'accéder à cet espace"
                  checked={formData?.requiresApproval}
                  onChange={(e) => handleInputChange('requiresApproval', e?.target?.checked)}
                />
                
                <Checkbox
                  label="Pointage automatique de sortie"
                  description="Pointer automatiquement les employés à l'heure de fermeture"
                  checked={formData?.autoClockOut}
                  onChange={(e) => handleInputChange('autoClockOut', e?.target?.checked)}
                />
              </div>

              {formData?.autoClockOut && (
                <Input
                  label="Heure de pointage automatique"
                  type="time"
                  value={formData?.autoClockOutTime}
                  onChange={(e) => handleInputChange('autoClockOutTime', e?.target?.value)}
                  className="max-w-xs"
                />
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end space-x-3 p-6 border-t border-border bg-muted/30">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Annuler
            </Button>
            
            <Button
              type="submit"
              loading={isLoading}
              iconName={workspace ? "Save" : "Plus"}
            >
              {workspace ? 'Enregistrer' : 'Créer l\'espace'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WorkspaceModal;