import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/ui/Header';
import QuickActionFAB from '../../components/ui/QuickActionFAB';
import SessionTimer from './components/SessionTimer';
import SessionControls from './components/SessionControls';
import PauseHistory from './components/PauseHistory';
import WorkspaceTransferModal from './components/WorkspaceTransferModal';
import EndSessionModal from './components/EndSessionModal';

const WorkSessionManagement = () => {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [isEndModalOpen, setIsEndModalOpen] = useState(false);
  const [isPauseHistoryExpanded, setIsPauseHistoryExpanded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Mock user data
  useEffect(() => {
    const mockUser = {
      id: 'emp_001',
      name: 'Marie Dubois',
      email: 'marie.dubois@artbeau.fr',
      role: 'employee',
      department: 'Production',
      avatar: 'https://randomuser.me/api/portraits/women/32.jpg'
    };
    setUser(mockUser);

    // Mock active session
    const mockSession = {
      id: 'session_20250830_001',
      employeeId: 'emp_001',
      startTime: new Date(Date.now() - 4 * 60 * 60 * 1000)?.toISOString(), // 4 hours ago
      endTime: null,
      isPaused: false,
      currentPause: null,
      workspace: {
        id: 'ws_001',
        name: 'Atelier Principal',
        department: 'Production',
        qrCode: 'QR_WS_001'
      },
      department: {
        id: 'dept_001',
        name: 'Production',
        dailyObjective: `Finaliser la production des commandes prioritaires et maintenir la qualité des finitions selon les standards Art'Beau.`
      },
      pauses: [
        {
          id: 'pause_001',startTime: new Date(Date.now() - 3 * 60 * 60 * 1000)?.toISOString(),endTime: new Date(Date.now() - 3 * 60 * 60 * 1000 + 15 * 60 * 1000)?.toISOString(),reason: 'Pause déjeuner'
        },
        {
          id: 'pause_002',startTime: new Date(Date.now() - 1 * 60 * 60 * 1000)?.toISOString(),endTime: new Date(Date.now() - 1 * 60 * 60 * 1000 + 10 * 60 * 1000)?.toISOString(),reason: 'Pause café'
        }
      ]
    };
    setSession(mockSession);

    // Mock notifications
    const mockNotifications = [
      {
        id: 'notif_001',
        type: 'info',
        title: 'Objectif du jour mis à jour',
        message: 'Nouvel objectif disponible pour votre département',
        timestamp: new Date(Date.now() - 30 * 60 * 1000)?.toISOString(),
        read: false
      },
      {
        id: 'notif_002',
        type: 'warning',
        title: 'Rappel pause',
        message: 'Pensez à prendre une pause après 4h de travail',
        timestamp: new Date(Date.now() - 60 * 60 * 1000)?.toISOString(),
        read: false
      }
    ];
    setNotifications(mockNotifications);
  }, []);

  // Mock available workspaces for transfer
  const availableWorkspaces = [
    {
      id: 'ws_002',
      name: 'Atelier Finition',
      department: 'Production',
      status: 'active',
      occupancy: { current: 3, capacity: 8 }
    },
    {
      id: 'ws_003',
      name: 'Zone Assemblage',
      department: 'Production',
      status: 'active',
      occupancy: { current: 5, capacity: 10 }
    },
    {
      id: 'ws_004',
      name: 'Contrôle Qualité',
      department: 'Qualité',
      status: 'active',
      occupancy: { current: 2, capacity: 4 }
    }
  ];

  const handlePause = async () => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newPause = {
        id: `pause_${Date.now()}`,
        startTime: new Date()?.toISOString(),
        endTime: null,
        reason: 'Pause manuelle'
      };

      setSession(prev => ({
        ...prev,
        isPaused: true,
        currentPause: newPause,
        pauses: [...(prev?.pauses || []), newPause]
      }));
    } catch (error) {
      console.error('Erreur lors de la pause:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleResume = async () => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setSession(prev => {
        const updatedPauses = prev?.pauses?.map(pause => 
          pause?.id === prev?.currentPause?.id 
            ? { ...pause, endTime: new Date()?.toISOString() }
            : pause
        );

        return {
          ...prev,
          isPaused: false,
          currentPause: null,
          pauses: updatedPauses
        };
      });
    } catch (error) {
      console.error('Erreur lors de la reprise:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleWorkspaceTransfer = async (transferData) => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const newWorkspace = availableWorkspaces?.find(ws => ws?.id === transferData?.toWorkspaceId);
      
      setSession(prev => ({
        ...prev,
        workspace: newWorkspace,
        transfers: [
          ...(prev?.transfers || []),
          {
            ...transferData,
            timestamp: new Date()?.toISOString()
          }
        ]
      }));

      setIsTransferModalOpen(false);
    } catch (error) {
      console.error('Erreur lors du transfert:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEndSession = async (sessionData) => {
    setIsLoading(true);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Navigate to dashboard with success message
      navigate('/employee-dashboard', { 
        state: { 
          message: 'Session terminée avec succès',
          sessionSummary: sessionData?.finalStats
        }
      });
    } catch (error) {
      console.error('Erreur lors de la fin de session:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (action, data) => {
    switch (action) {
      case 'navigate':
        navigate(data);
        break;
      case 'emergency':
        // Handle emergency action
        alert('Fonction d\'urgence activée. Un superviseur sera notifié.');
        break;
      default:
        console.log('Action non reconnue:', action);
    }
  };

  const handleNotificationClick = (notification) => {
    // Mark as read and handle notification action
    setNotifications(prev => 
      prev?.map(n => n?.id === notification?.id ? { ...n, read: true } : n)
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={user}
        notifications={notifications}
        onNotificationClick={handleNotificationClick}
      />
      <main className="pt-16 pb-20">
        <div className="container mx-auto px-4 py-6 max-w-6xl">
          {/* Page Header */}
          <div className="mb-8">
            <h1 className="text-2xl lg:text-3xl font-bold text-foreground mb-2">
              Gestion de session
            </h1>
            <p className="text-muted-foreground">
              Contrôlez votre session de travail active et gérez vos pauses
            </p>
          </div>

          {/* Main Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Timer & Controls */}
            <div className="lg:col-span-2 space-y-6">
              {/* Session Timer */}
              <SessionTimer 
                session={session}
                isActive={session && !session?.isPaused}
              />

              {/* Session Controls */}
              <SessionControls
                session={session}
                onPause={handlePause}
                onResume={handleResume}
                onEndSession={() => setIsEndModalOpen(true)}
                onTransferWorkspace={() => setIsTransferModalOpen(true)}
                isLoading={isLoading}
              />
            </div>

            {/* Right Column - Pause History */}
            <div className="space-y-6">
              <PauseHistory
                pauses={session?.pauses || []}
                isExpanded={isPauseHistoryExpanded}
                onToggleExpanded={() => setIsPauseHistoryExpanded(!isPauseHistoryExpanded)}
              />

              {/* Quick Actions Card */}
              <div className="bg-card border border-border rounded-lg p-4">
                <h3 className="font-semibold text-foreground mb-4">Actions rapides</h3>
                <div className="space-y-2">
                  <button
                    onClick={() => navigate('/qr-code-scanner')}
                    className="w-full flex items-center space-x-3 p-3 rounded-lg bg-muted hover:bg-muted/80 transition-micro text-left"
                  >
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      <span className="text-primary text-sm">📱</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Scanner QR</p>
                      <p className="text-xs text-muted-foreground">Nouveau pointage</p>
                    </div>
                  </button>
                  
                  <button
                    onClick={() => navigate('/time-history-analytics')}
                    className="w-full flex items-center space-x-3 p-3 rounded-lg bg-muted hover:bg-muted/80 transition-micro text-left"
                  >
                    <div className="w-8 h-8 bg-accent/10 rounded-lg flex items-center justify-center">
                      <span className="text-accent text-sm">📊</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">Historique</p>
                      <p className="text-xs text-muted-foreground">Voir mes données</p>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      {/* Modals */}
      <WorkspaceTransferModal
        isOpen={isTransferModalOpen}
        onClose={() => setIsTransferModalOpen(false)}
        onTransfer={handleWorkspaceTransfer}
        currentWorkspace={session?.workspace}
        availableWorkspaces={availableWorkspaces}
        isLoading={isLoading}
      />
      <EndSessionModal
        isOpen={isEndModalOpen}
        onClose={() => setIsEndModalOpen(false)}
        onConfirm={handleEndSession}
        session={session}
        isLoading={isLoading}
      />
      {/* Quick Action FAB */}
      <QuickActionFAB
        user={user}
        currentPath="/work-session-management"
        onAction={handleQuickAction}
      />
    </div>
  );
};

export default WorkSessionManagement;