import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useTimeAnalytics } from '../../hooks/useTimeAnalytics';
import { useNotifications } from '../../hooks/useNotifications';
import Icon from '../../components/AppIcon';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';

import Header from '../../components/ui/Header';
import DateRangeSelector from './components/DateRangeSelector';
import TimeVisualizationChart from './components/TimeVisualizationChart';
import DailyTimeCard from './components/DailyTimeCard';
import FilterPanel from './components/FilterPanel';
import DisputeModal from './components/DisputeModal';
import ExportFAB from './components/ExportFAB';

const TimeHistoryAnalytics = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const { notifications } = useNotifications();
  
  const [activeTab, setActiveTab] = useState('daily');
  const [selectedRange, setSelectedRange] = useState({
    start: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    end: new Date()
  });
  const [filters, setFilters] = useState({
    workspace: 'all',
    department: 'all',
    sessionType: 'all'
  });
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [selectedDisputeDate, setSelectedDisputeDate] = useState(null);
  
  // Use dynamic analytics hook
  const {
    dailyAnalytics,
    weeklyAnalytics,
    workspaceDistribution,
    monthlySummary,
    workspaces,
    departments,
    loading: analyticsLoading,
    error: analyticsError,
    submitDispute,
    exportData
  } = useTimeAnalytics(selectedRange, filters);

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  const tabs = [
    { key: 'daily', label: 'Quotidien', icon: 'Calendar' },
    { key: 'weekly', label: 'Hebdomadaire', icon: 'BarChart3' },
    { key: 'monthly', label: 'Mensuel', icon: 'TrendingUp' }
  ];

  const handleDisputeSubmit = async (disputeData) => {
    try {
      await submitDispute({
        date: disputeData.date,
        reason: disputeData.reason,
        description: disputeData.description
      });
      setIsDisputeModalOpen(false);
    } catch (error) {
      console.error('Failed to submit dispute:', error);
    }
  };

  const handleExport = async (format) => {
    try {
      await exportData(format, selectedRange, filters);
    } catch (error) {
      console.error('Failed to export data:', error);
    }
  };

  const handleDisputeModalOpen = (date) => {
    setSelectedDisputeDate(date);
    setIsDisputeModalOpen(true);
  };

  // Show loading state
  if (authLoading || analyticsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} notifications={notifications || []} onNotificationClick={() => {}} />
        <main className="pt-16">
          <LoadingSpinner 
            fullScreen 
            text="Chargement des analytics..." 
            size="lg" 
          />
        </main>
      </div>
    );
  }

  // Show error state
  if (analyticsError) {
    return (
      <div className="min-h-screen bg-background">
        <Header user={user} notifications={notifications || []} onNotificationClick={() => {}} />
        <main className="pt-16">
          <EmptyState
            icon="AlertTriangle"
            title="Erreur de chargement"
            description={analyticsError}
            action={{
              label: 'Réessayer',
              onClick: () => window.location.reload(),
              icon: 'RefreshCw',
              variant: 'default'
            }}
            className="min-h-[60vh]"
          />
        </main>
      </div>
    );
  }

  const renderTabContent = () => {
    if (analyticsLoading) {
      return (
        <LoadingSpinner 
          text="Chargement des données..." 
          size="md" 
          className="py-12"
        />
      );
    }

    switch (activeTab) {
      case 'daily':
        if (!dailyAnalytics || dailyAnalytics.length === 0) {
          return (
            <EmptyState
              icon="Calendar"
              title="Aucune donnée quotidienne"
              description="Aucune session de travail trouvée pour la période sélectionnée"
              className="py-12"
            />
          );
        }
        return (
          <div className="space-y-4">
            {dailyAnalytics.map((dayData, index) => (
              <DailyTimeCard
                key={dayData.date.toISOString()}
                date={dayData.date}
                totalHours={dayData.totalMinutes}
                workspaces={dayData.workspaces}
                pauseDuration={dayData.breakMinutes}
                corrections={dayData.corrections}
                disputes={dayData.disputes}
                sessions={dayData.sessions}
                onDisputeSubmit={handleDisputeModalOpen}
              />
            ))}
          </div>
        );

      case 'weekly':
        if (!weeklyAnalytics || weeklyAnalytics.length === 0) {
          return (
            <EmptyState
              icon="BarChart3"
              title="Aucune donnée hebdomadaire"
              description="Aucune donnée disponible pour générer les graphiques"
              className="py-12"
            />
          );
        }
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TimeVisualizationChart
              data={weeklyAnalytics}
              type="bar"
              title="Heures par jour"
            />
            <TimeVisualizationChart
              data={workspaceDistribution}
              type="pie"
              title="Répartition par espace"
            />
          </div>
        );

      case 'monthly':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <TimeVisualizationChart
              data={weeklyAnalytics.map((week, index) => ({
                name: `Sem ${index + 1}`,
                value: week.value
              }))}
              type="bar"
              title="Heures par semaine"
            />
            <div className="bg-card border border-border rounded-lg p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Résumé mensuel</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                  <span className="text-sm text-muted-foreground">Total heures travaillées</span>
                  <span className="font-semibold text-foreground">
                    {monthlySummary?.totalHours || '0h 0min'}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                  <span className="text-sm text-muted-foreground">Heures supplémentaires</span>
                  <span className="font-semibold text-accent">
                    {monthlySummary?.overtimeHours || '0h 0min'}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                  <span className="text-sm text-muted-foreground">Temps de pause total</span>
                  <span className="font-semibold text-muted-foreground">
                    {monthlySummary?.totalBreakTime || '0h 0min'}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-muted rounded-lg">
                  <span className="text-sm text-muted-foreground">Corrections approuvées</span>
                  <span className="font-semibold text-success">
                    {monthlySummary?.approvedCorrections || 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user} 
        notifications={notifications}
        onNotificationClick={(notification) => console.log('Notification clicked:', notification)}
      />
      <main className="pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Page Header */}
          <div className="mb-6">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-2">
              <button onClick={() => navigate('/employee-dashboard')} className="hover:text-foreground transition-micro">
                Tableau de bord
              </button>
              <Icon name="ChevronRight" size={16} />
              <span className="text-foreground">Historique & Analytics</span>
            </div>
            
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Historique & Analytics</h1>
                <p className="text-muted-foreground mt-1">
                  Consultez vos données de temps et analysez vos habitudes de travail
                </p>
              </div>
            </div>
          </div>

          {/* Date Range Selector */}
          <DateRangeSelector
            selectedRange={selectedRange}
            onRangeChange={setSelectedRange}
            className="mb-6"
          />

          {/* Filter Panel */}
          <FilterPanel
            filters={filters}
            onFiltersChange={setFilters}
            workspaces={workspaces}
            departments={departments}
            className="mb-6"
          />

          {/* Tabs */}
          <div className="mb-6">
            <div className="border-b border-border">
              <nav className="flex space-x-8">
                {tabs?.map((tab) => (
                  <button
                    key={tab?.key}
                    onClick={() => setActiveTab(tab?.key)}
                    className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm transition-micro ${
                      activeTab === tab?.key
                        ? 'border-primary text-primary' :'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'
                    }`}
                  >
                    <Icon name={tab?.icon} size={16} />
                    <span>{tab?.label}</span>
                  </button>
                ))}
              </nav>
            </div>
          </div>

          {/* Tab Content */}
          <div className="mb-20">
            {renderTabContent()}
          </div>
        </div>
      </main>
      {/* Dispute Modal */}
      <DisputeModal
        isOpen={isDisputeModalOpen}
        onClose={() => setIsDisputeModalOpen(false)}
        onSubmit={handleDisputeSubmit}
        selectedDate={selectedDisputeDate}
      />
      {/* Export FAB */}
      <ExportFAB onExport={handleExport} />
    </div>
  );
};

export default TimeHistoryAnalytics;