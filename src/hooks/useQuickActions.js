import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from './useNotifications';
import { supabase } from '../lib/supabase';

export const useQuickActions = () => {
  const { user, profile } = useAuth();
  const { showNotification } = useNotifications();
  
  const [contextData, setContextData] = useState({
    currentSession: null,
    availableWorkspaces: [],
    pendingCorrections: 0,
    hasEmergencyContact: false,
    companySettings: null,
    loading: true,
    error: null
  });

  // Fetch contextual data for dynamic actions
  const fetchContextData = useCallback(async () => {
    if (!user || !profile) return;

    try {
      setContextData(prev => ({ ...prev, loading: true, error: null }));

      // Parallel fetch of all needed data
      const [
        currentSessionResult,
        workspacesResult,
        correctionsResult,
        companySettingsResult
      ] = await Promise.allSettled([
        // Get current active session
        supabase
          .from('work_sessions')
          .select(`
            *,
            workspace:workspaces(id, name, location)
          `)
          .eq('user_id', user.id)
          .in('status', ['active', 'paused'])
          .order('created_at', { ascending: false })
          .limit(1)
          .single(),
          
        // Get available workspaces
        supabase
          .from('workspaces')
          .select('id, name, location, is_active')
          .eq('company_id', profile.company_id)
          .eq('is_active', true)
          .order('name'),
          
        // Get pending time corrections count
        supabase
          .from('time_corrections')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .in('status', ['pending', 'submitted']),
          
        // Get company settings for emergency contact
        supabase
          .from('companies')
          .select('settings')
          .eq('id', profile.company_id)
          .single()
      ]);

      // Process results
      let currentSession = null;
      if (currentSessionResult.status === 'fulfilled' && currentSessionResult.value.data) {
        currentSession = currentSessionResult.value.data;
      }

      let availableWorkspaces = [];
      if (workspacesResult.status === 'fulfilled') {
        availableWorkspaces = workspacesResult.value.data || [];
      }

      let pendingCorrections = 0;
      if (correctionsResult.status === 'fulfilled') {
        pendingCorrections = correctionsResult.value.count || 0;
      }

      let hasEmergencyContact = false;
      let companySettings = null;
      if (companySettingsResult.status === 'fulfilled' && companySettingsResult.value.data) {
        companySettings = companySettingsResult.value.data.settings;
        hasEmergencyContact = !!(companySettings?.emergency_contact || companySettings?.support_phone);
      }

      setContextData({
        currentSession,
        availableWorkspaces,
        pendingCorrections,
        hasEmergencyContact,
        companySettings,
        loading: false,
        error: null
      });

    } catch (error) {
      console.error('Error fetching context data:', error);
      setContextData(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [user, profile]);

  // Load context data on mount
  useEffect(() => {
    fetchContextData();
  }, [fetchContextData]);

  // Generate dynamic actions based on context
  const quickActions = useMemo(() => {
    if (!user || !profile) return [];

    const actions = [];
    
    // QR Scanner Action - Always available but contextual
    const qrAction = {
      id: 'qr-scanner',
      title: contextData.currentSession ? 'Scanner pour sortir' : 'Scanner QR Code',
      description: contextData.currentSession 
        ? `Sortir de ${contextData.currentSession.workspace?.name}`
        : 'Pointer dans un espace de travail',
      icon: 'QrCode',
      color: contextData.currentSession 
        ? 'bg-warning text-warning-foreground' 
        : 'bg-primary text-primary-foreground',
      hoverColor: contextData.currentSession 
        ? 'hover:bg-warning/90' 
        : 'hover:bg-primary/90',
      priority: 1,
      enabled: true,
      badge: contextData.currentSession ? '1' : null,
      action: 'navigate',
      target: '/qr-code-scanner'
    };
    actions.push(qrAction);

    // Workspace Change - Only if in active session and multiple workspaces available
    if (contextData.currentSession && contextData.availableWorkspaces.length > 1) {
      actions.push({
        id: 'change-workspace',
        title: 'Changer d\'espace',
        description: `${contextData.availableWorkspaces.length} espaces disponibles`,
        icon: 'ArrowRightLeft',
        color: 'bg-accent text-accent-foreground',
        hoverColor: 'hover:bg-accent/90',
        priority: 2,
        enabled: true,
        badge: contextData.availableWorkspaces.length.toString(),
        action: 'modal',
        target: 'workspace-change'
      });
    }

    // Time Corrections - Show if user has pending corrections or can create new ones
    const correctionsAction = {
      id: 'time-corrections',
      title: contextData.pendingCorrections > 0 ? 'Corrections en attente' : 'Signaler un oubli',
      description: contextData.pendingCorrections > 0 
        ? `${contextData.pendingCorrections} correction(s) à traiter`
        : 'Déclarer un pointage manqué',
      icon: contextData.pendingCorrections > 0 ? 'Clock' : 'AlertCircle',
      color: contextData.pendingCorrections > 0 
        ? 'bg-info text-info-foreground' 
        : 'bg-warning text-warning-foreground',
      hoverColor: contextData.pendingCorrections > 0 
        ? 'hover:bg-info/90' 
        : 'hover:bg-warning/90',
      priority: 3,
      enabled: true,
      badge: contextData.pendingCorrections > 0 ? contextData.pendingCorrections.toString() : null,
      action: 'navigate',
      target: '/time-corrections-approvals'
    };
    actions.push(correctionsAction);

    // Session Management - Dynamic based on current state
    const sessionAction = {
      id: 'session-management',
      title: contextData.currentSession ? 'Session en cours' : 'Historique des sessions',
      description: contextData.currentSession 
        ? `Depuis ${new Date(contextData.currentSession.clock_in_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`
        : 'Voir et modifier vos sessions',
      icon: contextData.currentSession ? 'Play' : 'Timer',
      color: contextData.currentSession 
        ? 'bg-success text-success-foreground' 
        : 'bg-secondary text-secondary-foreground',
      hoverColor: contextData.currentSession 
        ? 'hover:bg-success/90' 
        : 'hover:bg-secondary/90',
      priority: 4,
      enabled: true,
      badge: contextData.currentSession ? 'Active' : null,
      action: 'navigate',
      target: '/work-session-management'
    };
    actions.push(sessionAction);

    // Quick Clock-out - Only if in active session
    if (contextData.currentSession && contextData.currentSession.status === 'active') {
      actions.push({
        id: 'quick-clockout',
        title: 'Sortie rapide',
        description: `Terminer la session en cours`,
        icon: 'LogOut',
        color: 'bg-destructive text-destructive-foreground',
        hoverColor: 'hover:bg-destructive/90',
        priority: 2,
        enabled: true,
        action: 'function',
        target: 'quick-clockout'
      });
    }

    // Break Toggle - Only if in active session
    if (contextData.currentSession && contextData.currentSession.status === 'active') {
      actions.push({
        id: 'break-toggle',
        title: 'Prendre une pause',
        description: 'Mettre la session en pause',
        icon: 'Coffee',
        color: 'bg-info text-info-foreground',
        hoverColor: 'hover:bg-info/90',
        priority: 5,
        enabled: true,
        action: 'function',
        target: 'break-toggle'
      });
    } else if (contextData.currentSession && contextData.currentSession.status === 'paused') {
      actions.push({
        id: 'break-toggle',
        title: 'Reprendre le travail',
        description: 'Reprendre la session en pause',
        icon: 'Play',
        color: 'bg-success text-success-foreground',
        hoverColor: 'hover:bg-success/90',
        priority: 2,
        enabled: true,
        action: 'function',
        target: 'break-toggle'
      });
    }

    // Sort by priority
    return actions.sort((a, b) => a.priority - b.priority);
  }, [user, profile, contextData]);

  // Emergency contact action
  const emergencyAction = useMemo(() => {
    if (!contextData.hasEmergencyContact) return null;

    return {
      id: 'emergency',
      title: 'Urgence / Assistance',
      description: 'Contacter le support',
      icon: 'Phone',
      enabled: true,
      contact: contextData.companySettings?.emergency_contact || contextData.companySettings?.support_phone,
      action: 'emergency'
    };
  }, [contextData]);

  // Action handlers
  const handleQuickClockOut = useCallback(async () => {
    if (!contextData.currentSession) return;

    try {
      const { error } = await supabase
        .from('work_sessions')
        .update({
          clock_out_time: new Date().toISOString(),
          status: 'completed',
          updated_at: new Date().toISOString()
        })
        .eq('id', contextData.currentSession.id);

      if (error) throw error;

      showNotification('Session terminée avec succès', 'success');
      fetchContextData(); // Refresh data
      
    } catch (error) {
      console.error('Error during quick clock-out:', error);
      showNotification('Erreur lors de la sortie', 'error');
    }
  }, [contextData.currentSession, showNotification, fetchContextData]);

  const handleBreakToggle = useCallback(async () => {
    if (!contextData.currentSession) return;

    try {
      const newStatus = contextData.currentSession.status === 'active' ? 'paused' : 'active';
      const updateData = {
        status: newStatus,
        updated_at: new Date().toISOString()
      };

      // Add break start time if pausing
      if (newStatus === 'paused') {
        updateData.break_start_time = new Date().toISOString();
      } else {
        // Add break duration if resuming
        const breakStart = new Date(contextData.currentSession.break_start_time);
        const breakEnd = new Date();
        const breakDuration = Math.round((breakEnd - breakStart) / 1000 / 60); // minutes
        
        updateData.total_break_time = (contextData.currentSession.total_break_time || 0) + breakDuration;
        updateData.break_start_time = null;
      }

      const { error } = await supabase
        .from('work_sessions')
        .update(updateData)
        .eq('id', contextData.currentSession.id);

      if (error) throw error;

      const message = newStatus === 'paused' ? 'Pause commencée' : 'Travail repris';
      showNotification(message, 'success');
      fetchContextData(); // Refresh data
      
    } catch (error) {
      console.error('Error during break toggle:', error);
      showNotification('Erreur lors du changement d\'état', 'error');
    }
  }, [contextData.currentSession, showNotification, fetchContextData]);

  return {
    // Data
    quickActions,
    emergencyAction,
    contextData,
    
    // States
    loading: contextData.loading,
    error: contextData.error,
    
    // Actions
    refreshContext: fetchContextData,
    handleQuickClockOut,
    handleBreakToggle,
    
    // Computed
    hasActiveSession: !!contextData.currentSession,
    canChangeWorkspace: contextData.currentSession && contextData.availableWorkspaces.length > 1,
    hasPendingCorrections: contextData.pendingCorrections > 0
  };
};
