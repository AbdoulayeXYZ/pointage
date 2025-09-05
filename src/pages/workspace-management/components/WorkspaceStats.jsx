import React from 'react';
import Icon from '../../../components/AppIcon';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const WorkspaceStats = ({ stats, className = "" }) => {
  // Extract statistics from the stats object
  const {
    totalWorkspaces,
    activeWorkspaces,
    totalCapacity,
    currentOccupancy: totalOccupancy,
    occupancyRate: utilizationRate,
    trends,
    capacityUtilization
  } = stats || {};
  
  // Fallback for backward compatibility
  const workspaces = stats?.workspaces || [];

  // Prepare chart data
  const occupancyData = workspaces?.map(workspace => ({
    name: workspace?.name?.length > 15 ? workspace?.name?.substring(0, 15) + '...' : workspace?.name,
    occupation: workspace?.currentOccupancy || 0,
    capacité: workspace?.capacity || 0,
    taux: workspace?.capacity > 0 ? Math.round((workspace?.currentOccupancy / workspace?.capacity) * 100) : 0
  }))?.slice(0, 8); // Limit to 8 workspaces for better visibility

  const statusData = [
    { name: 'Actifs', value: activeWorkspaces, color: '#10B981' },
    { name: 'Inactifs', value: totalWorkspaces - activeWorkspaces, color: '#6B7280' }
  ];

  const utilizationData = [
    { name: 'Occupé', value: totalOccupancy, color: '#1E40AF' },
    { name: 'Disponible', value: totalCapacity - totalOccupancy, color: '#E5E7EB' }
  ];

  const StatCard = ({ title, value, subtitle, icon, color = "text-primary" }) => (
    <div className="bg-card border border-border rounded-lg p-4 shadow-soft">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{title}</p>
          <p className={`text-2xl font-semibold ${color}`}>{value}</p>
          {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
        </div>
        <div className={`w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center`}>
          <Icon name={icon} size={24} className="text-primary" />
        </div>
      </div>
    </div>
  );

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total espaces"
          value={totalWorkspaces}
          subtitle={`${activeWorkspaces} actifs`}
          icon="Building"
        />
        
        <StatCard
          title="Capacité totale"
          value={totalCapacity}
          subtitle="places disponibles"
          icon="Users"
        />
        
        <StatCard
          title="Occupation actuelle"
          value={totalOccupancy}
          subtitle="employés présents"
          icon="UserCheck"
          color="text-accent"
        />
        
        <StatCard
          title="Taux d'utilisation"
          value={`${utilizationRate}%`}
          subtitle={utilizationRate > 80 ? "Élevé" : utilizationRate > 50 ? "Modéré" : "Faible"}
          icon="TrendingUp"
          color={utilizationRate > 80 ? "text-warning" : utilizationRate > 50 ? "text-accent" : "text-success"}
        />
      </div>
      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupancy by Workspace */}
        <div className="bg-card border border-border rounded-lg p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Occupation par espace</h3>
            <Icon name="BarChart3" size={20} className="text-muted-foreground" />
          </div>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancyData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis 
                  dataKey="name" 
                  tick={{ fontSize: 12 }}
                  stroke="#6B7280"
                />
                <YAxis 
                  tick={{ fontSize: 12 }}
                  stroke="#6B7280"
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '6px',
                    fontSize: '12px'
                  }}
                  formatter={(value, name) => [value, name === 'occupation' ? 'Occupé' : 'Capacité']}
                />
                <Bar dataKey="capacité" fill="#E5E7EB" radius={[2, 2, 0, 0]} />
                <Bar dataKey="occupation" fill="#1E40AF" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution */}
        <div className="bg-card border border-border rounded-lg p-6 shadow-soft">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground">Répartition des statuts</h3>
            <Icon name="PieChart" size={20} className="text-muted-foreground" />
          </div>
          
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {statusData?.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry?.color} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E5E7EB',
                    borderRadius: '6px',
                    fontSize: '12px'
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          
          <div className="flex justify-center space-x-6 mt-4">
            {statusData?.map((item, index) => (
              <div key={index} className="flex items-center space-x-2">
                <div 
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item?.color }}
                />
                <span className="text-sm text-muted-foreground">
                  {item?.name}: {item?.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      {/* Utilization Overview */}
      <div className="bg-card border border-border rounded-lg p-6 shadow-soft">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-foreground">Vue d'ensemble de l'utilisation</h3>
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Icon name="Clock" size={16} />
            <span>Temps réel</span>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="relative w-24 h-24 mx-auto mb-3">
              <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#E5E7EB"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="40"
                  stroke="#1E40AF"
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={`${utilizationRate * 2.51} 251`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-xl font-semibold text-foreground">{utilizationRate}%</span>
              </div>
            </div>
            <p className="text-sm font-medium text-foreground">Taux d'utilisation global</p>
            <p className="text-xs text-muted-foreground">
              {totalOccupancy} / {totalCapacity} places
            </p>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Espaces complets (&gt;90%)</span>
              <span className="text-sm font-medium text-error">
                {workspaces?.filter(w => (w?.currentOccupancy / w?.capacity) > 0.9)?.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Espaces moyennement occupés</span>
              <span className="text-sm font-medium text-warning">
                {workspaces?.filter(w => {
                  const rate = w?.currentOccupancy / w?.capacity;
                  return rate > 0.5 && rate <= 0.9;
                })?.length}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Espaces disponibles (&lt;50%)</span>
              <span className="text-sm font-medium text-success">
                {workspaces?.filter(w => (w?.currentOccupancy / w?.capacity) <= 0.5)?.length}
              </span>
            </div>
          </div>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Moyenne occupation</span>
              <span className="text-sm font-medium text-foreground">
                {workspaces?.length > 0 ? Math.round(workspaces?.reduce((sum, w) => sum + (w?.currentOccupancy / w?.capacity), 0) / workspaces?.length * 100) : 0}%
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Pic d'occupation</span>
              <span className="text-sm font-medium text-foreground">
                {trends?.loading ? (
                  <span className="text-muted-foreground">Chargement...</span>
                ) : (
                  trends?.peakHour || '14h30'
                )}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Creux d'occupation</span>
              <span className="text-sm font-medium text-foreground">
                {trends?.loading ? (
                  <span className="text-muted-foreground">Chargement...</span>
                ) : (
                  trends?.lowHour || '08h15'
                )}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WorkspaceStats;