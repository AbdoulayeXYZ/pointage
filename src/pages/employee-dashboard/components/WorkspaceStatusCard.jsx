import React from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const WorkspaceStatusCard = ({ 
  currentWorkspace = null,
  activeSession = null,
  onPauseResume = () => {},
  onEndSession = () => {},
  loading = false,
  className = ""
}) => {
  const formatDuration = (seconds) => {
    if (!seconds || seconds < 0) return '0min 00s';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}h ${minutes?.toString()?.padStart(2, '0')}min`;
    }
    return `${minutes}min ${secs?.toString()?.padStart(2, '0')}s`;
  };

  const getSessionStatus = () => {
    if (!activeSession) return { 
      status: 'inactive', 
      color: 'text-muted-foreground', 
      bgColor: 'bg-muted/50',
      label: 'Hors service'
    };
    
    if (activeSession?.isPaused || activeSession?.status === 'paused') {
      return { 
        status: 'paused', 
        color: 'text-warning', 
        bgColor: 'bg-warning/10',
        label: 'En pause'
      };
    }
    
    if (activeSession?.isActive || activeSession?.status === 'active') {
      return { 
        status: 'active', 
        color: 'text-success', 
        bgColor: 'bg-success/10',
        label: 'Session active'
      };
    }
    
    return { 
      status: 'inactive', 
      color: 'text-muted-foreground', 
      bgColor: 'bg-muted/50',
      label: 'Inactive'
    };
  };

  const sessionStatus = getSessionStatus();

  return (
    <div className={`bg-card border border-border rounded-lg p-6 shadow-soft ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className={`w-12 h-12 rounded-lg ${sessionStatus?.bgColor} flex items-center justify-center`}>
            <Icon name="MapPin" size={24} className={sessionStatus?.color} />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {currentWorkspace ? currentWorkspace?.name : 'Aucun espace actif'}
            </h2>
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                sessionStatus?.status === 'active' ? 'bg-success pulse-gentle' :
                sessionStatus?.status === 'paused' ? 'bg-warning pulse-gentle' : 
                'bg-muted-foreground'
              }`} />
              <span className={`text-sm ${sessionStatus?.color}`}>
                {sessionStatus?.label}
              </span>
              {loading && (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              )}
            </div>
          </div>
        </div>
        
        {currentWorkspace && (
          <div className="text-right">
            <p className="text-sm text-muted-foreground">Capacité</p>
            <p className="text-lg font-semibold text-foreground">
              {currentWorkspace?.current_occupancy || 0}/{currentWorkspace?.capacity || 0}
            </p>
            {currentWorkspace?.location && (
              <p className="text-xs text-muted-foreground mt-1">
                {currentWorkspace.location}
              </p>
            )}
          </div>
        )}
      </div>
      {/* Session Info */}
      {activeSession && (
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-muted rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Icon name="Clock" size={16} className="text-primary" />
              <span className="text-sm text-muted-foreground">Durée totale</span>
            </div>
            <p className="text-xl font-bold text-foreground">
              {formatDuration(activeSession?.totalDuration || 0)}
            </p>
          </div>
          
          <div className="bg-muted rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Icon name="Pause" size={16} className="text-warning" />
              <span className="text-sm text-muted-foreground">Temps de pause</span>
            </div>
            <p className="text-xl font-bold text-foreground">
              {formatDuration(activeSession?.pauseDuration || 0)}
            </p>
          </div>
        </div>
      )}
      {/* Action Buttons */}
      <div className="space-y-3">
        {activeSession ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant={(activeSession?.isPaused || activeSession?.status === 'paused') ? "default" : "outline"}
                onClick={() => onPauseResume(!(activeSession?.isPaused || activeSession?.status === 'paused'))}
                iconName={(activeSession?.isPaused || activeSession?.status === 'paused') ? "Play" : "Pause"}
                iconPosition="left"
                fullWidth
                className="h-12"
                disabled={loading}
                loading={loading}
              >
                {(activeSession?.isPaused || activeSession?.status === 'paused') ? 'Reprendre' : 'Pause'}
              </Button>
              
              <Button
                variant="destructive"
                onClick={onEndSession}
                iconName="Square"
                iconPosition="left"
                fullWidth
                className="h-12"
                disabled={loading}
                loading={loading}
              >
                Terminer
              </Button>
            </div>
            
            {(activeSession?.isPaused || activeSession?.status === 'paused') && (
              <div className="bg-warning/10 border border-warning/20 rounded-lg p-3">
                <div className="flex items-center space-x-2">
                  <Icon name="AlertTriangle" size={16} className="text-warning" />
                  <span className="text-sm text-warning font-medium">
                    Pause en cours depuis {formatDuration(activeSession?.currentPauseDuration || 0)}
                  </span>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-8">
            <Icon name="QrCode" size={48} className="mx-auto mb-4 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground mb-4">
              Scannez un QR code pour commencer votre session
            </p>
            <Button
              variant="default"
              iconName="QrCode"
              iconPosition="left"
              onClick={() => window.location.href = '/qr-code-scanner'}
            >
              Scanner QR Code
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default WorkspaceStatusCard;