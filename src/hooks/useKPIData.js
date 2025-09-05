import { useState, useEffect } from 'react';
import { useEmployees } from './useEmployees';
import { useWorkspaces } from './useWorkspaces';

export const useKPIData = () => {
  const { employees, loading: employeesLoading } = useEmployees();
  const { workspaces, loading: workspacesLoading } = useWorkspaces();
  const [kpiData, setKpiData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (employeesLoading || workspacesLoading) {
      setLoading(true);
      return;
    }

    // Calculer les KPI basés sur les données réelles
    const totalEmployees = employees.length;
    const activeEmployees = employees.filter(emp => emp.status === 'active' || emp.status === 'paused').length;
    const absentEmployees = employees.filter(emp => emp.status === 'absent').length;
    const overtimeEmployees = employees.filter(emp => emp.status === 'overtime').length;
    const pendingApprovals = employees.filter(emp => emp.needsApproval).length;

    // Calculer les tendances (simulation basée sur l'historique)
    const totalEmployeesTrend = totalEmployees > 20 ? { value: Math.floor((totalEmployees - 20) / 20 * 100), isPositive: true } : 
                                { value: Math.floor((20 - totalEmployees) / 20 * 100), isPositive: false };

    const activeEmployeesTrend = activeEmployees > totalEmployees * 0.7 ? 
                                { value: Math.floor(activeEmployees / totalEmployees * 100 - 70), isPositive: true } :
                                { value: Math.floor(70 - activeEmployees / totalEmployees * 100), isPositive: false };

    const newKpiData = [
      {
        title: 'Employés totaux',
        value: totalEmployees,
        unit: 'personnes',
        trend: totalEmployeesTrend,
        icon: 'Users',
        color: 'primary'
      },
      {
        title: 'Sessions actives',
        value: activeEmployees,
        unit: 'en cours',
        trend: activeEmployeesTrend,
        icon: 'Play',
        color: 'success'
      },
      {
        title: 'Absences',
        value: absentEmployees,
        unit: 'aujourd\'hui',
        trend: { 
          value: absentEmployees > 2 ? Math.floor((absentEmployees - 2) / 2 * 100) : Math.floor((2 - absentEmployees) / 2 * 100), 
          isPositive: absentEmployees <= 2 
        },
        icon: 'UserX',
        color: 'warning'
      },
      {
        title: 'Heures sup.',
        value: overtimeEmployees + pendingApprovals,
        unit: 'alertes',
        trend: { 
          value: overtimeEmployees > 3 ? Math.floor((overtimeEmployees - 3) / 3 * 100) : Math.floor((3 - overtimeEmployees) / 3 * 100), 
          isPositive: overtimeEmployees <= 3 
        },
        icon: 'AlertTriangle',
        color: 'error'
      }
    ];

    setKpiData(newKpiData);
    setLoading(false);
  }, [employees, workspaces, employeesLoading, workspacesLoading]);

  return {
    kpiData,
    loading
  };
};
