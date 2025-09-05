import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export const useWorkspaces = (refreshInterval = 30000) => {
  const { user, profile } = useAuth();
  const { showNotification } = useNotifications();
  
  const [state, setState] = useState({
    workspaces: [],
    departments: [],
    loading: true,
    error: null,
    lastRefresh: null
  });

  // Fetch workspaces with related data
  const fetchWorkspaces = useCallback(async () => {
    if (!user || !profile) return;
    
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Parallel fetch of workspaces and departments
      const [workspacesResult, departmentsResult] = await Promise.allSettled([
        // Fetch workspaces with current occupancy
        supabase
          .from('workspaces')
          .select(`
            *,
            department:departments(id, name),
            active_sessions:work_sessions!workspace_id(
              id,
              user_id,
              status,
              profiles!user_id(id, first_name, last_name)
            )
          `)
          .eq('company_id', profile.company_id)
          .order('name', { ascending: true }),
          
        // Fetch departments
        supabase
          .from('departments')
          .select(`
            *,
            employee_count:profiles(count)
          `)
          .eq('company_id', profile.company_id)
          .order('name', { ascending: true })
      ]);

      // Process workspaces
      let workspaces = [];
      if (workspacesResult.status === 'fulfilled') {
        workspaces = workspacesResult.value.data?.map(workspace => ({
          ...workspace,
          status: workspace.is_active ? 'active' : 'inactive',
          currentOccupancy: workspace.active_sessions?.filter(session => 
            session.status === 'active' || session.status === 'paused'
          ).length || 0,
          activeEmployees: workspace.active_sessions
            ?.filter(session => session.status === 'active' || session.status === 'paused')
            ?.map(session => ({
              id: session.profiles?.id,
              name: `${session.profiles?.first_name} ${session.profiles?.last_name}`
            })) || [],
          // Extract settings
          breakDurationLimit: workspace.settings?.break_duration_limit || 60,
          overtimeThreshold: workspace.settings?.overtime_threshold || 480,
          accessRestrictions: workspace.settings?.access_restrictions || [],
          allowedTimeSlots: workspace.settings?.allowed_time_slots || { start: "06:00", end: "22:00" },
          requiresApproval: workspace.settings?.requires_approval || false,
          autoClockOut: workspace.settings?.auto_clock_out || false,
          autoClockOutTime: workspace.settings?.auto_clock_out_time,
          lastQRGeneration: workspace.last_activity || workspace.created_at,
          qrCodeVersion: workspace.settings?.qr_version || 1
        })) || [];
      }

      // Process departments  
      let departments = [];
      if (departmentsResult.status === 'fulfilled') {
        departments = departmentsResult.value.data?.map(dept => ({
          ...dept,
          employeeCount: dept.employee_count?.[0]?.count || 0
        })) || [];
      }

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
  }, [user, profile]);

  // Create new workspace
  const createWorkspace = useCallback(async (workspaceData) => {
    if (!user || !profile) throw new Error('User not authenticated');

    try {
      const newWorkspace = {
        company_id: profile.company_id,
        department_id: workspaceData.department_id || null,
        name: workspaceData.name,
        description: workspaceData.description || null,
        location: workspaceData.location || null,
        capacity: workspaceData.capacity || 1,
        current_occupancy: 0,
        qr_code: `ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        is_active: true,
        settings: {
          break_duration_limit: workspaceData.breakDurationLimit || 60,
          overtime_threshold: workspaceData.overtimeThreshold || 480,
          access_restrictions: workspaceData.accessRestrictions || [],
          allowed_time_slots: workspaceData.allowedTimeSlots || { start: "06:00", end: "22:00" },
          requires_approval: workspaceData.requiresApproval || false,
          auto_clock_out: workspaceData.autoClockOut || false,
          auto_clock_out_time: workspaceData.autoClockOutTime || null,
          qr_version: 1
        }
      };

      const { data, error } = await supabase
        .from('workspaces')
        .insert([newWorkspace])
        .select(`
          *,
          department:departments(id, name)
        `)
        .single();

      if (error) throw error;

      // Add to state
      const formattedWorkspace = {
        ...data,
        status: 'active',
        currentOccupancy: 0,
        activeEmployees: [],
        breakDurationLimit: data.settings?.break_duration_limit || 60,
        overtimeThreshold: data.settings?.overtime_threshold || 480,
        accessRestrictions: data.settings?.access_restrictions || [],
        allowedTimeSlots: data.settings?.allowed_time_slots || { start: "06:00", end: "22:00" },
        requiresApproval: data.settings?.requires_approval || false,
        autoClockOut: data.settings?.auto_clock_out || false,
        autoClockOutTime: data.settings?.auto_clock_out_time,
        lastQRGeneration: data.created_at,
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
      showNotification('Erreur lors de la création de l\'espace', 'error');
      throw error;
    }
  }, [user, profile, showNotification]);

  // Update workspace
  const updateWorkspace = useCallback(async (workspaceId, workspaceData) => {
    try {
      const updateData = {
        name: workspaceData.name,
        description: workspaceData.description || null,
        location: workspaceData.location || null,
        capacity: workspaceData.capacity,
        department_id: workspaceData.department_id || null,
        settings: {
          break_duration_limit: workspaceData.breakDurationLimit || 60,
          overtime_threshold: workspaceData.overtimeThreshold || 480,
          access_restrictions: workspaceData.accessRestrictions || [],
          allowed_time_slots: workspaceData.allowedTimeSlots || { start: "06:00", end: "22:00" },
          requires_approval: workspaceData.requiresApproval || false,
          auto_clock_out: workspaceData.autoClockOut || false,
          auto_clock_out_time: workspaceData.autoClockOutTime || null
        },
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('workspaces')
        .update(updateData)
        .eq('id', workspaceId)
        .eq('company_id', profile.company_id)
        .select(`
          *,
          department:departments(id, name)
        `)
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
              status: data.is_active ? 'active' : 'inactive',
              breakDurationLimit: data.settings?.break_duration_limit || 60,
              overtimeThreshold: data.settings?.overtime_threshold || 480,
              accessRestrictions: data.settings?.access_restrictions || [],
              allowedTimeSlots: data.settings?.allowed_time_slots || { start: "06:00", end: "22:00" },
              requiresApproval: data.settings?.requires_approval || false,
              autoClockOut: data.settings?.auto_clock_out || false,
              autoClockOutTime: data.settings?.auto_clock_out_time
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

  // Toggle workspace status
  const toggleWorkspaceStatus = useCallback(async (workspaceId) => {
    try {
      const workspace = state.workspaces.find(w => w.id === workspaceId);
      if (!workspace) throw new Error('Workspace not found');

      const newStatus = !workspace.is_active;

      const { error } = await supabase
        .from('workspaces')
        .update({ 
          is_active: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', workspaceId)
        .eq('company_id', profile.company_id);

      if (error) throw error;

      // Update in state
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
  }, [state.workspaces, profile, showNotification]);

  // Delete workspace
  const deleteWorkspace = useCallback(async (workspaceId) => {
    try {
      const workspace = state.workspaces.find(w => w.id === workspaceId);
      if (!workspace) throw new Error('Workspace not found');

      // Check if workspace has active sessions
      if (workspace.currentOccupancy > 0) {
        throw new Error('Impossible de supprimer un espace avec des sessions actives');
      }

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

  // Bulk operations
  const bulkToggleStatus = useCallback(async (workspaceIds, status) => {
    try {
      const { error } = await supabase
        .from('workspaces')
        .update({ 
          is_active: status,
          updated_at: new Date().toISOString()
        })
        .in('id', workspaceIds)
        .eq('company_id', profile.company_id);

      if (error) throw error;

      // Update in state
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
  }, [profile, showNotification]);

  const bulkDelete = useCallback(async (workspaceIds) => {
    try {
      // Check for active sessions
      const workspacesWithActiveSessions = state.workspaces
        .filter(w => workspaceIds.includes(w.id) && w.currentOccupancy > 0)
        .map(w => w.name);

      if (workspacesWithActiveSessions.length > 0) {
        throw new Error(
          `Impossible de supprimer les espaces avec sessions actives: ${workspacesWithActiveSessions.join(', ')}`
        );
      }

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
  }, [state.workspaces, profile, showNotification]);

  // Generate QR codes
  const generateQRCodes = useCallback(async (workspaceIds) => {
    try {
      // Update QR code versions and regenerate codes
      const updates = workspaceIds.map(id => {
        const workspace = state.workspaces.find(w => w.id === id);
        return {
          id,
          qr_code: `ws_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          settings: {
            ...(workspace?.settings || {}),
            qr_version: (workspace?.qrCodeVersion || 0) + 1
          },
          last_activity: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
      });

      for (const update of updates) {
        const { error } = await supabase
          .from('workspaces')
          .update(update)
          .eq('id', update.id)
          .eq('company_id', profile.company_id);

        if (error) throw error;
      }

      // Update in state  
      setState(prev => ({
        ...prev,
        workspaces: prev.workspaces.map(w => {
          const update = updates.find(u => u.id === w.id);
          return update 
            ? { 
                ...w, 
                qr_code: update.qr_code,
                qrCodeVersion: update.settings.qr_version,
                lastQRGeneration: update.last_activity
              }
            : w;
        })
      }));

      showNotification(
        `QR codes générés pour ${workspaceIds.length} espace(s)`,
        'success'
      );

      return workspaceIds;

    } catch (error) {
      console.error('Error generating QR codes:', error);
      showNotification('Erreur lors de la génération des QR codes', 'error');
      throw error;
    }
  }, [state.workspaces, profile, showNotification]);

  // Initial load
  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  // Auto-refresh
  useEffect(() => {
    if (!refreshInterval || refreshInterval <= 0) return;

    const interval = setInterval(() => {
      fetchWorkspaces();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, fetchWorkspaces]);

  // Get filtered workspaces
  const getFilteredWorkspaces = useCallback((searchQuery, statusFilter, departmentFilter) => {
    return state.workspaces.filter(workspace => {
      const matchesSearch = workspace.name?.toLowerCase().includes(searchQuery?.toLowerCase()) ||
                           workspace.location?.toLowerCase().includes(searchQuery?.toLowerCase());
      const matchesStatus = statusFilter === 'all' || workspace.status === statusFilter;
      const matchesDepartment = departmentFilter === 'all' || 
                               workspace.department?.name?.toLowerCase() === departmentFilter ||
                               (departmentFilter === '' && !workspace.department);
      
      return matchesSearch && matchesStatus && matchesDepartment;
    });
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
    refreshWorkspaces: fetchWorkspaces,
    createWorkspace,
    updateWorkspace,
    deleteWorkspace,
    toggleWorkspaceStatus,
    bulkToggleStatus,
    bulkDelete,
    generateQRCodes,
    
    // Utilities
    getFilteredWorkspaces
  };
};
