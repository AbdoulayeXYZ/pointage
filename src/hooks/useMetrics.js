import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export const useMetrics = (filters = {}) => {
  const [metrics, setMetrics] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { showNotification } = useNotifications();

  // Calculate metrics from raw data
  const calculateMetrics = async (filters) => {
    setIsLoading(true);
    setError(null);

    try {
      // Build date range filter
      const dateFilter = filters.dateRange || {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(), // Last 30 days
        end: new Date().toISOString()
      };

      // Get work sessions with related data
      let workSessionsQuery = supabase
        .from('work_sessions')
        .select(`
          *,
          profile:profiles!work_sessions_user_id_fkey (
            id,
            first_name,
            last_name,
            department_id,
            department:departments!profiles_department_id_fkey (
              id,
              name
            )
          ),
          workspace:workspaces!work_sessions_workspace_id_fkey (
            id,
            name,
            type
          )
        `)
        .gte('check_in', dateFilter.start)
        .lte('check_in', dateFilter.end);

      // Apply additional filters
      if (filters.departmentId) {
        workSessionsQuery = workSessionsQuery.eq('profile.department_id', filters.departmentId);
      }
      if (filters.employeeId) {
        workSessionsQuery = workSessionsQuery.eq('user_id', filters.employeeId);
      }
      if (filters.workspaceId) {
        workSessionsQuery = workSessionsQuery.eq('workspace_id', filters.workspaceId);
      }

      const { data: workSessions, error: sessionsError } = await workSessionsQuery;

      if (sessionsError) throw sessionsError;

      // Calculate total hours
      const totalMinutes = workSessions.reduce((acc, session) => {
        if (session.check_out) {
          const checkIn = new Date(session.check_in);
          const checkOut = new Date(session.check_out);
          return acc + Math.max(0, (checkOut - checkIn) / (1000 * 60));
        }
        return acc;
      }, 0);

      const totalHours = Math.round(totalMinutes / 60);

      // Calculate overtime hours (assuming 8h/day standard)
      const standardWorkMinutes = workSessions.length * 8 * 60; // 8 hours per session in minutes
      const overtimeMinutes = Math.max(0, totalMinutes - standardWorkMinutes);
      const overtimeHours = Math.round(overtimeMinutes / 60);

      // Calculate attendance rate
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .eq('is_active', true);

      if (profilesError) throw profilesError;

      const totalEmployees = profiles.length;
      const workingDays = Math.ceil((new Date(dateFilter.end) - new Date(dateFilter.start)) / (1000 * 60 * 60 * 24));
      const expectedSessions = totalEmployees * workingDays;
      const actualSessions = workSessions.length;
      const attendanceRate = expectedSessions > 0 ? (actualSessions / expectedSessions) * 100 : 0;

      // Calculate productivity (based on completed sessions vs expected)
      const completedSessions = workSessions.filter(session => session.check_out).length;
      const productivityRate = actualSessions > 0 ? (completedSessions / actualSessions) * 100 : 0;

      // Get previous period data for comparison
      const previousPeriodStart = new Date(new Date(dateFilter.start).getTime() - (new Date(dateFilter.end) - new Date(dateFilter.start)));
      const previousPeriodEnd = new Date(dateFilter.start);

      const { data: previousSessions } = await supabase
        .from('work_sessions')
        .select('*')
        .gte('check_in', previousPeriodStart.toISOString())
        .lte('check_in', previousPeriodEnd.toISOString());

      // Calculate previous period metrics for comparison
      const previousTotalMinutes = previousSessions?.reduce((acc, session) => {
        if (session.check_out) {
          const checkIn = new Date(session.check_in);
          const checkOut = new Date(session.check_out);
          return acc + Math.max(0, (checkOut - checkIn) / (1000 * 60));
        }
        return acc;
      }, 0) || 0;

      const previousTotalHours = Math.round(previousTotalMinutes / 60);
      const previousOvertimeMinutes = Math.max(0, previousTotalMinutes - (previousSessions?.length || 0) * 8 * 60);
      const previousOvertimeHours = Math.round(previousOvertimeMinutes / 60);

      // Calculate changes
      const totalHoursChange = previousTotalHours > 0 ? ((totalHours - previousTotalHours) / previousTotalHours) * 100 : 0;
      const overtimeChange = previousOvertimeHours > 0 ? ((overtimeHours - previousOvertimeHours) / previousOvertimeHours) * 100 : 0;

      const metricsData = {
        totalHours: {
          value: totalHours,
          formatted: `${totalHours}h`,
          change: Math.round(totalHoursChange),
          changeType: totalHoursChange >= 0 ? 'positive' : 'negative'
        },
        overtimeHours: {
          value: overtimeHours,
          formatted: `${overtimeHours}h`,
          change: Math.round(overtimeChange),
          changeType: overtimeChange <= 0 ? 'positive' : 'negative' // Less overtime is better
        },
        attendanceRate: {
          value: Math.round(attendanceRate * 10) / 10,
          formatted: `${Math.round(attendanceRate * 10) / 10}%`,
          change: 0, // Would need historical data for comparison
          changeType: 'neutral'
        },
        productivityRate: {
          value: Math.round(productivityRate * 10) / 10,
          formatted: `${Math.round(productivityRate * 10) / 10}%`,
          change: 0, // Would need historical data for comparison
          changeType: 'neutral'
        },
        totalSessions: workSessions.length,
        activeSessions: workSessions.filter(s => !s.check_out).length,
        totalEmployees,
        period: {
          start: dateFilter.start,
          end: dateFilter.end,
          days: workingDays
        }
      };

      setMetrics(metricsData);

    } catch (err) {
      console.error('Error calculating metrics:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de calculer les métriques'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Get metric cards data formatted for display
  const getMetricCards = () => {
    if (!metrics) return [];

    return [
      {
        title: 'Heures totales',
        value: metrics.totalHours.formatted,
        change: `${metrics.totalHours.change >= 0 ? '+' : ''}${metrics.totalHours.change}%`,
        changeType: metrics.totalHours.changeType,
        icon: 'Clock'
      },
      {
        title: 'Heures supplémentaires',
        value: metrics.overtimeHours.formatted,
        change: `${metrics.overtimeHours.change >= 0 ? '+' : ''}${metrics.overtimeHours.change}%`,
        changeType: metrics.overtimeHours.changeType,
        icon: 'TrendingUp'
      },
      {
        title: 'Taux de présence',
        value: metrics.attendanceRate.formatted,
        change: `${metrics.attendanceRate.change >= 0 ? '+' : ''}${metrics.attendanceRate.change}%`,
        changeType: metrics.attendanceRate.changeType,
        icon: 'Users'
      },
      {
        title: 'Productivité',
        value: metrics.productivityRate.formatted,
        change: `${metrics.productivityRate.change >= 0 ? '+' : ''}${metrics.productivityRate.change}%`,
        changeType: metrics.productivityRate.changeType,
        icon: 'BarChart3'
      }
    ];
  };

  // Initialize data on mount or filter change
  useEffect(() => {
    calculateMetrics(filters);
  }, [JSON.stringify(filters)]);

  return {
    metrics,
    isLoading,
    error,
    getMetricCards,
    refreshMetrics: () => calculateMetrics(filters)
  };
};
