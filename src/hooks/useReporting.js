import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';
import { useMetrics } from './useMetrics';
import { useChartData } from './useChartData';
import { useEmployeeReports } from './useEmployeeReports';

export const useReporting = (initialFilters = {}) => {
  const [filters, setFilters] = useState({
    dateRange: {
      start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
      end: new Date().toISOString()
    },
    departmentId: null,
    employeeId: null,
    workspaceId: null,
    status: null,
    ...initialFilters
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [complianceData, setComplianceData] = useState(null);
  const [complianceLoading, setComplianceLoading] = useState(false);
  const { showNotification } = useNotifications();

  // Use specialized hooks
  const metrics = useMetrics(filters);
  const chartData = useChartData(filters);
  const employeeReports = useEmployeeReports(filters);

  // Update filters and trigger refresh
  const updateFilters = (newFilters) => {
    setFilters(prevFilters => ({
      ...prevFilters,
      ...newFilters
    }));
  };

  // Reset filters to defaults
  const resetFilters = () => {
    setFilters({
      dateRange: {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        end: new Date().toISOString()
      },
      departmentId: null,
      employeeId: null,
      workspaceId: null,
      status: null
    });
  };

  // Get filter options for UI components
  const getFilterOptions = async () => {
    try {
      // Get departments
      const { data: departments, error: deptError } = await supabase
        .from('departments')
        .select('id, name')
        .eq('is_active', true)
        .order('name');

      if (deptError) throw deptError;

      // Get workspaces
      const { data: workspaces, error: workspaceError } = await supabase
        .from('workspaces')
        .select('id, name, type')
        .eq('is_active', true)
        .order('name');

      if (workspaceError) throw workspaceError;

      // Get profiles (for manager/admin views)
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, department_id')
        .eq('is_active', true)
        .order('first_name, last_name');

      if (profileError) throw profileError;

      return {
        departments: departments.map(d => ({ value: d.id, label: d.name })),
        workspaces: workspaces.map(w => ({ value: w.id, label: `${w.name} (${w.type})` })),
        employees: profiles.map(p => ({ value: p.id, label: p.first_name, last_name, departmentId: p.department_id })),
        statusOptions: [
          { value: 'active', label: 'Actif' },
          { value: 'warning', label: 'Attention' },
          { value: 'inactive', label: 'Inactif' }
        ]
      };
    } catch (error) {
      console.error('Error fetching filter options:', error);
      return {
        departments: [],
        workspaces: [],
        employees: [],
        statusOptions: []
      };
    }
  };

  // Generate compliance data
  const generateComplianceData = async () => {
    setComplianceLoading(true);

    try {
      const dateFilter = filters.dateRange;

      // Get all work sessions in the date range
      const { data: workSessions, error: sessionsError } = await supabase
        .from('work_sessions')
        .select(`
          *,
          profile:profiles!work_sessions_user_id_fkey (
            id,
            first_name, last_name
          )
        `)
        .gte('check_in', dateFilter.start)
        .lte('check_in', dateFilter.end);

      if (sessionsError) throw sessionsError;

      // Calculate compliance metrics
      const complianceStats = {
        workingTime: calculateWorkingTimeCompliance(workSessions),
        overtime: calculateOvertimeCompliance(workSessions),
        weeklyRest: calculateWeeklyRestCompliance(workSessions)
      };

      setComplianceData(complianceStats);

    } catch (error) {
      console.error('Error generating compliance data:', error);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de calculer la conformité'
      });
    } finally {
      setComplianceLoading(false);
    }
  };

  // Calculate working time compliance (35h/week)
  const calculateWorkingTimeCompliance = (sessions) => {
    const employeeHours = {};
    
    sessions.forEach(session => {
      if (session.check_out && session.profile) {
        const profileId = session.profile.id;
        const hours = (new Date(session.check_out) - new Date(session.check_in)) / (1000 * 60 * 60);
        
        if (!employeeHours[profileId]) {
          employeeHours[profileId] = { 
            name: session.profile.first_name, last_name, 
            totalHours: 0, 
            weeks: new Set() 
          };
        }
        
        employeeHours[profileId].totalHours += hours;
        
        // Track week
        const weekStart = new Date(session.check_in);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        employeeHours[profileId].weeks.add(weekStart.toISOString().split('T')[0]);
      }
    });

    const nonCompliantEmployees = Object.values(employeeHours).filter(emp => {
      const avgWeeklyHours = emp.totalHours / emp.weeks.size;
      return avgWeeklyHours > 35; // Non-compliant if over 35h/week
    });

    return {
      status: nonCompliantEmployees.length === 0 ? 'compliant' : 'warning',
      title: 'Temps de travail',
      description: nonCompliantEmployees.length === 0 
        ? 'Conforme aux 35h/semaine'
        : `${nonCompliantEmployees.length} employé(s) dépassent 35h/semaine`,
      nonCompliantCount: nonCompliantEmployees.length,
      details: nonCompliantEmployees
    };
  };

  // Calculate overtime compliance
  const calculateOvertimeCompliance = (sessions) => {
    const employeeOvertime = {};
    
    sessions.forEach(session => {
      if (session.check_out && session.profile) {
        const profileId = session.profile.id;
        const hours = (new Date(session.check_out) - new Date(session.check_in)) / (1000 * 60 * 60);
        const overtime = Math.max(0, hours - 8); // Overtime after 8h/day
        
        if (!employeeOvertime[profileId]) {
          employeeOvertime[profileId] = { 
            name: session.profile.first_name, last_name, 
            totalOvertime: 0 
          };
        }
        
        employeeOvertime[profileId].totalOvertime += overtime;
      }
    });

    const excessiveOvertimeEmployees = Object.values(employeeOvertime).filter(emp => 
      emp.totalOvertime > 20 // More than 20h overtime in period
    );

    return {
      status: excessiveOvertimeEmployees.length === 0 ? 'compliant' : 'warning',
      title: 'Heures supplémentaires',
      description: excessiveOvertimeEmployees.length === 0
        ? 'Respect des limites légales'
        : `${excessiveOvertimeEmployees.length} employé(s) en dépassement`,
      nonCompliantCount: excessiveOvertimeEmployees.length,
      details: excessiveOvertimeEmployees
    };
  };

  // Calculate weekly rest compliance
  const calculateWeeklyRestCompliance = (sessions) => {
    const employeeWeeklyWork = {};
    
    sessions.forEach(session => {
      if (session.profile) {
        const profileId = session.profile.id;
        const sessionDate = new Date(session.check_in);
        const dayOfWeek = sessionDate.getDay(); // 0 = Sunday, 6 = Saturday
        
        if (!employeeWeeklyWork[profileId]) {
          employeeWeeklyWork[profileId] = { 
            name: session.profile.first_name, last_name, 
            workDays: new Set() 
          };
        }
        
        employeeWeeklyWork[profileId].workDays.add(dayOfWeek);
      }
    });

    // Find employees working 7 days (no weekly rest)
    const noRestEmployees = Object.values(employeeWeeklyWork).filter(emp => 
      emp.workDays.size >= 7
    );

    return {
      status: noRestEmployees.length <= 2 ? 'compliant' : 'warning',
      title: 'Repos hebdomadaire',
      description: noRestEmployees.length <= 2
        ? 'Repos hebdomadaire respecté'
        : `${noRestEmployees.length} employé(s) à surveiller`,
      nonCompliantCount: noRestEmployees.length,
      details: noRestEmployees
    };
  };

  // Refresh all data
  const refreshAllData = async () => {
    setIsRefreshing(true);
    
    try {
      await Promise.all([
        metrics.refreshMetrics(),
        chartData.refreshChartData(),
        employeeReports.refreshReports(),
        generateComplianceData()
      ]);

      showNotification({
        type: 'success',
        title: 'Actualisation terminée',
        message: 'Toutes les données ont été mises à jour'
      });

    } catch (error) {
      console.error('Error refreshing data:', error);
      showNotification({
        type: 'error',
        title: 'Erreur d\'actualisation',
        message: 'Impossible de mettre à jour certaines données'
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  // Export comprehensive report
  const exportComprehensiveReport = async (format = 'json') => {
    try {
      const reportData = {
        metadata: {
          generatedAt: new Date().toISOString(),
          dateRange: filters.dateRange,
          filters: filters
        },
        metrics: metrics.metrics,
        charts: {
          weeklyHours: chartData.getWeeklyHoursData(),
          departmentProductivity: chartData.getDepartmentProductivityData(),
          workspaceUtilization: chartData.getWorkspaceUtilizationData(),
          attendanceTrends: chartData.getAttendanceTrendsData()
        },
        employeeReports: employeeReports.reports,
        compliance: complianceData
      };

      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `comprehensive-report-${timestamp}.${format}`;

      if (format === 'json') {
        const jsonContent = JSON.stringify(reportData, null, 2);
        const blob = new Blob([jsonContent], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }

      showNotification({
        type: 'success',
        title: 'Export réussi',
        message: `Rapport complet exporté: ${filename}`
      });

    } catch (error) {
      console.error('Error exporting comprehensive report:', error);
      showNotification({
        type: 'error',
        title: 'Erreur d\'export',
        message: 'Impossible d\'exporter le rapport complet'
      });
    }
  };

  // Initialize compliance data
  useEffect(() => {
    generateComplianceData();
  }, [JSON.stringify(filters)]);

  return {
    // Filters
    filters,
    updateFilters,
    resetFilters,
    getFilterOptions,

    // Data from specialized hooks
    metrics,
    chartData,
    employeeReports,

    // Compliance data
    complianceData,
    complianceLoading,

    // Global states
    isRefreshing,
    
    // Actions
    refreshAllData,
    exportComprehensiveReport,

    // Combined loading state
    isLoading: metrics.isLoading || chartData.isLoading || employeeReports.isLoading || complianceLoading,
    
    // Combined error state
    hasError: metrics.error || chartData.error || employeeReports.error
  };
};
