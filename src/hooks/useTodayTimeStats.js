import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export const useTodayTimeStats = (refreshInterval = 60000) => {
  const { user } = useAuth();
  
  const [state, setState] = useState({
    loading: true,
    error: null,
    timeData: null,
    sessions: [],
    lastRefresh: null
  });

  // Fetch today's time statistics
  const fetchTodayStats = useCallback(async () => {
    if (!user) return;

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      const today = new Date().toISOString().split('T')[0];

      // Fetch today's sessions
      const { data: sessions, error: sessionsError } = await supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(name, location)
        `)
        .eq('user_id', user.id)
        .gte('start_time', `${today}T00:00:00.000Z`)
        .lte('start_time', `${today}T23:59:59.999Z`)
        .order('start_time', { ascending: true });

      if (sessionsError) throw sessionsError;

      // Calculate statistics
      const timeStats = calculateTimeStats(sessions || []);

      setState(prev => ({
        ...prev,
        loading: false,
        timeData: timeStats,
        sessions: sessions || [],
        lastRefresh: new Date()
      }));

    } catch (error) {
      console.error('Error fetching today stats:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [user]);

  // Calculate time statistics from sessions
  const calculateTimeStats = useCallback((sessions) => {
    if (!sessions || sessions.length === 0) {
      return {
        totalHours: 0,
        totalPauseTime: 0,
        workingTime: 0,
        expectedHours: 8, // Default expected hours
        overtime: 0,
        sessionsCount: 0,
        lastClockIn: null,
        lastClockOut: null,
        efficiency: 0,
        currentSessionDuration: 0
      };
    }

    let totalWorkDuration = 0;
    let totalPauseDuration = 0;
    let completedSessions = 0;
    let lastClockIn = null;
    let lastClockOut = null;
    let currentSessionDuration = 0;

    sessions.forEach(session => {
      // Work duration
      if (session.working_duration) {
        totalWorkDuration += session.working_duration;
      } else if (session.status === 'active' || session.status === 'paused') {
        // Calculate current session duration
        const startTime = new Date(session.start_time);
        const now = new Date();
        const sessionDuration = Math.floor((now - startTime) / 1000);
        const pauseDuration = session.pause_duration || 0;
        const workDuration = sessionDuration - pauseDuration;
        
        totalWorkDuration += Math.max(0, workDuration);
        currentSessionDuration = workDuration;
      }

      // Pause duration
      if (session.pause_duration) {
        totalPauseDuration += session.pause_duration;
      }

      // Count completed sessions
      if (session.status === 'completed') {
        completedSessions++;
      }

      // Track clock in/out times
      if (!lastClockIn || new Date(session.start_time) > new Date(lastClockIn)) {
        lastClockIn = session.start_time;
      }
      
      if (session.end_time && (!lastClockOut || new Date(session.end_time) > new Date(lastClockOut))) {
        lastClockOut = session.end_time;
      }
    });

    // Convert to hours
    const totalHours = totalWorkDuration / 3600;
    const totalPauseHours = totalPauseDuration / 3600;
    const expectedHours = 8; // Could be fetched from user profile/company settings
    
    // Calculate efficiency (work time vs total time)
    const totalTimeIncludingPauses = (totalWorkDuration + totalPauseDuration) / 3600;
    const efficiency = totalTimeIncludingPauses > 0 
      ? Math.round((totalHours / totalTimeIncludingPauses) * 100)
      : 0;

    // Calculate overtime
    const overtime = Math.max(0, totalHours - expectedHours);

    return {
      totalHours: Math.round(totalHours * 100) / 100,
      totalPauseTime: Math.round(totalPauseHours * 100) / 100,
      workingTime: Math.round(totalHours * 100) / 100,
      expectedHours,
      overtime: Math.round(overtime * 100) / 100,
      sessionsCount: sessions.length,
      lastClockIn: lastClockIn ? new Date(lastClockIn).toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }) : null,
      lastClockOut: lastClockOut ? new Date(lastClockOut).toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
      }) : null,
      efficiency: Math.max(0, Math.min(100, efficiency)),
      currentSessionDuration: Math.round((currentSessionDuration / 3600) * 100) / 100
    };
  }, []);

  // Format sessions for display
  const getFormattedSessions = useCallback(() => {
    if (!state.sessions) return [];

    return state.sessions.map(session => {
      const startTime = new Date(session.start_time);
      const endTime = session.end_time ? new Date(session.end_time) : null;
      
      let duration = 0;
      if (session.working_duration) {
        duration = session.working_duration / 3600; // Convert to hours
      } else if (session.status === 'active' || session.status === 'paused') {
        const now = new Date();
        const sessionDuration = Math.floor((now - startTime) / 1000);
        const pauseDuration = session.pause_duration || 0;
        duration = Math.max(0, (sessionDuration - pauseDuration) / 3600);
      }

      return {
        id: session.id,
        workspace: session.workspace?.name || 'Espace inconnu',
        startTime: startTime.toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        endTime: endTime ? endTime.toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }) : null,
        duration: Math.round(duration * 100) / 100,
        pauseTime: Math.round((session.pause_duration || 0) / 3600 * 100) / 100,
        status: session.status
      };
    });
  }, [state.sessions]);

  // Initial load
  useEffect(() => {
    fetchTodayStats();
  }, [fetchTodayStats]);

  // Auto-refresh
  useEffect(() => {
    if (!refreshInterval || refreshInterval <= 0) return;

    const interval = setInterval(() => {
      fetchTodayStats();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, fetchTodayStats]);

  return {
    // Data
    timeData: state.timeData,
    sessions: getFormattedSessions(),
    rawSessions: state.sessions,
    
    // States
    loading: state.loading,
    error: state.error,
    lastRefresh: state.lastRefresh,
    
    // Actions
    refreshStats: fetchTodayStats,
    
    // Computed values
    isWorkingDay: (state.sessions?.length || 0) > 0,
    hasActiveSessions: state.sessions?.some(s => s.status === 'active' || s.status === 'paused') || false,
    progressPercentage: state.timeData 
      ? Math.min((state.timeData.workingTime / state.timeData.expectedHours) * 100, 100)
      : 0
  };
};
