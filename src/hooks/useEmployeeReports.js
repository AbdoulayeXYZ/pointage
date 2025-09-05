import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export const useEmployeeReports = (filters = {}) => {
  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0
  });
  const { showNotification } = useNotifications();

  // Generate employee reports
  const generateEmployeeReports = async (filters = {}, paginationOptions = {}) => {
    setIsLoading(true);
    setError(null);

    try {
      const dateFilter = filters.dateRange || {
        start: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
        end: new Date().toISOString()
      };

      // Get profiles with their related data
      let profilesQuery = supabase
        .from('profiles')
        .select(`
          id,
          first_name, last_name,
          email,
          created_at,
          is_active,
          department:departments!profiles_department_id_fkey (
            id,
            name
          )
        `)
        .eq('is_active', true);

      // Apply department filter
      if (filters.departmentId) {
        profilesQuery = profilesQuery.eq('department_id', filters.departmentId);
      }

      // Get total count for pagination
      const { count: totalEmployees } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      // Apply pagination
      const page = paginationOptions.page || pagination.page;
      const pageSize = paginationOptions.pageSize || pagination.pageSize;
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      profilesQuery = profilesQuery.range(from, to);

      const { data: profiles, error: profilesError } = await profilesQuery;
      if (profilesError) throw profilesError;

      // Get work sessions for each profile
      const employeeReports = await Promise.all(
        profiles.map(async (profile) => {
          // Get work sessions for this profile in the date range
          const { data: workSessions, error: sessionsError } = await supabase
            .from('work_sessions')
            .select(`
              *,
              workspace:workspaces!work_sessions_workspace_id_fkey (
                id,
                name
              )
            `)
            .eq('user_id', profile.id)
            .gte('check_in', dateFilter.start)
            .lte('check_in', dateFilter.end);

          if (sessionsError) {
            console.error(`Error fetching sessions for profile ${profile.id}:`, sessionsError);
            return null;
          }

          // Calculate metrics for this employee
          const totalSessions = workSessions.length;
          const completedSessions = workSessions.filter(s => s.check_out).length;
          const activeSessions = totalSessions - completedSessions;

          // Calculate total hours worked
          const totalMinutes = workSessions.reduce((acc, session) => {
            if (session.check_out) {
              const checkIn = new Date(session.check_in);
              const checkOut = new Date(session.check_out);
              return acc + Math.max(0, (checkOut - checkIn) / (1000 * 60));
            }
            return acc;
          }, 0);

          const totalHours = Math.round(totalMinutes / 60);

          // Calculate overtime (assuming 8h/day standard)
          const expectedHours = completedSessions * 8;
          const overtimeHours = Math.max(0, totalHours - expectedHours);

          // Calculate attendance rate (based on working days in period)
          const workingDays = Math.ceil((new Date(dateFilter.end) - new Date(dateFilter.start)) / (1000 * 60 * 60 * 24));
          const expectedSessions = workingDays; // Assuming 1 session per working day
          const attendanceRate = expectedSessions > 0 ? Math.round((totalSessions / expectedSessions) * 100) : 0;

          // Calculate productivity rate
          const productivityRate = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;

          // Determine status based on performance
          let status = 'active';
          if (attendanceRate < 80 || productivityRate < 75) {
            status = 'warning';
          } else if (!profile.is_active) {
            status = 'inactive';
          }

          // Get recent corrections/adjustments
          const { data: corrections } = await supabase
            .from('time_corrections')
            .select('id, status')
            .eq('user_id', profile.id)
            .gte('created_at', dateFilter.start)
            .lte('created_at', dateFilter.end);

          return {
            employee: profile.first_name, last_name,
            employeeId: profile.id,
            email: profile.email,
            department: profile.department?.name || 'Non assigné',
            departmentId: profile.department?.id,
            totalHours,
            overtime: overtimeHours,
            attendance: Math.min(100, attendanceRate), // Cap at 100%
            productivity: productivityRate,
            totalSessions,
            completedSessions,
            activeSessions,
            corrections: corrections?.length || 0,
            pendingCorrections: corrections?.filter(c => c.status === 'pending')?.length || 0,
            status,
            hireDate: profile.created_at,
            lastActivity: workSessions.length > 0 
              ? workSessions.sort((a, b) => new Date(b.check_in) - new Date(a.check_in))[0].check_in
              : null
          };
        })
      );

      // Filter out null results (employees with errors)
      const validReports = employeeReports.filter(report => report !== null);

      // Apply additional client-side filters
      let filteredReports = validReports;
      
      if (filters.status) {
        filteredReports = filteredReports.filter(report => report.status === filters.status);
      }

      if (filters.minAttendance) {
        filteredReports = filteredReports.filter(report => report.attendance >= filters.minAttendance);
      }

      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        filteredReports = filteredReports.filter(report => 
          report.employee.toLowerCase().includes(searchTerm) ||
          report.email.toLowerCase().includes(searchTerm) ||
          report.department.toLowerCase().includes(searchTerm)
        );
      }

      // Update pagination info
      const totalFiltered = filteredReports.length;
      const totalPages = Math.ceil(totalFiltered / pageSize);

      setPagination({
        page,
        pageSize,
        total: totalFiltered,
        totalPages
      });

      setReports(filteredReports);

    } catch (err) {
      console.error('Error generating employee reports:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de générer les rapports d\'employés'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Export reports data
  const exportReports = async (format = 'csv', customFilters = null) => {
    try {
      const reportsToExport = customFilters ? 
        await generateEmployeeReports(customFilters) : 
        reports;

      const timestamp = new Date().toISOString().split('T')[0];
      const filename = `employee-reports-${timestamp}.${format}`;

      if (format === 'csv') {
        const csvContent = generateCSV(reportsToExport);
        downloadFile(csvContent, filename, 'text/csv');
      } else if (format === 'json') {
        const jsonContent = JSON.stringify(reportsToExport, null, 2);
        downloadFile(jsonContent, filename, 'application/json');
      }

      showNotification({
        type: 'success',
        title: 'Export réussi',
        message: `Rapport exporté: ${filename}`
      });

    } catch (error) {
      console.error('Error exporting reports:', error);
      showNotification({
        type: 'error',
        title: 'Erreur d\'export',
        message: 'Impossible d\'exporter les rapports'
      });
    }
  };

  // Generate CSV content
  const generateCSV = (data) => {
    if (!data.length) return '';

    const headers = [
      'Employé',
      'Email', 
      'Département',
      'Heures totales',
      'Heures supplémentaires',
      'Taux de présence (%)',
      'Productivité (%)',
      'Sessions totales',
      'Sessions terminées',
      'Corrections en attente',
      'Statut',
      'Date d\'embauche',
      'Dernière activité'
    ];

    const csvRows = [headers.join(',')];

    data.forEach(report => {
      const row = [
        `"${report.employee}"`,
        `"${report.email}"`,
        `"${report.department}"`,
        report.totalHours,
        report.overtime,
        report.attendance,
        report.productivity,
        report.totalSessions,
        report.completedSessions,
        report.pendingCorrections,
        `"${report.status}"`,
        `"${report.hireDate || ''}"`,
        `"${report.lastActivity ? new Date(report.lastActivity).toLocaleString('fr-FR') : ''}"`
      ];
      csvRows.push(row.join(','));
    });

    return csvRows.join('\n');
  };

  // Download file utility
  const downloadFile = (content, filename, mimeType) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Get table columns configuration
  const getTableColumns = () => [
    { key: 'employee', label: 'Employé', sortable: true },
    { key: 'department', label: 'Département', sortable: true },
    { key: 'totalHours', label: 'Heures totales', sortable: true, type: 'duration' },
    { key: 'overtime', label: 'H. sup.', sortable: true, type: 'duration' },
    { key: 'attendance', label: 'Présence', sortable: true, type: 'percentage' },
    { key: 'productivity', label: 'Productivité', sortable: true, type: 'percentage' },
    { 
      key: 'status', 
      label: 'Statut', 
      type: 'badge',
      badgeConfig: {
        active: { color: 'bg-success/10 text-success', label: 'Actif' },
        warning: { color: 'bg-warning/10 text-warning', label: 'Attention' },
        inactive: { color: 'bg-muted text-muted-foreground', label: 'Inactif' }
      }
    }
  ];

  // Initialize data on mount or filter change
  useEffect(() => {
    generateEmployeeReports(filters);
  }, [JSON.stringify(filters)]);

  return {
    reports,
    isLoading,
    error,
    pagination,
    generateEmployeeReports,
    exportReports,
    getTableColumns,
    refreshReports: () => generateEmployeeReports(filters)
  };
};
