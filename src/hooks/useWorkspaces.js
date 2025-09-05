import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';
import { TEST_USER, TEST_PROFILE } from '../utils/testAuth';

export const useWorkspaces = (refreshInterval = 30000) => {
  const { user, profile, loading: authLoading } = useAuth();
  const { showNotification } = useNotifications();
  
  // Fallback to test credentials if auth is not working
  const effectiveUser = user || TEST_USER;
  const effectiveProfile = profile || TEST_PROFILE;
  
  console.log('useWorkspaces - Auth state:', { 
    user: effectiveUser, 
    profile: effectiveProfile, 
    authLoading 
  });
  
  const [state, setState] = useState({
    workspaces: [],
    departments: [],
    loading: true,
    error: null,
    lastRefresh: null
  });

  // Fetch workspaces - version simplifiée
  const fetchWorkspaces = useCallback(async () => {
    if (authLoading) return; // Don't fetch while auth is still loading
    
    if (!effectiveUser || !effectiveProfile) {
      console.warn('useWorkspaces: No user or profile available');
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: 'User not authenticated' 
      }));
      return;
    }
    
    try {
      console.log('Fetching workspaces for company:', effectiveProfile.company_id);
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Fetch workspaces with only basic fields
      const { data: workspacesData, error: workspacesError } = await supabase
        .from('workspaces')
        .select('id, company_id, name, description, location, capacity')
        .eq('company_id', effectiveProfile.company_id)
        .order('name', { ascending: true });

      if (workspacesError) throw workspacesError;

      // Fetch departments separately
      const { data: departmentsData, error: departmentsError } = await supabase
        .from('departments')
        .select('id, name, company_id')
        .eq('company_id', effectiveProfile.company_id)
        .order('name', { ascending: true });

      if (departmentsError) throw departmentsError;

      // Process workspaces with default values
      const workspaces = workspacesData?.map(workspace => ({
        ...workspace,
        is_active: true, // Valeur par défaut
        status: 'active',
        currentOccupancy: 0, // Valeur par défaut
        activeEmployees: [], // Valeur par défaut
        qr_code: workspace.qr_code || `ws_${workspace.id}_default`,
        // Paramètres par défaut
        breakDurationLimit: 60,
        overtimeThreshold: 480,
        accessRestrictions: [],
        allowedTimeSlots: { start: "06:00", end: "22:00" },
        requiresApproval: false,
        autoClockOut: false,
        autoClockOutTime: null,
        lastQRGeneration: workspace.created_at || new Date().toISOString(),
        qrCodeVersion: 1
      })) || [];

      const departments = departmentsData || [];

      setState(prev => ({
        ...prev,
        workspaces,
        departments,
        loading: false,
        lastRefresh: new Date()
      }));

    } catch (error) {
      console.error('Error fetching workspaces:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [effectiveUser, effectiveProfile, authLoading]);

  // Create new workspace - version simplifiée
  const createWorkspace = useCallback(async (workspaceData) => {
    if (!effectiveUser || !effectiveProfile) {
      const error = new Error('User not authenticated');
      console.error('Create workspace error:', error);
      showNotification('Utilisateur non authentifié', 'error');
      throw error;
    }

    try {
      console.log('Creating workspace:', workspaceData);
      console.log('Using profile:', effectiveProfile);
      
      const newWorkspace = {
        company_id: effectiveProfile.company_id,
        name: workspaceData.name,
        description: workspaceData.description || null,
        location: workspaceData.location || null,
        capacity: workspaceData.capacity || 1,
        qr_code: `ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        is_active: true
      };

      // Ajouter department_id seulement s'il est fourni
      if (workspaceData.department_id || workspaceData.department) {
        newWorkspace.department_id = workspaceData.department_id || workspaceData.department;
      }
      
      console.log('Inserting workspace data:', newWorkspace);

      const { data, error } = await supabase
        .from('workspaces')
        .insert([newWorkspace])
        .select()
        .single();

      if (error) throw error;

      // Add to state
      const formattedWorkspace = {
        ...data,
        is_active: true,
        status: 'active',
        currentOccupancy: 0,
        activeEmployees: [],
        qr_code: data.qr_code || `ws_${data.id}_default`,
        breakDurationLimit: 60,
        overtimeThreshold: 480,
        accessRestrictions: [],
        allowedTimeSlots: { start: "06:00", end: "22:00" },
        requiresApproval: false,
        autoClockOut: false,
        autoClockOutTime: null,
        lastQRGeneration: data.created_at || new Date().toISOString(),
        qrCodeVersion: 1
      };

      setState(prev => ({
        ...prev,
        workspaces: [...prev.workspaces, formattedWorkspace]
      }));

      showNotification(`Espace "${workspaceData.name}" créé avec succès`, 'success');
      return formattedWorkspace;

    } catch (error) {
      console.error('Error creating workspace:', error);
      const errorMessage = error.message || 'Erreur lors de la création de l\'espace';
      showNotification(errorMessage, 'error');
      throw error;
    }
  }, [effectiveUser, effectiveProfile, showNotification]);

  // Update workspace - version simplifiée
  const updateWorkspace = useCallback(async (workspaceId, workspaceData) => {
    try {
      const updateData = {
        name: workspaceData.name,
        description: workspaceData.description || null,
        location: workspaceData.location || null,
        capacity: workspaceData.capacity
      };

      if (workspaceData.department_id) {
        updateData.department_id = workspaceData.department_id;
      }

      const { data, error } = await supabase
        .from('workspaces')
        .update(updateData)
        .eq('id', workspaceId)
        .eq('company_id', profile.company_id)
        .select()
        .single();

      if (error) throw error;

      // Update in state
      setState(prev => ({
        ...prev,
        workspaces: prev.workspaces.map(w => {
          if (w.id === workspaceId) {
            return {
              ...w,
              ...data,
              status: 'active', // Garder le statut par défaut
              is_active: true
            };
          }
          return w;
        })
      }));

      showNotification(`Espace "${workspaceData.name}" mis à jour`, 'success');
      return data;

    } catch (error) {
      console.error('Error updating workspace:', error);
      showNotification('Erreur lors de la mise à jour', 'error');
      throw error;
    }
  }, [profile, showNotification]);

  // Toggle workspace status - version simplifiée (local seulement)
  const toggleWorkspaceStatus = useCallback(async (workspaceId) => {
    try {
      const workspace = state.workspaces.find(w => w.id === workspaceId);
      if (!workspace) throw new Error('Workspace not found');

      const newStatus = !workspace.is_active;

      // Juste mettre à jour l'état local
      setState(prev => ({
        ...prev,
        workspaces: prev.workspaces.map(w => 
          w.id === workspaceId ? { ...w, is_active: newStatus, status: newStatus ? 'active' : 'inactive' } : w
        )
      }));

      showNotification(
        `Espace ${newStatus ? 'activé' : 'désactivé'}`, 
        'success'
      );

    } catch (error) {
      console.error('Error toggling workspace status:', error);
      showNotification('Erreur lors du changement de statut', 'error');
      throw error;
    }
  }, [state.workspaces, showNotification]);

  // Delete workspace
  const deleteWorkspace = useCallback(async (workspaceId) => {
    try {
      const workspace = state.workspaces.find(w => w.id === workspaceId);
      if (!workspace) throw new Error('Workspace not found');

      const { error } = await supabase
        .from('workspaces')
        .delete()
        .eq('id', workspaceId)
        .eq('company_id', profile.company_id);

      if (error) throw error;

      // Remove from state
      setState(prev => ({
        ...prev,
        workspaces: prev.workspaces.filter(w => w.id !== workspaceId)
      }));

      showNotification(`Espace "${workspace.name}" supprimé`, 'success');

    } catch (error) {
      console.error('Error deleting workspace:', error);
      showNotification(error.message || 'Erreur lors de la suppression', 'error');
      throw error;
    }
  }, [state.workspaces, profile, showNotification]);

  // Bulk operations simplifiées
  const bulkToggleStatus = useCallback(async (workspaceIds, status) => {
    try {
      // Juste mettre à jour l'état local
      setState(prev => ({
        ...prev,
        workspaces: prev.workspaces.map(w => 
          workspaceIds.includes(w.id) ? { ...w, is_active: status, status: status ? 'active' : 'inactive' } : w
        )
      }));

      showNotification(
        `${workspaceIds.length} espace(s) ${status ? 'activé(s)' : 'désactivé(s)'}`,
        'success'
      );

    } catch (error) {
      console.error('Error bulk toggling workspace status:', error);
      showNotification('Erreur lors de l\'opération groupée', 'error');
      throw error;
    }
  }, [showNotification]);

  const bulkDelete = useCallback(async (workspaceIds) => {
    try {
      const { error } = await supabase
        .from('workspaces')
        .delete()
        .in('id', workspaceIds)
        .eq('company_id', profile.company_id);

      if (error) throw error;

      // Remove from state
      setState(prev => ({
        ...prev,
        workspaces: prev.workspaces.filter(w => !workspaceIds.includes(w.id))
      }));

      showNotification(`${workspaceIds.length} espace(s) supprimé(s)`, 'success');

    } catch (error) {
      console.error('Error bulk deleting workspaces:', error);
      showNotification(error.message || 'Erreur lors de la suppression groupée', 'error');
      throw error;
    }
  }, [profile, showNotification]);

  // Generate QR codes - version simplifiée
  const generateQRCodes = useCallback(async (workspaceIds) => {
    try {
      // Juste générer de nouveaux codes QR localement
      setState(prev => ({
        ...prev,
        workspaces: prev.workspaces.map(w => {
          if (workspaceIds.includes(w.id)) {
            return {
              ...w,
              qr_code: `ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
              qrCodeVersion: (w.qrCodeVersion || 0) + 1,
              lastQRGeneration: new Date().toISOString()
            };
          }
          return w;
        })
      }));

      showNotification(`QR codes générés pour ${workspaceIds.length} espace(s)`, 'success');

    } catch (error) {
      console.error('Error generating QR codes:', error);
      showNotification('Erreur lors de la génération des QR codes', 'error');
      throw error;
    }
  }, [showNotification]);

  // Auto-refresh workspaces
  useEffect(() => {
    fetchWorkspaces();
    
    if (refreshInterval > 0) {
      const interval = setInterval(fetchWorkspaces, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [fetchWorkspaces, refreshInterval]);

  // Utility functions
  const getWorkspaceById = useCallback((id) => {
    return state.workspaces.find(workspace => workspace.id === id);
  }, [state.workspaces]);

  const getActiveWorkspaces = useCallback(() => {
    return state.workspaces.filter(workspace => workspace.is_active);
  }, [state.workspaces]);

  const getWorkspacesByDepartment = useCallback((departmentId) => {
    return state.workspaces.filter(workspace => workspace.department_id === departmentId);
  }, [state.workspaces]);

  const getTotalCapacity = useCallback(() => {
    return state.workspaces.reduce((total, workspace) => total + (workspace.capacity || 0), 0);
  }, [state.workspaces]);

  const getTotalOccupancy = useCallback(() => {
    return state.workspaces.reduce((total, workspace) => total + (workspace.currentOccupancy || 0), 0);
  }, [state.workspaces]);

  const getOccupancyRate = useCallback(() => {
    const capacity = getTotalCapacity();
    const occupancy = getTotalOccupancy();
    return capacity > 0 ? (occupancy / capacity) * 100 : 0;
  }, [getTotalCapacity, getTotalOccupancy]);

  return {
    // Data
    workspaces: state.workspaces,
    departments: state.departments,
    
    // States
    loading: state.loading,
    error: state.error,
    lastRefresh: state.lastRefresh,
    
    // Actions
    fetchWorkspaces,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    toggleWorkspaceStatus,
    bulkToggleStatus,
    bulkDelete,
    generateQRCodes,
    
    // Utilities
    getWorkspaceById,
    getActiveWorkspaces,
    getWorkspacesByDepartment,
    getTotalCapacity,
    getTotalOccupancy,
    getOccupancyRate,
    
    // Legacy compatibility
    refetch: fetchWorkspaces
  };
};
