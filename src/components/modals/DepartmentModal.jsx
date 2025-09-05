import React, { useState, useEffect } from 'react';
import Icon from '../AppIcon';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Select from '../ui/Select';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';

const DepartmentModal = ({ 
  isOpen, 
  onClose, 
  onSave, 
  department = null, 
  isLoading = false 
}) => {
  const { profile } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    manager_id: '',
    is_active: true
  });
  const [managers, setManagers] = useState([]);
  const [loadingManagers, setLoadingManagers] = useState(false);
  const [errors, setErrors] = useState({});

  const isEditing = !!department;

  // Load available managers
  useEffect(() => {
    const fetchManagers = async () => {
      if (!profile?.company_id || !isOpen) return;

      try {
        setLoadingManagers(true);
        const { data, error } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, email, role')
          .eq('company_id', profile.company_id)
          .eq('is_active', true)
          .in('role', ['admin', 'manager', 'supervisor'])
          .order('first_name');

        if (error) throw error;

        setManagers(data || []);
      } catch (error) {
        console.error('Error fetching managers:', error);
      } finally {
        setLoadingManagers(false);
      }
    };

    fetchManagers();
  }, [profile?.company_id, isOpen]);

  // Initialize form data
  useEffect(() => {
    if (isOpen) {
      if (department) {
        setFormData({
          name: department.name || '',
          description: department.description || '',
          manager_id: department.manager_id || '',
          is_active: department.is_active !== false
        });
      } else {
        setFormData({
          name: '',
          description: '',
          manager_id: '',
          is_active: true
        });
      }
      setErrors({});
    }
  }, [department, isOpen]);

  const handleInputChange = (name, value) => {
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name?.trim()) {
      newErrors.name = 'Le nom du département est obligatoire';
    } else if (formData.name.trim().length < 2) {
      newErrors.name = 'Le nom doit contenir au moins 2 caractères';
    }

    if (formData.description && formData.description.length > 500) {
      newErrors.description = 'La description ne doit pas dépasser 500 caractères';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validateForm()) return;

    const submitData = {
      name: formData.name.trim(),
      description: formData.description?.trim() || null,
      manager_id: formData.manager_id || null,
      is_active: formData.is_active
    };

    try {
      await onSave(submitData);
    } catch (error) {
      console.error('Error saving department:', error);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  const managerOptions = [
    { value: '', label: 'Aucun responsable' },
    ...managers.map(manager => ({
      value: manager.id,
      label: `${manager.first_name} ${manager.last_name}`,
      description: manager.email
    }))
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div 
          className="fixed inset-0 bg-background/50 backdrop-blur-sm transition-opacity"
          onClick={handleClose}
        />

        {/* Modal */}
        <div className="inline-block align-bottom bg-card rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full border border-border">
          {/* Header */}
          <div className="bg-card px-6 py-4 border-b border-border">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-foreground">
                {isEditing ? 'Modifier le département' : 'Créer un département'}
              </h3>
              <button
                onClick={handleClose}
                disabled={isLoading}
                className="text-muted-foreground hover:text-foreground transition-micro disabled:opacity-50"
              >
                <Icon name="X" size={24} />
              </button>
            </div>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="px-6 py-4">
            <div className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Nom du département *
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="Ex: Production, Administration, RH..."
                  error={errors.name}
                  disabled={isLoading}
                  maxLength={100}
                />
                {errors.name && (
                  <p className="text-sm text-error mt-1">{errors.name}</p>
                )}
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="Description optionnelle du département..."
                  rows={3}
                  maxLength={500}
                  disabled={isLoading}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:border-ring transition-micro disabled:opacity-50"
                />
                <div className="flex justify-between items-center mt-1">
                  {errors.description && (
                    <p className="text-sm text-error">{errors.description}</p>
                  )}
                  <p className="text-xs text-muted-foreground ml-auto">
                    {formData.description?.length || 0}/500
                  </p>
                </div>
              </div>

              {/* Manager */}
              <div>
                <label className="block text-sm font-medium text-foreground mb-2">
                  Responsable
                </label>
                <Select
                  value={formData.manager_id}
                  onChange={(value) => handleInputChange('manager_id', value)}
                  options={managerOptions}
                  placeholder="Sélectionner un responsable..."
                  disabled={isLoading || loadingManagers}
                  loading={loadingManagers}
                />
                {loadingManagers && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Chargement des responsables...
                  </p>
                )}
              </div>

              {/* Active status */}
              <div className="flex items-center space-x-3">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={formData.is_active}
                  onChange={(e) => handleInputChange('is_active', e.target.checked)}
                  disabled={isLoading}
                  className="h-4 w-4 rounded border-border text-primary focus:ring-ring"
                />
                <label htmlFor="is_active" className="text-sm text-foreground">
                  Département actif
                </label>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end space-x-3 mt-6 pt-4 border-t border-border">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                loading={isLoading}
                iconName={isEditing ? 'Save' : 'Plus'}
                iconPosition="left"
              >
                {isEditing ? 'Mettre à jour' : 'Créer'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default DepartmentModal;
