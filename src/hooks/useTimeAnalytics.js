import { useState, useEffect, useMemo, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from './useNotifications';
import { supabase } from '../lib/supabase';

export const useTimeAnalytics = (dateRange, filters) => {
  const { user, profile } = useAuth();
  const { showNotification } = useNotifications();
  
  const [state, setState] = useState({
    workSessions: [],
    timeCorrections: [],
    disputes: [],
    workspaces: [],
    departments: [],
    loading: true,
    error: null,
    lastRefresh: null
  });

  // Fetch all necessary data
  const fetchAnalyticsData = useCallback(async () => {
    if (!user || !profile || !dateRange?.start || !dateRange?.end) return;

    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Parallel fetch of all data
      const [
        sessionsResult,
        correctionsResult,
        disputesResult,
        workspacesResult,
        departmentsResult
      ] = await Promise.allSettled([
        // Get work sessions for the date range
        supabase
          .from('work_sessions')
          .select(`
            *,
            workspace:workspaces(id, name, location),
            breaks:session_breaks(*)
          `)
          .eq('user_id', user.id)
          .gte('clock_in_time', dateRange.start.toISOString())
          .lte('clock_in_time', dateRange.end.toISOString())
          .order('clock_in_time', { ascending: false }),

        // Get time corrections
        supabase
          .from('time_corrections')
          .select(`
            *,
            session:work_sessions(
              id, 
              workspace:workspaces(name)
            ),
            approved_by_profile:profiles!approved_by(first_name, last_name)
          `)
          .eq('user_id', user.id)
          .gte('correction_date', dateRange.start.toISOString().split('T')[0])
          .lte('correction_date', dateRange.end.toISOString().split('T')[0])
          .order('correction_date', { ascending: false }),

        // Get disputes (if table exists)
        supabase
          .from('time_disputes')
          .select(`
            *,
            session:work_sessions(
              id,
              workspace:workspaces(name)
            )
          `)
          .eq('user_id', user.id)
          .gte('dispute_date', dateRange.start.toISOString().split('T')[0])
          .lte('dispute_date', dateRange.end.toISOString().split('T')[0])
          .order('dispute_date', { ascending: false }),

        // Get workspaces
        supabase
          .from('workspaces')
          .select('id, name, location, is_active')
          .eq('company_id', profile.company_id)
          .order('name'),

        // Get departments
        supabase
          .from('departments')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .order('name')
      ]);

      // Process results
      let workSessions = [];
      if (sessionsResult.status === 'fulfilled') {
        workSessions = sessionsResult.value.data || [];
      }

      let timeCorrections = [];
      if (correctionsResult.status === 'fulfilled') {
        timeCorrections = correctionsResult.value.data || [];
      }

      let disputes = [];
      if (disputesResult.status === 'fulfilled' && disputesResult.value.data) {
        disputes = disputesResult.value.data;
      }

      let workspaces = [];
      if (workspacesResult.status === 'fulfilled') {
        workspaces = workspacesResult.value.data || [];
      }

      let departments = [];
      if (departmentsResult.status === 'fulfilled') {
        departments = departmentsResult.value.data || [];
      }

      setState({
        workSessions,
        timeCorrections,
        disputes,
        workspaces,
        departments,
        loading: false,
        error: null,
        lastRefresh: new Date()
      });

    } catch (error) {
      console.error('Error fetching analytics data:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [user, profile, dateRange]);

  // Load data when dependencies change
  useEffect(() => {
    fetchAnalyticsData();
  }, [fetchAnalyticsData]);

  // Apply filters to sessions
  const filteredSessions = useMemo(() => {
    return state.workSessions.filter(session => {
      // Workspace filter
      if (filters?.workspace !== 'all' && session.workspace?.id !== filters.workspace) {
        return false;
      }

      // Department filter
      if (filters?.department !== 'all' && session.workspace?.department_id !== filters.department) {
        return false;
      }

      // Session type filter
      if (filters?.sessionType !== 'all') {
        if (filters.sessionType === 'completed' && session.status !== 'completed') return false;
        if (filters.sessionType === 'active' && session.status !== 'active') return false;
        if (filters.sessionType === 'paused' && session.status !== 'paused') return false;
      }

      return true;
    });
  }, [state.workSessions, filters]);

  // Calculate daily analytics
  const dailyAnalytics = useMemo(() => {
    const dailyMap = new Map();

    filteredSessions.forEach(session => {
      const date = new Date(session.clock_in_time).toDateString();
      
      if (!dailyMap.has(date)) {
        dailyMap.set(date, {
          date: new Date(session.clock_in_time),
          sessions: [],
          workspaces: new Map(),
          totalMinutes: 0,
          breakMinutes: 0,
          corrections: [],
          disputes: []
        });
      }

      const dayData = dailyMap.get(date);
      
      // Add session
      const sessionDuration = session.clock_out_time 
        ? Math.round((new Date(session.clock_out_time) - new Date(session.clock_in_time)) / 1000 / 60)
        : 0;

      dayData.sessions.push({
        id: session.id,
        startTime: new Date(session.clock_in_time).toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        endTime: session.clock_out_time ? new Date(session.clock_out_time).toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }) : null,
        duration: sessionDuration,
        workspace: session.workspace?.name || 'Espace inconnu',
        status: session.status
      });

      // Add to workspace totals
      const workspaceName = session.workspace?.name || 'Espace inconnu';
      const currentWorkspaceTime = dayData.workspaces.get(workspaceName) || 0;
      dayData.workspaces.set(workspaceName, currentWorkspaceTime + sessionDuration);

      // Add to total time
      dayData.totalMinutes += sessionDuration;

      // Add break time
      const breakTime = session.total_break_time || 0;
      dayData.breakMinutes += breakTime;
    });

    // Add corrections and disputes to daily data
    state.timeCorrections.forEach(correction => {
      const date = new Date(correction.correction_date).toDateString();
      if (dailyMap.has(date)) {
        dailyMap.get(date).corrections.push({
          reason: correction.reason || 'Correction de temps',
          approvedBy: correction.approved_by_profile 
            ? `${correction.approved_by_profile.first_name} ${correction.approved_by_profile.last_name}`
            : 'Système',
          status: correction.status,
          timestamp: new Date(correction.created_at)
        });
      }
    });

    state.disputes.forEach(dispute => {
      const date = new Date(dispute.dispute_date).toDateString();
      if (dailyMap.has(date)) {
        dailyMap.get(date).disputes.push({
          reason: dispute.reason || 'Contestation de temps',
          status: dispute.status || 'En attente',
          timestamp: new Date(dispute.created_at)
        });
      }
    });

    // Convert to array and format workspaces
    return Array.from(dailyMap.values()).map(dayData => ({
      ...dayData,
      workspaces: Array.from(dayData.workspaces.entries()).map(([name, duration]) => ({
        name,
        duration
      }))
    })).sort((a, b) => b.date - a.date);
  }, [filteredSessions, state.timeCorrections, state.disputes]);

  // Calculate weekly analytics
  const weeklyAnalytics = useMemo(() => {
    const weeklyData = [];
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay() + 1); // Monday

    for (let i = 0; i < 7; i++) {
      const day = new Date(startOfWeek);
      day.setDate(startOfWeek.getDate() + i);
      
      const dayString = day.toDateString();
      const dayData = dailyAnalytics.find(d => d.date.toDateString() === dayString);
      
      weeklyData.push({
        name: day.toLocaleDateString('fr-FR', { weekday: 'short' }),
        value: dayData?.totalMinutes || 0,
        date: day
      });
    }

    return weeklyData;
  }, [dailyAnalytics]);

  // Calculate workspace distribution
  const workspaceDistribution = useMemo(() => {
    const workspaceMap = new Map();
    let totalMinutes = 0;

    filteredSessions.forEach(session => {
      const workspaceName = session.workspace?.name || 'Espace inconnu';
      const duration = session.clock_out_time 
        ? Math.round((new Date(session.clock_out_time) - new Date(session.clock_in_time)) / 1000 / 60)
        : 0;

      workspaceMap.set(workspaceName, (workspaceMap.get(workspaceName) || 0) + duration);
      totalMinutes += duration;
    });

    return Array.from(workspaceMap.entries()).map(([name, value]) => ({
      name,
      value,
      total: totalMinutes,
      percentage: totalMinutes > 0 ? Math.round((value / totalMinutes) * 100) : 0
    })).sort((a, b) => b.value - a.value);
  }, [filteredSessions]);

  // Calculate monthly summary
  const monthlySummary = useMemo(() => {
    const totalHours = Math.floor(dailyAnalytics.reduce((sum, day) => sum + day.totalMinutes, 0) / 60);
    const totalMinutes = dailyAnalytics.reduce((sum, day) => sum + day.totalMinutes, 0) % 60;
    
    const totalBreakHours = Math.floor(dailyAnalytics.reduce((sum, day) => sum + day.breakMinutes, 0) / 60);
    const totalBreakMinutes = dailyAnalytics.reduce((sum, day) => sum + day.breakMinutes, 0) % 60;

    // Assume 8 hours/day standard
    const expectedMinutes = dailyAnalytics.length * 8 * 60;
    const actualMinutes = dailyAnalytics.reduce((sum, day) => sum + day.totalMinutes, 0);
    const overtimeMinutes = Math.max(0, actualMinutes - expectedMinutes);
    
    const approvedCorrections = state.timeCorrections.filter(c => c.status === 'approved').length;
    
    return {
      totalHours: `${totalHours}h ${totalMinutes}min`,
      totalBreakTime: `${totalBreakHours}h ${totalBreakMinutes}min`,
      overtimeHours: `${Math.floor(overtimeMinutes / 60)}h ${overtimeMinutes % 60}min`,
      approvedCorrections
    };
  }, [dailyAnalytics, state.timeCorrections]);

  // Submit dispute
  const submitDispute = useCallback(async (disputeData) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('time_disputes')
        .insert({
          user_id: user.id,
          dispute_date: disputeData.date,
          reason: disputeData.reason,
          description: disputeData.description,
          status: 'pending',
          created_at: new Date().toISOString()
        });

      if (error) throw error;

      showNotification('Contestation soumise avec succès', 'success');
      fetchAnalyticsData(); // Refresh data
      
    } catch (error) {
      console.error('Error submitting dispute:', error);
      showNotification('Erreur lors de la soumission', 'error');
      throw error;
    }
  }, [user, showNotification, fetchAnalyticsData]);

  // Export data
  const exportData = useCallback(async (format, dateRange, filters) => {
    try {
      const exportData = {
        dateRange: {
          start: dateRange.start.toISOString(),
          end: dateRange.end.toISOString()
        },
        filters,
        summary: monthlySummary,
        dailyData: dailyAnalytics,
        workspaceDistribution,
        sessions: filteredSessions.map(session => ({
          date: session.clock_in_time,
          workspace: session.workspace?.name,
          clockIn: session.clock_in_time,
          clockOut: session.clock_out_time,
          duration: session.clock_out_time 
            ? Math.round((new Date(session.clock_out_time) - new Date(session.clock_in_time)) / 1000 / 60)
            : 0,
          breakTime: session.total_break_time || 0,
          status: session.status
        }))
      };

      if (format === 'json') {
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { 
          type: 'application/json' 
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `time_analytics_${new Date().toISOString().split('T')[0]}.json`;
        link.click();
        URL.revokeObjectURL(url);
      } else if (format === 'csv') {
        // Convert to CSV format
        const csvData = filteredSessions.map(session => ({
          Date: new Date(session.clock_in_time).toLocaleDateString('fr-FR'),
          Workspace: session.workspace?.name || '',
          'Heure d\'entrée': new Date(session.clock_in_time).toLocaleTimeString('fr-FR'),
          'Heure de sortie': session.clock_out_time 
            ? new Date(session.clock_out_time).toLocaleTimeString('fr-FR') 
            : '',
          'Durée (min)': session.clock_out_time 
            ? Math.round((new Date(session.clock_out_time) - new Date(session.clock_in_time)) / 1000 / 60)
            : 0,
          'Pause (min)': session.total_break_time || 0,
          Status: session.status
        }));

        const headers = Object.keys(csvData[0] || {});
        const csvContent = [
          headers.join(','),
          ...csvData.map(row => headers.map(header => `"${row[header]}"`).join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `time_analytics_${new Date().toISOString().split('T')[0]}.csv`;
        link.click();
        URL.revokeObjectURL(url);
      }

      showNotification(`Données exportées au format ${format.toUpperCase()}`, 'success');
      
    } catch (error) {
      console.error('Error exporting data:', error);
      showNotification('Erreur lors de l\'export', 'error');
      throw error;
    }
  }, [filteredSessions, dailyAnalytics, workspaceDistribution, monthlySummary, showNotification]);

  return {
    // Raw data
    workSessions: state.workSessions,
    timeCorrections: state.timeCorrections,
    disputes: state.disputes,
    workspaces: state.workspaces,
    departments: state.departments,
    
    // Processed data
    dailyAnalytics,
    weeklyAnalytics,
    workspaceDistribution,
    monthlySummary,
    
    // Filtered data
    filteredSessions,
    
    // States
    loading: state.loading,
    error: state.error,
    lastRefresh: state.lastRefresh,
    
    // Actions
    refreshData: fetchAnalyticsData,
    submitDispute,
    exportData
  };
};
