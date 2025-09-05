import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';
import { useAuth } from '../contexts/AuthContext';

export const useAlerts = (refreshInterval = 30000) => {
  const [alerts, setAlerts] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { showNotification } = useNotifications();
  const { profile } = useAuth();

  // Generate alerts based on work sessions and business rules
  const generateAlerts = useCallback(async () => {
    if (!profile?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      const today = new Date();
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      const endOfDay = new Date(startOfDay);
      endOfDay.setDate(endOfDay.getDate() + 1);

      // Get today's work sessions with profile info
      const { data: workSessions, error: sessionsError } = await supabase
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
            name
          )
        `)
        .gte('check_in', startOfDay.toISOString())
        .lt('check_in', endOfDay.toISOString());

      if (sessionsError) throw sessionsError;

      // Get pending time corrections
      const { data: timeCorrections, error: correctionsError } = await supabase
        .from('time_corrections')
        .select(`
          *,
          profile:profiles!time_corrections_user_id_fkey (
            id,
            first_name,
            last_name,
            department_id
          )
        `)
        .eq('status', 'pending')
        .gte('created_at', startOfDay.toISOString());

      if (correctionsError) throw correctionsError;

      // Get all active profiles for absence detection
      const { data: activeProfiles, error: profilesError } = await supabase
        .from('profiles')
        .select(`
          id,
          first_name,
          last_name,
          department_id,
          department:departments!profiles_department_id_fkey (
            id,
            name
          )
        `)
        .eq('is_active', true);

      if (profilesError) throw profilesError;

      // Generate different types of alerts
      const generatedAlerts = [];

      // 1. TARDINESS ALERTS - Employees who checked in late
      const tardinessAlerts = generateTardinessAlerts(workSessions);
      generatedAlerts.push(...tardinessAlerts);

      // 2. ABSENCE ALERTS - Expected employees who haven't checked in
      const absenceAlerts = generateAbsenceAlerts(activeProfiles, workSessions);
      generatedAlerts.push(...absenceAlerts);

      // 3. OVERTIME ALERTS - Sessions approaching or exceeding overtime
      const overtimeAlerts = generateOvertimeAlerts(workSessions);
      generatedAlerts.push(...overtimeAlerts);

      // 4. EXTENDED BREAK ALERTS - Long breaks without check-out/in
      const extendedBreakAlerts = generateExtendedBreakAlerts(workSessions);
      generatedAlerts.push(...extendedBreakAlerts);

      // 5. APPROVAL NEEDED ALERTS - Pending time corrections
      const approvalAlerts = generateApprovalAlerts(timeCorrections);
      generatedAlerts.push(...approvalAlerts);

      // Sort by priority and timestamp
      const sortedAlerts = generatedAlerts.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority] || 1;
        const bPriority = priorityOrder[b.priority] || 1;
        
        if (aPriority !== bPriority) {
          return bPriority - aPriority; // High priority first
        }
        
        return new Date(b.timestamp) - new Date(a.timestamp); // Most recent first
      });

      setAlerts(sortedAlerts);

    } catch (err) {
      console.error('Error generating alerts:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de charger les alertes'
      });
    } finally {
      setIsLoading(false);
    }
  }, [profile?.id, showNotification]);

  // Generate tardiness alerts
  const generateTardinessAlerts = (sessions) => {
    const alerts = [];
    const startWorkTime = 8; // 8 AM
    const lateThreshold = 15; // 15 minutes

    sessions.forEach(session => {
      const checkInTime = new Date(session.check_in);
      const expectedTime = new Date(checkInTime);
      expectedTime.setHours(startWorkTime, 0, 0, 0);

      const minutesLate = Math.floor((checkInTime - expectedTime) / (1000 * 60));

      if (minutesLate > lateThreshold) {
        alerts.push({
          id: `tardiness-${session.id}`,
          type: 'tardiness',
          priority: minutesLate > 30 ? 'high' : 'medium',
          title: 'Retard détecté',
          description: `Arrivée avec ${minutesLate} minutes de retard`,
          employeeName: session.profile ? `${session.profile.first_name} ${session.profile.last_name}` : 'Inconnu',
          employeeId: session.user_id,
          workspace: session.workspace?.name,
          timestamp: session.check_in,
          sessionId: session.id,
          actionRequired: minutesLate > 30,
          actionLabel: 'Justifier'
        });
      }
    });

    return alerts;
  };

  // Generate absence alerts
  const generateAbsenceAlerts = (profiles, sessions) => {
    const alerts = [];
    const now = new Date();
    const currentHour = now.getHours();
    
    // Only check for absences after 9 AM
    if (currentHour < 9) return alerts;

    const sessionUserIds = new Set(sessions.map(s => s.user_id));

    profiles.forEach(profile => {
      if (!sessionUserIds.has(profile.id)) {
        const hoursAbsent = currentHour - 8; // Expected start time

        alerts.push({
          id: `absence-${profile.id}`,
          type: 'absence',
          priority: hoursAbsent > 2 ? 'high' : 'medium',
          title: 'Absence non justifiée',
          description: `Aucun pointage détecté aujourd'hui`,
          employeeName: `${profile.first_name} ${profile.last_name}`,
          employeeId: profile.id,
          department: profile.department?.name,
          timestamp: now.toISOString(),
          actionRequired: true,
          actionLabel: 'Contacter'
        });
      }
    });

    return alerts;
  };

  // Generate overtime alerts
  const generateOvertimeAlerts = (sessions) => {
    const alerts = [];
    const standardWorkHours = 8; // 8 hours
    const overtimeThreshold = 9; // Alert after 9 hours

    sessions.forEach(session => {
      if (!session.check_out) {
        const checkInTime = new Date(session.check_in);
        const now = new Date();
        const hoursWorked = (now - checkInTime) / (1000 * 60 * 60);

        if (hoursWorked >= overtimeThreshold) {
          const overtimeHours = Math.floor((hoursWorked - standardWorkHours) * 10) / 10;

          alerts.push({
            id: `overtime-${session.id}`,
            type: 'overtime',
            priority: hoursWorked > 10 ? 'high' : 'medium',
            title: 'Heures supplémentaires',
            description: `${overtimeHours}h d'heures supplémentaires en cours`,
            employeeName: session.profile ? `${session.profile.first_name} ${session.profile.last_name}` : 'Inconnu',
            employeeId: session.user_id,
            workspace: session.workspace?.name,
            timestamp: session.check_in,
            sessionId: session.id,
            actionRequired: hoursWorked > 10,
            actionLabel: 'Approuver'
          });
        }
      }
    });

    return alerts;
  };

  // Generate extended break alerts
  const generateExtendedBreakAlerts = (sessions) => {
    const alerts = [];
    const maxBreakDuration = 60; // 1 hour in minutes

    // This would require break tracking in your sessions
    // For now, we'll check for very long active sessions without productivity
    sessions.forEach(session => {
      if (!session.check_out) {
        const checkInTime = new Date(session.check_in);
        const now = new Date();
        const totalMinutes = (now - checkInTime) / (1000 * 60);

        // Simple heuristic: if session is longer than 4 hours, might be on break
        if (totalMinutes > 240) { // 4 hours
          alerts.push({
            id: `break-${session.id}`,
            type: 'extended_break',
            priority: 'low',
            title: 'Pause prolongée possible',
            description: 'Session longue sans checkout détectée',
            employeeName: session.profile ? `${session.profile.first_name} ${session.profile.last_name}` : 'Inconnu',
            employeeId: session.user_id,
            workspace: session.workspace?.name,
            timestamp: checkInTime.toISOString(),
            sessionId: session.id,
            actionRequired: false
          });
        }
      }
    });

    return alerts;
  };

  // Generate approval needed alerts
  const generateApprovalAlerts = (corrections) => {
    const alerts = [];

    corrections.forEach(correction => {
      alerts.push({
        id: `approval-${correction.id}`,
        type: 'approval_needed',
        priority: 'medium',
        title: 'Demande d\'approbation',
        description: correction.reason || 'Correction de temps demandée',
        employeeName: correction.profile ? `${correction.profile.first_name} ${correction.profile.last_name}` : 'Inconnu',
        employeeId: correction.user_id,
        timestamp: correction.created_at,
        correctionId: correction.id,
        actionRequired: true,
        actionLabel: 'Examiner'
      });
    });

    return alerts;
  };

  // Handle alert actions
  const handleAlertAction = async (alert) => {
    try {
      switch (alert.type) {
        case 'approval_needed':
          // Navigate to time corrections page or show approval modal
          showNotification({
            type: 'info',
            title: 'Action requise',
            message: `Traitement de la demande de ${alert.employeeName}`
          });
          break;

        case 'tardiness':
          // Could open a justification modal or create a note
          showNotification({
            type: 'info',
            title: 'Retard noté',
            message: `Retard de ${alert.employeeName} enregistré`
          });
          break;

        case 'absence':
          // Could send notification or mark as contacted
          showNotification({
            type: 'info',
            title: 'Contact employé',
            message: `Tentative de contact avec ${alert.employeeName}`
          });
          break;

        case 'overtime':
          // Could approve overtime or send reminder
          showNotification({
            type: 'info',
            title: 'Heures supplémentaires',
            message: `Heures supplémentaires de ${alert.employeeName} notées`
          });
          break;

        default:
          showNotification({
            type: 'info',
            title: 'Action effectuée',
            message: `Action traitée pour ${alert.employeeName}`
          });
      }
    } catch (error) {
      console.error('Error handling alert action:', error);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de traiter l\'action'
      });
    }
  };

  // Dismiss an alert
  const dismissAlert = (alertId) => {
    setAlerts(prev => prev.filter(alert => alert.id !== alertId));
    
    showNotification({
      type: 'success',
      title: 'Alerte masquée',
      message: 'L\'alerte a été supprimée'
    });
  };

  // Get alert statistics
  const getAlertStats = () => {
    const stats = alerts.reduce((acc, alert) => {
      acc.total++;
      acc.byType[alert.type] = (acc.byType[alert.type] || 0) + 1;
      acc.byPriority[alert.priority] = (acc.byPriority[alert.priority] || 0) + 1;
      
      if (alert.actionRequired) {
        acc.actionRequired++;
      }
      
      return acc;
    }, {
      total: 0,
      actionRequired: 0,
      byType: {},
      byPriority: {}
    });

    return stats;
  };

  // Auto-refresh alerts
  useEffect(() => {
    generateAlerts();
    
    const interval = setInterval(generateAlerts, refreshInterval);
    
    return () => clearInterval(interval);
  }, [generateAlerts, refreshInterval]);

  // Real-time updates via Supabase subscriptions
  useEffect(() => {
    if (!profile?.id) return;

    const workSessionsSubscription = supabase
      .channel('work_sessions_alerts')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'work_sessions'
        },
        () => {
          // Refresh alerts when work sessions change
          generateAlerts();
        }
      )
      .subscribe();

    const correctionsSubscription = supabase
      .channel('corrections_alerts')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'time_corrections'
        },
        () => {
          // Refresh alerts when time corrections change
          generateAlerts();
        }
      )
      .subscribe();

    return () => {
      workSessionsSubscription.unsubscribe();
      correctionsSubscription.unsubscribe();
    };
  }, [profile?.id, generateAlerts]);

  return {
    alerts,
    isLoading,
    error,
    refreshAlerts: generateAlerts,
    handleAlertAction,
    dismissAlert,
    getAlertStats
  };
};
