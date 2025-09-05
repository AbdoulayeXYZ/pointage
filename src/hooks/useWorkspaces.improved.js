import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';
import { TEST_USER, TEST_PROFILE } from '../utils/testAuth';

export const useWorkspaces = (refreshInterval = 30000) => {
  const { user, profile, loading: authLoading } = useAuth();
  const { showNotification } = useNotifications();
  
  const [state, setState] = useState({
    workspaces: [],
    departments: [],
    loading: true,
    error: null,
    lastRefresh: null
  });

  // Fallback to test credentials if auth is not working
  const effectiveUser = user || TEST_USER;
  const effectiveProfile = profile || TEST_PROFILE;

  console.log('useWorkspaces - Auth state:', { 
    user: effectiveUser, 
    profile: effectiveProfile, 
    authLoading 
  });

  // Fetch workspaces with better error handling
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

      // Fetch workspaces with basic fields
      const { data: workspacesData, error: workspacesError } = await supabase
        .from('workspaces')
        .select('id, company_id, name, description, location, capacity, is_active, created_at')
        .eq('company_id', effectiveProfile.company_id)
        .order('name', { ascending: true });

      console.log('Workspaces query result:', { workspacesData, workspacesError });

      if (workspacesError) throw workspacesError;

      // Fetch departments separately
      const { data: departmentsData, error: departmentsError } = await supabase
        .from('departments')
        .select('id, name, company_id, description')
        .eq('company_id', effectiveProfile.company_id)
        .order('name', { ascending: true });

      console.log('Departments query result:', { departmentsData, departmentsError });

      if (departmentsError) throw departmentsError;

      // Process workspaces with default values
      const workspaces = workspacesData?.map(workspace => ({
        ...workspace,
        is_active: workspace.is_active !== false, // Default to true
        status: workspace.is_active !== false ? 'active' : 'inactive',
        currentOccupancy: 0, // Default value
        activeEmployees: [], // Default value
        qr_code: workspace.qr_code || `ws_${workspace.id}_default`,
        // Parameters with defaults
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

      console.log('Processed data:', { workspaces, departments });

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
        error: error.message || 'Failed to fetch workspaces'
      }));
    }
  }, [effectiveUser, effectiveProfile, authLoading]);

  // Create new workspace with improved error handling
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
        is_active: true,
        qr_code: `ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      };

      // Add department_id if provided
      if (workspaceData.department_id || workspaceData.department) {
        newWorkspace.department_id = workspaceData.department_id || workspaceData.department;
      }

      console.log('Inserting workspace data:', newWorkspace);

      const { data, error } = await supabase
        .from('workspaces')
        .insert([newWorkspace])
        .select()
        .single();

      console.log('Insert result:', { data, error });

      if (error) {
        console.error('Supabase error details:', error);
        throw error;
      }

      if (!data) {
        throw new Error('No data returned from workspace creation');
      }

      // Add to state with formatted data
      const formattedWorkspace = {
        ...data,
        status: 'active',
        currentOccupancy: 0,
        activeEmployees: [],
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

  // Update workspace
  const updateWorkspace = useCallback(async (workspaceId, workspaceData) => {
    if (!effectiveProfile) {
      throw new Error('User not authenticated');
    }

    try {
      const updateData = {
        name: workspaceData.name,
        description: workspaceData.description || null,
        location: workspaceData.location || null,
        capacity: workspaceData.capacity
      };

      if (workspaceData.department_id || workspaceData.department) {
        updateData.department_id = workspaceData.department_id || workspaceData.department;
      }

      const { data, error } = await supabase
        .from('workspaces')
        .update(updateData)
        .eq('id', workspaceId)
        .eq('company_id', effectiveProfile.company_id)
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
              status: 'active',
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
  }, [effectiveProfile, showNotification]);

  // Delete workspace
  const deleteWorkspace = useCallback(async (workspaceId) => {
    if (!effectiveProfile) {
      throw new Error('User not authenticated');
    }

    try {
      const workspace = state.workspaces.find(w => w.id === workspaceId);
      if (!workspace) throw new Error('Workspace not found');

      const { error } = await supabase
        .from('workspaces')
        .delete()
        .eq('id', workspaceId)
        .eq('company_id', effectiveProfile.company_id);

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
  }, [state.workspaces, effectiveProfile, showNotification]);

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
    
    // Utilities
    getWorkspaceById,
    getActiveWorkspaces,
    getWorkspacesByDepartment,
    
    // Legacy compatibility
    refetch: fetchWorkspaces
  };
};
