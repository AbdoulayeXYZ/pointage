import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export const useWorkSession = () => {
  const { user } = useAuth();
  const { showNotification } = useNotifications();
  const timerRef = useRef(null);
  
  const [state, setState] = useState({
    activeSession: null,
    loading: false,
    error: null,
    isTimerRunning: false,
    currentTime: new Date()
  });

  // Update current time every second
  useEffect(() => {
    const updateTime = () => {
      setState(prev => ({ ...prev, currentTime: new Date() }));
    };

    timerRef.current = setInterval(updateTime, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Fetch active session
  const fetchActiveSession = useCallback(async () => {
    if (!user) return;

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      const { data: sessionData, error } = await supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(
            id,
            name,
            location,
            capacity,
            current_occupancy
          )
        `)
        .eq('user_id', user.id)
        .in('status', ['active', 'paused'])
        .order('start_time', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      setState(prev => ({
        ...prev,
        activeSession: sessionData,
        loading: false,
        isTimerRunning: sessionData?.status === 'active'
      }));

    } catch (error) {
      console.error('Error fetching active session:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [user]);

  // Calculate session duration
  const getSessionDuration = useCallback(() => {
    if (!state.activeSession) return 0;

    const startTime = new Date(state.activeSession.start_time);
    const now = state.currentTime;
    const totalSeconds = Math.floor((now - startTime) / 1000);
    
    return Math.max(0, totalSeconds - (state.activeSession.pause_duration || 0));
  }, [state.activeSession, state.currentTime]);

  // Calculate pause duration
  const getCurrentPauseDuration = useCallback(() => {
    if (!state.activeSession || state.activeSession.status !== 'paused') return 0;

    if (!state.activeSession.pause_start_time) return 0;

    const pauseStart = new Date(state.activeSession.pause_start_time);
    const now = state.currentTime;
    return Math.floor((now - pauseStart) / 1000);
  }, [state.activeSession, state.currentTime]);

  // Start a new work session
  const startSession = useCallback(async (workspaceId) => {
    if (!user || !workspaceId) {
      throw new Error('Utilisateur ou espace de travail manquant');
    }

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Check if workspace exists and is available
      const { data: workspace, error: workspaceError } = await supabase
        .from('workspaces')
        .select('*')
        .eq('id', workspaceId)
        .single();

      if (workspaceError || !workspace) {
        throw new Error('Espace de travail introuvable');
      }

      if (!workspace.is_active) {
        throw new Error('Cet espace de travail n\'est pas disponible');
      }

      // Create new session using RPC function
      const { data: sessionId, error: sessionError } = await supabase
        .rpc('start_work_session', {
          p_workspace_id: workspaceId,
          p_check_in_method: 'qr_code',
          p_location: null,
          p_degraded_mode: false,
          p_justification: null
        });

      if (sessionError) throw sessionError;

      // Fetch the created session
      const { data: sessionData, error: fetchError } = await supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(
            id,
            name,
            location,
            capacity,
            current_occupancy
          )
        `)
        .eq('id', sessionId)
        .single();

      if (fetchError) throw fetchError;

      // Workspace occupancy is handled by the RPC function

      setState(prev => ({
        ...prev,
        activeSession: sessionData,
        loading: false,
        isTimerRunning: true
      }));

      showNotification(`Session démarrée dans ${workspace.name}`, 'success');

    } catch (error) {
      console.error('Error starting session:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
      throw error;
    }
  }, [user, showNotification]);

  // Pause current session
  const pauseSession = useCallback(async () => {
    if (!state.activeSession || state.activeSession.status !== 'active') {
      throw new Error('Aucune session active à mettre en pause');
    }

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Use RPC function to start break
      const { error: breakError } = await supabase
        .rpc('start_session_break', {
          p_session_id: state.activeSession.id,
          p_break_type: 'manual',
          p_reason: null
        });

      if (breakError) throw breakError;

      // Fetch updated session
      const { data: updatedSession, error } = await supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(
            id,
            name,
            location,
            capacity,
            current_occupancy
          )
        `)
        .eq('id', state.activeSession.id)
        .single();

      if (error) throw error;

      setState(prev => ({
        ...prev,
        activeSession: updatedSession,
        loading: false,
        isTimerRunning: false
      }));

      showNotification('Session mise en pause', 'info');

    } catch (error) {
      console.error('Error pausing session:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
      throw error;
    }
  }, [state.activeSession, showNotification]);

  // Resume paused session
  const resumeSession = useCallback(async () => {
    if (!state.activeSession || state.activeSession.status !== 'paused') {
      throw new Error('Aucune session en pause à reprendre');
    }

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Use RPC function to end break
      const { error: breakError } = await supabase
        .rpc('end_session_break_by_session', {
          p_session_id: state.activeSession.id
        });

      if (breakError) throw breakError;

      // Fetch updated session
      const { data: updatedSession, error } = await supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(
            id,
            name,
            location,
            capacity,
            current_occupancy
          )
        `)
        .eq('id', state.activeSession.id)
        .single();

      if (error) throw error;

      setState(prev => ({
        ...prev,
        activeSession: updatedSession,
        loading: false,
        isTimerRunning: true
      }));

      showNotification('Session reprise', 'success');

    } catch (error) {
      console.error('Error resuming session:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
      throw error;
    }
  }, [state.activeSession, getCurrentPauseDuration, showNotification]);

  // End current session
  const endSession = useCallback(async () => {
    if (!state.activeSession) {
      throw new Error('Aucune session active à terminer');
    }

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Use RPC function to end session
      const { error: sessionError } = await supabase
        .rpc('end_work_session', {
          p_session_id: state.activeSession.id,
          p_check_out_method: 'manual',
          p_location: null
        });

      if (sessionError) throw sessionError;

      // Get final session data for display
      const startTime = new Date(state.activeSession.start_time);
      const endTime = new Date();
      const totalDuration = Math.floor((endTime - startTime) / 1000);
      const workDuration = totalDuration - (state.activeSession.pause_duration || 0);

      setState(prev => ({
        ...prev,
        activeSession: null,
        loading: false,
        isTimerRunning: false
      }));

      const hours = Math.floor(workDuration / 3600);
      const minutes = Math.floor((workDuration % 3600) / 60);
      showNotification(`Session terminée: ${hours}h ${minutes}min travaillées`, 'success');

    } catch (error) {
      console.error('Error ending session:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
      throw error;
    }
  }, [state.activeSession, getCurrentPauseDuration, showNotification]);

  // Initialize and fetch active session
  useEffect(() => {
    fetchActiveSession();
  }, [fetchActiveSession]);

  // Format duration helper
  const formatDuration = useCallback((seconds) => {
    if (!seconds || seconds < 0) return '0min 00s';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes.toString().padStart(2, '0')}min`;
    }
    return `${minutes}min ${secs.toString().padStart(2, '0')}s`;
  }, []);

  return {
    // Session data
    activeSession: state.activeSession,
    currentWorkspace: state.activeSession?.workspace || null,
    
    // Calculated values
    sessionDuration: getSessionDuration(),
    pauseDuration: state.activeSession?.total_pause_duration || 0,
    currentPauseDuration: getCurrentPauseDuration(),
    
    // States
    loading: state.loading,
    error: state.error,
    isActive: state.activeSession?.status === 'active',
    isPaused: state.activeSession?.status === 'paused',
    isTimerRunning: state.isTimerRunning,
    
    // Actions
    startSession,
    pauseSession,
    resumeSession,
    endSession,
    refreshSession: fetchActiveSession,
    
    // Helpers
    formatDuration
  };
};
