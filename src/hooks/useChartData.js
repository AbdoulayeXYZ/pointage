import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export const useChartData = (filters = {}) => {
  const [chartData, setChartData] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { showNotification } = useNotifications();

  // Generate chart data from work sessions
  const generateChartData = async (filters) => {
    setIsLoading(true);
    setError(null);

    try {
      const dateFilter = filters.dateRange || {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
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

      // Apply filters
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

      // Generate weekly hours data
      const weeklyHours = generateWeeklyHoursData(workSessions);

      // Generate department productivity data
      const departmentProductivity = await generateDepartmentProductivityData(workSessions, filters);

      // Generate workspace utilization data
      const workspaceUtilization = generateWorkspaceUtilizationData(workSessions);

      // Generate attendance trends
      const attendanceTrends = generateAttendanceTrendsData(workSessions, dateFilter);

      setChartData({
        weeklyHours,
        departmentProductivity,
        workspaceUtilization,
        attendanceTrends,
        lastUpdated: new Date().toISOString()
      });

    } catch (err) {
      console.error('Error generating chart data:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de générer les données des graphiques'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Generate weekly hours breakdown
  const generateWeeklyHoursData = (sessions) => {
    const daysOfWeek = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
    const shortDays = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    
    const hoursByDay = new Array(7).fill(0);

    sessions.forEach(session => {
      if (session.check_out) {
        const checkIn = new Date(session.check_in);
        const checkOut = new Date(session.check_out);
        const dayOfWeek = checkIn.getDay();
        const hours = (checkOut - checkIn) / (1000 * 60 * 60);
        hoursByDay[dayOfWeek] += hours;
      }
    });

    return shortDays.map((day, index) => ({
      name: day,
      value: Math.round(hoursByDay[index])
    }));
  };

  // Generate department productivity data
  const generateDepartmentProductivityData = async (sessions, filters) => {
    try {
      // Get all departments
      const { data: departments, error: deptError } = await supabase
        .from('departments')
        .select('id, name')
        .eq('is_active', true);

      if (deptError) throw deptError;

      const departmentStats = departments.map(dept => {
        const deptSessions = sessions.filter(session => 
          session.profile?.department?.id === dept.id
        );

        const totalSessions = deptSessions.length;
        const completedSessions = deptSessions.filter(session => session.check_out).length;
        const productivity = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

        return {
          name: dept.name,
          value: productivity
        };
      });

      return departmentStats.filter(dept => dept.value > 0);
    } catch (error) {
      console.error('Error generating department productivity:', error);
      return [];
    }
  };

  // Generate workspace utilization data
  const generateWorkspaceUtilizationData = (sessions) => {
    const workspaceUsage = {};

    sessions.forEach(session => {
      if (session.workspace) {
        const workspaceName = session.workspace.name;
        if (!workspaceUsage[workspaceName]) {
          workspaceUsage[workspaceName] = 0;
        }
        workspaceUsage[workspaceName]++;
      }
    });

    return Object.entries(workspaceUsage)
      .map(([name, count]) => ({
        name,
        value: count
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10); // Top 10 workspaces
  };

  // Generate attendance trends over time
  const generateAttendanceTrendsData = (sessions, dateFilter) => {
    const startDate = new Date(dateFilter.start);
    const endDate = new Date(dateFilter.end);
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24));
    
    const dailyAttendance = [];
    
    for (let i = 0; i < days; i++) {
      const currentDate = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
      const dayStart = new Date(currentDate.setHours(0, 0, 0, 0));
      const dayEnd = new Date(currentDate.setHours(23, 59, 59, 999));
      
      const daySessions = sessions.filter(session => {
        const sessionDate = new Date(session.check_in);
        return sessionDate >= dayStart && sessionDate <= dayEnd;
      });

      dailyAttendance.push({
        name: currentDate.toLocaleDateString('fr-FR', { 
          month: 'short', 
          day: 'numeric' 
        }),
        date: currentDate.toISOString().split('T')[0],
        value: daySessions.length
      });
    }

    return dailyAttendance;
  };

  // Get chart data for specific chart types
  const getWeeklyHoursData = () => chartData.weeklyHours || [];
  const getDepartmentProductivityData = () => chartData.departmentProductivity || [];
  const getWorkspaceUtilizationData = () => chartData.workspaceUtilization || [];
  const getAttendanceTrendsData = () => chartData.attendanceTrends || [];

  // Initialize data on mount or filter change
  useEffect(() => {
    generateChartData(filters);
  }, [JSON.stringify(filters)]);

  return {
    chartData,
    isLoading,
    error,
    getWeeklyHoursData,
    getDepartmentProductivityData,
    getWorkspaceUtilizationData,
    getAttendanceTrendsData,
    refreshChartData: () => generateChartData(filters)
  };
};
