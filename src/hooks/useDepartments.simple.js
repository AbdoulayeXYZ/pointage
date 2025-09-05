import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from './useNotifications';

export const useDepartments = (autoRefresh = true) => {
  const { user, profile } = useAuth();
  const { showNotification } = useNotifications();
  
  const [state, setState] = useState({
    departments: [],
    loading: true,
    error: null,
    lastRefresh: null
  });

  // Fetch departments - version simple sans relations complexes
  const fetchDepartments = useCallback(async () => {
    if (!user || !profile?.company_id) return;

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Fetch departments only
      const { data: deptData, error } = await supabase
        .from('departments')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('name', { ascending: true });

      if (error) throw error;

      const processedDepartments = deptData?.map(dept => ({
        ...dept,
        employeeCount: 0, // Défaut pour éviter les erreurs
        workspaceCount: 0, // Défaut pour éviter les erreurs
        managerName: null // Défaut pour éviter les erreurs
      })) || [];

      setState({
        departments: processedDepartments,
        loading: false,
        error: null,
        lastRefresh: new Date()
      });

    } catch (error) {
      console.error('Error fetching departments:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [user, profile]);

  // Load departments on mount
  useEffect(() => {
    if (autoRefresh) {
      fetchDepartments();
    }
  }, [fetchDepartments, autoRefresh]);

  // Create department
  const createDepartment = useCallback(async (departmentData) => {
    if (!user || !profile?.company_id) throw new Error('User not authenticated');

    try {
      const newDepartment = {
        company_id: profile.company_id,
        name: departmentData.name.trim(),
        description: departmentData.description?.trim() || null,
        manager_id: departmentData.managerId || null,
        is_active: departmentData.isActive !== false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('departments')
        .insert([newDepartment])
        .select('*')
        .single();

      if (error) throw error;

      const formattedDepartment = {
        ...data,
        employeeCount: 0,
        workspaceCount: 0,
        managerName: null
      };

      setState(prev => ({
        ...prev,
        departments: [...prev.departments, formattedDepartment].sort((a, b) => a.name.localeCompare(b.name))
      }));

      showNotification(`Département "${departmentData.name}" créé avec succès`, 'success');
      return formattedDepartment;

    } catch (error) {
      console.error('Error creating department:', error);
      showNotification('Erreur lors de la création du département', 'error');
      throw error;
    }
  }, [user, profile, showNotification]);

  // Update department
  const updateDepartment = useCallback(async (departmentId, departmentData) => {
    if (!user || !profile?.company_id) throw new Error('User not authenticated');

    try {
      const updateData = {
        name: departmentData.name.trim(),
        description: departmentData.description?.trim() || null,
        manager_id: departmentData.managerId || null,
        is_active: departmentData.isActive !== false,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('departments')
        .update(updateData)
        .eq('id', departmentId)
        .eq('company_id', profile.company_id)
        .select('*')
        .single();

      if (error) throw error;

      setState(prev => ({
        ...prev,
        departments: prev.departments.map(dept => 
          dept.id === departmentId 
            ? { ...dept, ...data, managerName: null }
            : dept
        ).sort((a, b) => a.name.localeCompare(b.name))
      }));

      showNotification(`Département "${departmentData.name}" mis à jour`, 'success');
      return data;

    } catch (error) {
      console.error('Error updating department:', error);
      showNotification('Erreur lors de la mise à jour', 'error');
      throw error;
    }
  }, [user, profile, showNotification]);

  // Delete department
  const deleteDepartment = useCallback(async (departmentId) => {
    if (!user || !profile?.company_id) throw new Error('User not authenticated');

    try {
      const department = state.departments.find(d => d.id === departmentId);
      if (!department) throw new Error('Department not found');

      const { error } = await supabase
        .from('departments')
        .delete()
        .eq('id', departmentId)
        .eq('company_id', profile.company_id);

      if (error) throw error;

      setState(prev => ({
        ...prev,
        departments: prev.departments.filter(dept => dept.id !== departmentId)
      }));

      showNotification(`Département "${department.name}" supprimé`, 'success');

    } catch (error) {
      console.error('Error deleting department:', error);
      showNotification(error.message || 'Erreur lors de la suppression', 'error');
      throw error;
    }
  }, [user, profile, state.departments, showNotification]);

  // Toggle department active status
  const toggleDepartmentStatus = useCallback(async (departmentId) => {
    if (!user || !profile?.company_id) throw new Error('User not authenticated');

    try {
      const department = state.departments.find(d => d.id === departmentId);
      if (!department) throw new Error('Department not found');

      const newStatus = !department.is_active;

      const { error } = await supabase
        .from('departments')
        .update({ 
          is_active: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', departmentId)
        .eq('company_id', profile.company_id);

      if (error) throw error;

      setState(prev => ({
        ...prev,
        departments: prev.departments.map(dept => 
          dept.id === departmentId 
            ? { ...dept, is_active: newStatus }
            : dept
        )
      }));

      showNotification(
        `Département ${newStatus ? 'activé' : 'désactivé'}`, 
        'success'
      );

    } catch (error) {
      console.error('Error toggling department status:', error);
      showNotification('Erreur lors du changement de statut', 'error');
      throw error;
    }
  }, [user, profile, state.departments, showNotification]);

  // Get departments as select options
  const getDepartmentOptions = useCallback((includeAll = true) => {
    const options = state.departments
      .filter(dept => dept.is_active)
      .map(dept => ({
        value: dept.id,
        label: dept.name,
        description: dept.description
      }));

    if (includeAll) {
      return [
        { value: 'all', label: 'Tous les départements' },
        ...options
      ];
    }

    return options;
  }, [state.departments]);

  // Get department by ID
  const getDepartmentById = useCallback((departmentId) => {
    return state.departments.find(dept => dept.id === departmentId);
  }, [state.departments]);

  return {
    // Data
    departments: state.departments,
    
    // States
    loading: state.loading,
    error: state.error,
    lastRefresh: state.lastRefresh,
    
    // Actions
    refreshDepartments: fetchDepartments,
    createDepartment,
    updateDepartment,
    deleteDepartment,
    toggleDepartmentStatus,
    
    // Utilities
    getDepartmentOptions,
    getDepartmentById,
    
    // Computed
    activeDepartments: state.departments.filter(d => d.is_active),
    inactiveDepartments: state.departments.filter(d => !d.is_active),
    
    // Legacy compatibility
    refetch: fetchDepartments
  };
};
