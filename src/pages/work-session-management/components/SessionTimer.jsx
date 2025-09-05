import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';

const SessionTimer = ({ 
  session = null,
  isActive = false,
  className = ""
}) => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [elapsedTime, setElapsedTime] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (session && session?.startTime) {
      const start = new Date(session.startTime);
      const now = new Date();
      const totalElapsed = Math.floor((now - start) / 1000);
      
      // Subtract pause durations
      const totalPauseTime = session?.pauses?.reduce((total, pause) => {
        if (pause?.endTime) {
          return total + Math.floor((new Date(pause.endTime) - new Date(pause.startTime)) / 1000);
        } else if (session?.isPaused) {
          return total + Math.floor((now - new Date(pause.startTime)) / 1000);
        }
        return total;
      }, 0) || 0;

      setElapsedTime(Math.max(0, totalElapsed - totalPauseTime));
    }
  }, [session, currentTime]);

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours?.toString()?.padStart(2, '0')}:${minutes?.toString()?.padStart(2, '0')}:${secs?.toString()?.padStart(2, '0')}`;
  };

  const formatDateTime = (date) => {
    return new Date(date)?.toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!session) {
    return (
      <div className={`bg-card border border-border rounded-lg p-6 text-center ${className}`}>
        <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
          <Icon name="Clock" size={32} className="text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-2">Aucune session active</h3>
        <p className="text-muted-foreground">Scannez un QR code pour commencer votre journée</p>
      </div>
    );
  }

  return (
    <div className={`bg-card border border-border rounded-lg p-6 ${className}`}>
      {/* Session Status */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className={`w-4 h-4 rounded-full ${
            session?.isPaused ? 'bg-warning pulse-gentle' : 'bg-success pulse-gentle'
          }`} />
          <span className={`text-sm font-medium ${
            session?.isPaused ? 'text-warning' : 'text-success'
          }`}>
            {session?.isPaused ? 'En pause' : 'Session active'}
          </span>
        </div>
        <div className="text-right">
          <p className="text-xs text-muted-foreground">Heure actuelle</p>
          <p className="text-sm font-medium text-foreground">
            {currentTime?.toLocaleTimeString('fr-FR', { 
              hour: '2-digit', 
              minute: '2-digit',
              second: '2-digit'
            })}
          </p>
        </div>
      </div>
      {/* Main Timer Display */}
      <div className="text-center mb-6">
        <div className="text-4xl lg:text-5xl font-mono font-bold text-primary mb-2">
          {formatTime(elapsedTime)}
        </div>
        <p className="text-muted-foreground">Temps de travail effectif</p>
      </div>
      {/* Session Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div className="bg-muted rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <Icon name="Clock" size={16} className="text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Début de session</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {formatDateTime(session?.startTime)}
          </p>
        </div>

        <div className="bg-muted rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <Icon name="MapPin" size={16} className="text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Espace de travail</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {session?.workspace?.name || 'Espace non défini'}
          </p>
        </div>
      </div>
      {/* Department & Objective */}
      {session?.department && (
        <div className="bg-accent/10 border border-accent/20 rounded-lg p-4 mb-4">
          <div className="flex items-center space-x-2 mb-2">
            <Icon name="Users" size={16} className="text-accent" />
            <span className="text-sm font-medium text-foreground">
              Département: {session?.department?.name}
            </span>
          </div>
          {session?.department?.dailyObjective && (
            <div className="mt-3">
              <p className="text-xs text-muted-foreground mb-1">Objectif du jour:</p>
              <p className="text-sm text-foreground">
                {session?.department?.dailyObjective}
              </p>
            </div>
          )}
        </div>
      )}
      {/* Current Pause Info */}
      {session?.isPaused && session?.currentPause && (
        <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Icon name="Pause" size={16} className="text-warning" />
              <span className="text-sm font-medium text-foreground">Pause en cours</span>
            </div>
            <span className="text-sm font-medium text-warning">
              {formatTime(Math.floor((currentTime - new Date(session.currentPause.startTime)) / 1000))}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Début: {formatDateTime(session?.currentPause?.startTime)}
          </p>
        </div>
      )}
    </div>
  );
};

export default SessionTimer;