import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useEmployeeDashboard } from '../../hooks/useEmployeeDashboard';
import { useWorkSession } from '../../hooks/useWorkSession';
import { useTodayTimeStats } from '../../hooks/useTodayTimeStats';
import { useNotifications } from '../../hooks/useNotifications';
import Header from '../../components/ui/Header';
import Sidebar from '../../components/ui/Sidebar';
import NotificationCenter from '../../components/ui/NotificationCenter';
import QuickActionFAB from '../../components/ui/QuickActionFAB';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import EmptyState from '../../components/ui/EmptyState';
import WorkspaceStatusCard from './components/WorkspaceStatusCard';
import DepartmentObjectiveCard from './components/DepartmentObjectiveCard';
import InitiativeQuestionCard from './components/InitiativeQuestionCard';
import QuickActionsGrid from './components/QuickActionsGrid';
import TodayTimeSummary from './components/TodayTimeSummary';
import BottomTabNavigation from './components/BottomTabNavigation';

const EmployeeDashboard = () => {
  const { user, profile, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Dynamic hooks
  const { showNotification } = useNotifications();
  const {
    workspaces,
    notifications,
    dashboardStats,
    loading: dashboardLoading,
    error: dashboardError,
    refreshDashboard,
    markNotificationAsRead,
    markAllNotificationsAsRead
  } = useEmployeeDashboard(30000); // Refresh every 30 seconds
  
  const {
    activeSession,
    currentWorkspace,
    sessionDuration,
    pauseDuration,
    currentPauseDuration,
    loading: sessionLoading,
    error: sessionError,
    isActive,
    isPaused,
    pauseSession,
    resumeSession,
    endSession,
    formatDuration
  } = useWorkSession();
  
  const {
    timeData,
    sessions,
    loading: statsLoading,
    error: statsError,
    refreshStats,
    progressPercentage,
    isWorkingDay
  } = useTodayTimeStats(60000); // Refresh every minute

  // Redirect if not authenticated
  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    }
  }, [user, authLoading, navigate]);

  // Mock data for components that don't have hooks yet
  const [departmentObjective, setDepartmentObjective] = useState(null);
  const [initiativeQuestion, setInitiativeQuestion] = useState(null);
  const [initiativeResponse, setInitiativeResponse] = useState("");

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handlePauseResume = async (isPaused) => {
    try {
      if (isPaused) {
        await pauseSession();
      } else {
        await resumeSession();
      }
    } catch (error) {
      console.error('Error toggling session:', error);
      showNotification('Erreur lors de l\'action sur la session', 'error');
    }
  };

  const handleEndSession = async () => {
    try {
      await endSession();
      // Refresh dashboard data after ending session
      refreshDashboard();
      refreshStats();
    } catch (error) {
      console.error('Error ending session:', error);
      showNotification('Erreur lors de la fin de session', 'error');
    }
  };

  const handleQuickAction = (action, data) => {
    switch (action) {
      case 'navigate':
        navigate(data);
        break;
      case 'change-workspace':
        // Handle workspace change
        console.log('Change workspace requested');
        break;
      case 'report-forgotten':
        // Handle forgotten clock-in/out report
        console.log('Report forgotten clock requested');
        break;
      case 'emergency':
        // Handle emergency action
        console.log('Emergency action requested');
        break;
      case 'error':
        // Handle error
        console.error('Action error:', data);
        break;
      default:
        console.log('Unknown action:', action);
    }
  };

  const handleSubmitInitiativeResponse = async (responseData) => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      setInitiativeResponse(responseData?.response);
      console.log('Initiative response submitted:', responseData);
    } catch (error) {
      console.error('Error submitting initiative response:', error);
      throw error;
    }
  };

  const handleNotificationClick = async (notification) => {
    console.log('Notification clicked:', notification);
    // Mark as read when clicked
    await markNotificationAsRead(notification.id);
    
    // Handle navigation based on notification type
    if (notification.action_url) {
      navigate(notification.action_url);
    }
  };

  const handleMarkAsRead = async (notificationId) => {
    await markNotificationAsRead(notificationId);
  };

  const handleMarkAllAsRead = async () => {
    await markAllNotificationsAsRead();
  };

  const handleClearAll = async () => {
    await markAllNotificationsAsRead();
  };

  // Combine loading states
  const isLoading = authLoading || (dashboardLoading && !dashboardError);
  const hasError = dashboardError || sessionError || statsError;
  
  // Show loading spinner while auth is loading or initial data is loading
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <LoadingSpinner 
            fullScreen 
            text="Chargement du tableau de bord..." 
            size="lg" 
          />
        </main>
      </div>
    );
  }

  // Show error state
  if (hasError && !isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <EmptyState
            icon="AlertTriangle"
            title="Erreur de chargement"
            description={hasError}
            action={{
              label: 'Réessayer',
              onClick: () => {
                refreshDashboard();
                refreshStats();
              },
              icon: 'RefreshCw',
              variant: 'default'
            }}
            className="min-h-[60vh]"
          />
        </main>
      </div>
    );
  }

  // Show empty state if no profile
  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <Header notifications={[]} onNotificationClick={() => {}} />
        <main className="pt-16">
          <EmptyState
            icon="User"
            title="Profil introuvable"
            description="Votre profil n'a pas pu être chargé. Contactez votre administrateur."
            action={{
              label: 'Se déconnecter',
              onClick: () => navigate('/login'),
              icon: 'LogOut',
              variant: 'outline'
            }}
            className="min-h-[60vh]"
          />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <Header 
        user={user}
        notifications={notifications}
        onNotificationClick={handleNotificationClick}
      />
      {/* Desktop Sidebar */}
      <Sidebar
        user={user}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={setIsSidebarCollapsed}
        className="hidden lg:block"
      />
      {/* Main Content */}
      <main className={`pt-16 pb-20 lg:pb-6 transition-all duration-300 ${
        isSidebarCollapsed ? 'lg:ml-16' : 'lg:ml-64'
      }`}>
        <div className="container mx-auto px-4 lg:px-6 py-6">
          {/* Welcome Section */}
          <div className="mb-6">
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">
              Bonjour, {user?.name?.split(' ')?.[0]} 👋
            </h1>
            <p className="text-muted-foreground">
              {currentTime?.toLocaleDateString('fr-FR', { 
                weekday: 'long', 
                day: 'numeric', 
                month: 'long', 
                year: 'numeric' 
              })} • {currentTime?.toLocaleTimeString('fr-FR', { 
                hour: '2-digit', 
                minute: '2-digit' 
              })}
            </p>
          </div>

          {/* Desktop Layout */}
          <div className="hidden lg:grid lg:grid-cols-12 lg:gap-6">
            {/* Left Column */}
            <div className="lg:col-span-8 space-y-6">
              {/* Workspace Status */}
              <WorkspaceStatusCard
                currentWorkspace={currentWorkspace}
                activeSession={{
                  ...activeSession,
                  totalDuration: sessionDuration,
                  pauseDuration: pauseDuration,
                  currentPauseDuration: currentPauseDuration,
                  isPaused: isPaused,
                  isActive: isActive
                }}
                onPauseResume={handlePauseResume}
                onEndSession={handleEndSession}
                loading={sessionLoading}
              />

              {/* Department Objective */}
              <DepartmentObjectiveCard
                objective={departmentObjective}
                department={{ name: user?.department, color: "#1E40AF" }}
              />

              {/* Initiative Question */}
              <InitiativeQuestionCard
                question={initiativeQuestion}
                onSubmitResponse={handleSubmitInitiativeResponse}
                existingResponse={initiativeResponse}
              />
            </div>

            {/* Right Column */}
            <div className="lg:col-span-4 space-y-6">
              {/* Quick Actions */}
              <QuickActionsGrid
                user={user}
                onAction={handleQuickAction}
              />

              {/* Today's Summary */}
              <TodayTimeSummary
                timeData={timeData}
                sessions={sessions}
                onViewDetails={() => navigate('/time-history-analytics')}
                loading={statsLoading}
                error={statsError}
                onRefresh={refreshStats}
                progressPercentage={progressPercentage}
                isWorkingDay={isWorkingDay}
              />
            </div>
          </div>

          {/* Mobile Layout */}
          <div className="lg:hidden space-y-6">
            {/* Workspace Status */}
            <WorkspaceStatusCard
              currentWorkspace={currentWorkspace}
              activeSession={{
                ...activeSession,
                totalDuration: sessionDuration,
                pauseDuration: pauseDuration,
                currentPauseDuration: currentPauseDuration,
                isPaused: isPaused,
                isActive: isActive
              }}
              onPauseResume={handlePauseResume}
              onEndSession={handleEndSession}
              loading={sessionLoading}
            />

            {/* Department Objective */}
            <DepartmentObjectiveCard
              objective={departmentObjective}
              department={{ name: user?.department, color: "#1E40AF" }}
            />

            {/* Quick Actions */}
            <QuickActionsGrid
              user={user}
              onAction={handleQuickAction}
            />

            {/* Initiative Question */}
            <InitiativeQuestionCard
              question={initiativeQuestion}
              onSubmitResponse={handleSubmitInitiativeResponse}
              existingResponse={initiativeResponse}
            />

            {/* Today's Summary */}
            <TodayTimeSummary
              timeData={timeData}
              sessions={sessions}
              onViewDetails={() => navigate('/time-history-analytics')}
              loading={statsLoading}
              error={statsError}
              onRefresh={refreshStats}
              progressPercentage={progressPercentage}
              isWorkingDay={isWorkingDay}
            />
          </div>
        </div>
      </main>
      {/* Mobile Bottom Navigation */}
      <BottomTabNavigation user={user} />
      {/* Quick Action FAB */}
      <QuickActionFAB
        user={user}
        currentPath="/employee-dashboard"
        onAction={handleQuickAction}
        className="hidden lg:block"
      />
      {/* Notification Center (Mobile) */}
      <div className="lg:hidden">
        <NotificationCenter
          notifications={notifications}
          onNotificationClick={handleNotificationClick}
          onMarkAsRead={handleMarkAsRead}
          onMarkAllAsRead={handleMarkAllAsRead}
          onClearAll={handleClearAll}
          className="fixed top-4 right-4 z-200"
        />
      </div>
    </div>
  );
};

export default EmployeeDashboard;