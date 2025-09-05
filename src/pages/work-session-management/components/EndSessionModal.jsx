import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import { Checkbox } from '../../../components/ui/Checkbox';

const EndSessionModal = ({ 
  isOpen = false,
  onClose = () => {},
  onConfirm = () => {},
  session = null,
  isLoading = false,
  className = ""
}) => {
  const [confirmed, setConfirmed] = useState(false);
  const [feedback, setFeedback] = useState('');

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
  };

  const calculateSessionStats = () => {
    if (!session) return { totalTime: 0, pauseTime: 0, workTime: 0, pauseCount: 0 };

    const now = new Date();
    const start = new Date(session.startTime);
    const totalTime = Math.floor((now - start) / 1000);
    
    const pauseTime = session?.pauses?.reduce((total, pause) => {
      if (pause?.endTime) {
        return total + Math.floor((new Date(pause.endTime) - new Date(pause.startTime)) / 1000);
      } else if (session?.isPaused) {
        return total + Math.floor((now - new Date(pause.startTime)) / 1000);
      }
      return total;
    }, 0) || 0;

    const workTime = totalTime - pauseTime;
    const pauseCount = session?.pauses?.length || 0;

    return { totalTime, pauseTime, workTime, pauseCount };
  };

  const handleConfirm = async () => {
    const sessionData = {
      ...session,
      endTime: new Date()?.toISOString(),
      feedback: feedback?.trim(),
      finalStats: calculateSessionStats()
    };

    await onConfirm(sessionData);
    
    // Reset form
    setConfirmed(false);
    setFeedback('');
  };

  if (!isOpen || !session) return null;

  const stats = calculateSessionStats();

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
      <div className={`bg-card border border-border rounded-lg shadow-soft-xl w-full max-w-lg ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-error/10 rounded-lg flex items-center justify-center">
              <Icon name="LogOut" size={20} className="text-error" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">Terminer la journée</h3>
              <p className="text-sm text-muted-foreground">Résumé de votre session</p>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
          >
            <Icon name="X" size={16} />
          </Button>
        </div>

        {/* Session Summary */}
        <div className="p-6 space-y-6">
          {/* Time Stats */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-success/10 border border-success/20 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-success mb-1">
                {formatTime(stats?.workTime)}
              </div>
              <div className="text-sm text-muted-foreground">Temps de travail</div>
            </div>
            
            <div className="bg-warning/10 border border-warning/20 rounded-lg p-4 text-center">
              <div className="text-2xl font-bold text-warning mb-1">
                {formatTime(stats?.pauseTime)}
              </div>
              <div className="text-sm text-muted-foreground">Temps de pause</div>
            </div>
          </div>

          {/* Session Details */}
          <div className="space-y-3">
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-muted-foreground">Début de session:</span>
              <span className="text-sm font-medium text-foreground">
                {new Date(session.startTime)?.toLocaleString('fr-FR', {
                  day: '2-digit',
                  month: '2-digit',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </div>
            
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-muted-foreground">Espace de travail:</span>
              <span className="text-sm font-medium text-foreground">
                {session?.workspace?.name || 'Non défini'}
              </span>
            </div>
            
            <div className="flex items-center justify-between py-2 border-b border-border">
              <span className="text-sm text-muted-foreground">Nombre de pauses:</span>
              <span className="text-sm font-medium text-foreground">
                {stats?.pauseCount}
              </span>
            </div>
            
            <div className="flex items-center justify-between py-2">
              <span className="text-sm text-muted-foreground">Temps total:</span>
              <span className="text-sm font-medium text-foreground">
                {formatTime(stats?.totalTime)}
              </span>
            </div>
          </div>

          {/* Initiative Question */}
          <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
            <h4 className="text-sm font-medium text-foreground mb-3">
              Question du jour (optionnel)
            </h4>
            <p className="text-sm text-muted-foreground mb-3">
              Quelle est LA chose essentielle que vous pouvez faire cette semaine qui rendrait tout le reste plus facile ou inutile ?
            </p>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e?.target?.value)}
              placeholder="Votre réflexion..."
              className="w-full p-3 border border-border rounded-lg bg-background text-foreground placeholder-muted-foreground resize-none"
              rows={3}
              maxLength={500}
            />
            <div className="text-xs text-muted-foreground text-right mt-1">
              {feedback?.length}/500 caractères
            </div>
          </div>

          {/* Confirmation */}
          <div className="flex items-start space-x-3">
            <Checkbox
              checked={confirmed}
              onChange={(e) => setConfirmed(e?.target?.checked)}
            />
            <div className="text-sm">
              <p className="text-foreground">
                Je confirme que les informations sont correctes
              </p>
              <p className="text-muted-foreground mt-1">
                Cette action terminera définitivement votre session de travail
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-3 p-6 border-t border-border">
          <Button
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
          >
            Continuer à travailler
          </Button>
          
          <Button
            variant="destructive"
            onClick={handleConfirm}
            loading={isLoading}
            disabled={!confirmed}
            iconName="LogOut"
            iconPosition="left"
          >
            Terminer la journée
          </Button>
        </div>
      </div>
    </div>
  );
};

export default EndSessionModal;