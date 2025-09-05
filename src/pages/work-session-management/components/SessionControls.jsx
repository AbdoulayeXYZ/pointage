import React, { useState } from 'react';
import Button from '../../../components/ui/Button';


const SessionControls = ({ 
  session = null,
  onPause = () => {},
  onResume = () => {},
  onEndSession = () => {},
  onTransferWorkspace = () => {},
  isLoading = false,
  className = ""
}) => {
  const [actionLoading, setActionLoading] = useState(null);

  const handleAction = async (action, callback) => {
    setActionLoading(action);
    try {
      await callback();
    } finally {
      setActionLoading(null);
    }
  };

  if (!session) {
    return (
      <div className={`bg-card border border-border rounded-lg p-6 text-center ${className}`}>
        <p className="text-muted-foreground mb-4">Aucune session active à contrôler</p>
        <Button 
          variant="outline" 
          iconName="QrCode" 
          iconPosition="left"
          onClick={() => window.location.href = '/qr-code-scanner'}
        >
          Scanner QR Code
        </Button>
      </div>
    );
  }

  return (
    <div className={`bg-card border border-border rounded-lg p-6 ${className}`}>
      <h3 className="text-lg font-semibold text-foreground mb-6">Contrôles de session</h3>
      {/* Primary Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        {session?.isPaused ? (
          <Button
            variant="success"
            size="lg"
            fullWidth
            iconName="Play"
            iconPosition="left"
            loading={actionLoading === 'resume'}
            onClick={() => handleAction('resume', onResume)}
            className="h-14"
          >
            Reprendre
          </Button>
        ) : (
          <Button
            variant="warning"
            size="lg"
            fullWidth
            iconName="Pause"
            iconPosition="left"
            loading={actionLoading === 'pause'}
            onClick={() => handleAction('pause', onPause)}
            className="h-14"
          >
            Pause
          </Button>
        )}

        <Button
          variant="outline"
          size="lg"
          fullWidth
          iconName="ArrowRightLeft"
          iconPosition="left"
          loading={actionLoading === 'transfer'}
          onClick={() => handleAction('transfer', onTransferWorkspace)}
          className="h-14"
        >
          Changer d'espace
        </Button>
      </div>
      {/* Secondary Actions */}
      <div className="space-y-3">
        <Button
          variant="ghost"
          fullWidth
          iconName="History"
          iconPosition="left"
          onClick={() => window.location.href = '/time-history-analytics'}
        >
          Voir l'historique
        </Button>

        <Button
          variant="ghost"
          fullWidth
          iconName="BarChart3"
          iconPosition="left"
          onClick={() => window.location.href = '/employee-dashboard'}
        >
          Tableau de bord
        </Button>
      </div>
      {/* End Session */}
      <div className="border-t border-border pt-6 mt-6">
        <Button
          variant="destructive"
          fullWidth
          iconName="LogOut"
          iconPosition="left"
          loading={actionLoading === 'end'}
          onClick={() => handleAction('end', onEndSession)}
        >
          Terminer la journée
        </Button>
        <p className="text-xs text-muted-foreground text-center mt-2">
          Cette action terminera votre session de travail
        </p>
      </div>
      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4 mt-6 pt-6 border-t border-border">
        <div className="text-center">
          <div className="text-lg font-semibold text-primary">
            {session?.pauses?.length || 0}
          </div>
          <div className="text-xs text-muted-foreground">Pauses</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-semibold text-accent">
            {session?.workspace?.name?.substring(0, 8) || 'N/A'}
          </div>
          <div className="text-xs text-muted-foreground">Espace</div>
        </div>
        <div className="text-center">
          <div className="text-lg font-semibold text-success">
            {session?.department?.name?.substring(0, 8) || 'N/A'}
          </div>
          <div className="text-xs text-muted-foreground">Équipe</div>
        </div>
      </div>
    </div>
  );
};

export default SessionControls;