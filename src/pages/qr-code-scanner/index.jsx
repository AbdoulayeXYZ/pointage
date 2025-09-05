import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '../../components/ui/Header';
import Icon from '../../components/AppIcon';
import Button from '../../components/ui/Button';

// Import components
import CameraViewfinder from './components/CameraViewfinder';
import WorkspaceStatusCard from './components/WorkspaceStatusCard';
import ManualWorkspaceSelector from './components/ManualWorkspaceSelector';
import ScanConfirmationModal from './components/ScanConfirmationModal';
import QuickActionsPanel from './components/QuickActionsPanel';

const QRCodeScanner = () => {
  const navigate = useNavigate();
  const [isScanning, setIsScanning] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [scannedWorkspace, setScannedWorkspace] = useState(null);
  const [isDegradedMode, setIsDegradedMode] = useState(false);
  const [scanError, setScanError] = useState(null);
  const [actionType, setActionType] = useState('clock-in');

  // Mock data
  const mockUser = {
    id: "emp_001",
    name: "Marie Dubois",
    email: "marie.dubois@artbeau.fr",
    department: "Production",
    role: "employee"
  };

  const mockCurrentWorkspace = {
    id: "ws_002",
    name: "Atelier Principal",
    location: "Bâtiment A - Niveau 1"
  };

  const mockWorkspaces = [
    {
      id: "ws_001",
      name: "Atelier de Finition",
      location: "Bâtiment A - Niveau 2",
      status: "active",
      occupancy: { current: 8, capacity: 12 }
    },
    {
      id: "ws_002", 
      name: "Atelier Principal",
      location: "Bâtiment A - Niveau 1",
      status: "active",
      occupancy: { current: 15, capacity: 20 }
    },
    {
      id: "ws_003",
      name: "Zone de Stockage",
      location: "Bâtiment B - Niveau 1", 
      status: "active",
      occupancy: { current: 3, capacity: 8 }
    },
    {
      id: "ws_004",
      name: "Bureau Design",
      location: "Bâtiment C - Niveau 2",
      status: "maintenance",
      occupancy: { current: 0, capacity: 6 }
    }
  ];

  const mockDepartments = [
    { id: "dept_001", name: "Production", employeeCount: 25 },
    { id: "dept_002", name: "Finition", employeeCount: 12 },
    { id: "dept_003", name: "Qualité", employeeCount: 8 },
    { id: "dept_004", name: "Logistique", employeeCount: 15 }
  ];

  const mockNotifications = [
    {
      id: "notif_001",
      title: "Nouvelle directive sécurité",
      message: "Mise à jour des protocoles de sécurité en atelier",
      type: "info",
      read: false,
      timestamp: new Date(Date.now() - 1800000)
    },
    {
      id: "notif_002", 
      title: "Pause déjeuner prolongée",
      message: "Votre pause déjeuner dépasse la durée autorisée",
      type: "warning",
      read: false,
      timestamp: new Date(Date.now() - 3600000)
    }
  ];

  const [isClocked, setIsClocked] = useState(true);
  const [sessionDuration, setSessionDuration] = useState(465); // 7h 45m in minutes

  // Simulate QR code scanning
  const handleScanSuccess = (qrData) => {
    setIsScanning(true);
    setScanError(null);

    // Simulate processing delay
    setTimeout(() => {
      try {
        // Mock QR code processing
        const workspaceId = qrData?.workspaceId || "ws_001";
        const workspace = mockWorkspaces?.find(w => w?.id === workspaceId);
        
        if (!workspace) {
          throw new Error("Espace de travail non trouvé");
        }

        if (workspace?.status !== 'active') {
          throw new Error("Cet espace de travail n'est pas disponible");
        }

        setScannedWorkspace(workspace);
        setActionType(isClocked ? 'clock-out' : 'clock-in');
        setShowConfirmation(true);
        setIsScanning(false);
      } catch (error) {
        setScanError(error?.message);
        setIsScanning(false);
      }
    }, 2000);
  };

  const handleScanError = (error) => {
    setScanError(error);
    setIsScanning(false);
  };

  const handleManualWorkspaceSelect = ({ workspace, method, justification }) => {
    setScannedWorkspace(workspace);
    setActionType(isClocked ? 'clock-out' : 'clock-in');
    setIsDegradedMode(method === 'manual_degraded');
    setShowConfirmation(true);
  };

  const handleConfirmAction = async (confirmationData) => {
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // Update state based on action
      if (confirmationData?.actionType === 'clock-in') {
        setIsClocked(true);
        setSessionDuration(0);
      } else {
        setIsClocked(false);
        setSessionDuration(null);
      }

      setShowConfirmation(false);
      setScannedWorkspace(null);
      setIsDegradedMode(false);
      
      // Show success message (could be a toast notification)
      console.log('Action confirmée:', confirmationData);
      
    } catch (error) {
      console.error('Erreur lors de la confirmation:', error);
    }
  };

  const handleEmergencyAction = () => {
    // Handle emergency action
    console.log('Action d\'urgence déclenchée');
    // Could open emergency modal or navigate to emergency page
  };

  const handleNotificationClick = (notification) => {
    console.log('Notification clicked:', notification);
  };

  // Update session duration every minute when clocked in
  useEffect(() => {
    if (!isClocked) return;

    const interval = setInterval(() => {
      setSessionDuration(prev => prev + 1);
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [isClocked]);

  return (
    <div className="min-h-screen bg-background">
      <Header 
        user={mockUser}
        notifications={mockNotifications}
        onNotificationClick={handleNotificationClick}
      />
      
      <main className="pt-16 pb-6">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Page Header */}
          <div className="mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Scanner QR Code</h1>
                <p className="text-muted-foreground mt-1">
                  Scannez le QR code de votre espace de travail pour pointer
                </p>
              </div>
              
              <Button
                variant="outline"
                onClick={() => navigate('/employee-dashboard')}
                iconName="ArrowLeft"
                iconPosition="left"
              >
                Retour
              </Button>
            </div>
          </div>

          {/* Error Alert */}
          {scanError && (
            <div className="mb-6 bg-error/10 border border-error/20 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Icon name="AlertCircle" size={20} className="text-error mt-0.5" />
                <div>
                  <h3 className="font-medium text-error">Erreur de scan</h3>
                  <p className="text-sm text-error/80 mt-1">{scanError}</p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setScanError(null)}
                    className="mt-2 text-error hover:bg-error/10"
                  >
                    Réessayer
                  </Button>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column - Status & Actions */}
            <div className="space-y-6">
              <WorkspaceStatusCard
                user={mockUser}
                currentWorkspace={isClocked ? mockCurrentWorkspace : null}
                isClocked={isClocked}
                sessionDuration={sessionDuration}
              />
              
              <QuickActionsPanel
                user={mockUser}
                onEmergencyAction={handleEmergencyAction}
              />
            </div>

            {/* Center Column - Camera */}
            <div className="lg:col-span-2 space-y-6">
              <CameraViewfinder
                onScanSuccess={handleScanSuccess}
                onScanError={handleScanError}
                isScanning={isScanning}
                className="h-96 lg:h-[500px]"
              />

              {/* Manual Selection */}
              <ManualWorkspaceSelector
                workspaces={mockWorkspaces}
                onWorkspaceSelect={handleManualWorkspaceSelect}
                isDegradedMode={false}
              />

              {/* Degraded Mode Option */}
              <div className="bg-card border border-border rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Icon name="AlertTriangle" size={20} className="text-warning" />
                    <div>
                      <p className="font-medium text-foreground">QR code illisible ?</p>
                      <p className="text-sm text-muted-foreground">
                        Utilisez le mode dégradé avec justification
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setIsDegradedMode(true)}
                    className="text-warning border-warning/20 hover:bg-warning/10"
                  >
                    Mode dégradé
                  </Button>
                </div>
              </div>

              {/* Degraded Mode Selector */}
              {isDegradedMode && (
                <ManualWorkspaceSelector
                  workspaces={mockWorkspaces}
                  onWorkspaceSelect={handleManualWorkspaceSelect}
                  isDegradedMode={true}
                />
              )}
            </div>
          </div>

          {/* Instructions */}
          <div className="mt-8 bg-muted/50 rounded-lg p-6">
            <h3 className="font-semibold text-foreground mb-4">Instructions d'utilisation</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-primary">1</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">Scanner le QR code</p>
                  <p className="text-sm text-muted-foreground">
                    Positionnez le QR code dans le cadre de la caméra
                  </p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-primary">2</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">Confirmer l'action</p>
                  <p className="text-sm text-muted-foreground">
                    Vérifiez les informations et confirmez votre pointage
                  </p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-accent/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-accent">3</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">Sélection manuelle</p>
                  <p className="text-sm text-muted-foreground">
                    Si le QR code ne fonctionne pas, utilisez la sélection manuelle
                  </p>
                </div>
              </div>
              
              <div className="flex items-start space-x-3">
                <div className="w-8 h-8 bg-warning/10 rounded-full flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-semibold text-warning">4</span>
                </div>
                <div>
                  <p className="font-medium text-foreground">Mode dégradé</p>
                  <p className="text-sm text-muted-foreground">
                    En cas de problème technique, justifiez votre sélection manuelle
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Confirmation Modal */}
      <ScanConfirmationModal
        isOpen={showConfirmation}
        workspace={scannedWorkspace}
        user={mockUser}
        departments={mockDepartments}
        actionType={actionType}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          setShowConfirmation(false);
          setScannedWorkspace(null);
          setIsDegradedMode(false);
        }}
      />
    </div>
  );
};

export default QRCodeScanner;