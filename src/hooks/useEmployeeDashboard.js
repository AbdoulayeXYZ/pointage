import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export const useEmployeeDashboard = (refreshInterval = 30000) => {
  const { user, profile } = useAuth();
  const { showNotification } = useNotifications();
  
  const [state, setState] = useState({
    loading: true,
    error: null,
    workspaces: [],
    notifications: [],
    dashboardStats: null,
    lastRefresh: null
  });

  // Fetch all dashboard data
  const fetchDashboardData = useCallback(async () => {
    if (!user || !profile) return;
    
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));

      // Parallel fetch of dashboard data
      const [
        workspacesResult,
        notificationsResult,
        statsResult
      ] = await Promise.allSettled([
        // Fetch workspaces
        supabase
          .from('workspaces')
          .select('*')
          .eq('company_id', profile.company_id)
          .eq('is_active', true),
          
        // Fetch notifications
        supabase
          .from('notifications')
          .select('*')
          .eq('user_id', user.id)
          .eq('is_read', false)
          .order('created_at', { ascending: false })
          .limit(10),
          
        // Fetch dashboard stats
        supabase
          .rpc('get_employee_dashboard_stats', {
            employee_id: user.id,
            target_date: new Date().toISOString().split('T')[0]
          })
      ]);

      // Process results
      const workspaces = workspacesResult.status === 'fulfilled' 
        ? workspacesResult.value.data || [] 
        : [];
        
      const notifications = notificationsResult.status === 'fulfilled' 
        ? notificationsResult.value.data || [] 
        : [];
        
      const dashboardStats = statsResult.status === 'fulfilled' 
        ? statsResult.value.data || null 
        : null;

      // Check for errors
      const errors = [workspacesResult, notificationsResult, statsResult]
        .filter(result => result.status === 'rejected')
        .map(result => result.reason.message);

      if (errors.length > 0) {
        console.warn('Some dashboard data failed to load:', errors);
      }

      setState(prev => ({
        ...prev,
        loading: false,
        workspaces,
        notifications,
        dashboardStats,
        lastRefresh: new Date(),
        error: errors.length === 3 ? errors[0] : null // Only show error if all requests failed
      }));

    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setState(prev => ({
        ...prev,
        loading: false,
        error: error.message
      }));
    }
  }, [user, profile]);

  // Initial load
  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  // Auto-refresh interval
  useEffect(() => {
    if (!refreshInterval || refreshInterval <= 0) return;

    const interval = setInterval(() => {
      fetchDashboardData();
    }, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, fetchDashboardData]);

  // Mark notification as read
  const markNotificationAsRead = useCallback(async (notificationId) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('id', notificationId);

      if (error) throw error;

      setState(prev => ({
        ...prev,
        notifications: prev.notifications.filter(n => n.id !== notificationId)
      }));

    } catch (error) {
      console.error('Error marking notification as read:', error);
      showNotification('Erreur lors de la mise à jour de la notification', 'error');
    }
  }, [showNotification]);

  // Mark all notifications as read
  const markAllNotificationsAsRead = useCallback(async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ is_read: true })
        .eq('user_id', user.id)
        .eq('is_read', false);

      if (error) throw error;

      setState(prev => ({
        ...prev,
        notifications: []
      }));

      showNotification('Toutes les notifications ont été marquées comme lues', 'success');

    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      showNotification('Erreur lors de la mise à jour des notifications', 'error');
    }
  }, [user?.id, showNotification]);

  // Get dashboard statistics
  const getDashboardStats = useCallback(() => {
    if (!state.dashboardStats) {
      return {
        totalWorkspaces: state.workspaces.length,
        unreadNotifications: state.notifications.length,
        todayWorkTime: 0,
        todayPauseTime: 0,
        activeSessions: 0
      };
    }

    return state.dashboardStats;
  }, [state.dashboardStats, state.workspaces.length, state.notifications.length]);

  return {
    // Data
    workspaces: state.workspaces,
    notifications: state.notifications,
    dashboardStats: getDashboardStats(),
    
    // States
    loading: state.loading,
    error: state.error,
    lastRefresh: state.lastRefresh,
    
    // Actions
    refreshDashboard: fetchDashboardData,
    markNotificationAsRead,
    markAllNotificationsAsRead
  };
};
