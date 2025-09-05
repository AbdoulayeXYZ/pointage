import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const PauseHistory = ({ 
  pauses = [],
  isExpanded = false,
  onToggleExpanded = () => {},
  className = ""
}) => {
  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  const formatDateTime = (date) => {
    return new Date(date)?.toLocaleString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const calculatePauseDuration = (pause) => {
    if (pause?.endTime) {
      return Math.floor((new Date(pause.endTime) - new Date(pause.startTime)) / 1000);
    } else {
      // Current pause
      return Math.floor((new Date() - new Date(pause.startTime)) / 1000);
    }
  };

  const totalPauseTime = pauses?.reduce((total, pause) => {
    return total + calculatePauseDuration(pause);
  }, 0);

  const todayPauses = pauses?.filter(pause => {
    const pauseDate = new Date(pause.startTime)?.toDateString();
    const today = new Date()?.toDateString();
    return pauseDate === today;
  });

  return (
    <div className={`bg-card border border-border rounded-lg ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Icon name="Coffee" size={20} className="text-muted-foreground" />
            <div>
              <h3 className="font-semibold text-foreground">Historique des pauses</h3>
              <p className="text-sm text-muted-foreground">
                {todayPauses?.length} pause{todayPauses?.length !== 1 ? 's' : ''} aujourd'hui
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-3">
            <div className="text-right">
              <div className="text-lg font-semibold text-warning">
                {formatTime(totalPauseTime)}
              </div>
              <div className="text-xs text-muted-foreground">Total</div>
            </div>
            
            <Button
              variant="ghost"
              size="icon"
              onClick={onToggleExpanded}
            >
              <Icon 
                name="ChevronDown" 
                size={16} 
                className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              />
            </Button>
          </div>
        </div>
      </div>
      {/* Quick Summary */}
      {!isExpanded && todayPauses?.length > 0 && (
        <div className="p-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Dernière pause:</span>
            <span className="text-foreground">
              {formatDateTime(todayPauses?.[todayPauses?.length - 1]?.startTime)} - {
                todayPauses?.[todayPauses?.length - 1]?.endTime 
                  ? formatDateTime(todayPauses?.[todayPauses?.length - 1]?.endTime)
                  : 'En cours'
              }
            </span>
          </div>
        </div>
      )}
      {/* Expanded History */}
      {isExpanded && (
        <div className="p-4">
          {todayPauses?.length === 0 ? (
            <div className="text-center py-8">
              <Icon name="Coffee" size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground">Aucune pause aujourd'hui</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayPauses?.map((pause, index) => {
                const duration = calculatePauseDuration(pause);
                const isActive = !pause?.endTime;
                
                return (
                  <div 
                    key={index}
                    className={`flex items-center justify-between p-3 rounded-lg border ${
                      isActive 
                        ? 'border-warning bg-warning/5' :'border-border bg-muted/30'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        isActive ? 'bg-warning text-warning-foreground' : 'bg-muted text-muted-foreground'
                      }`}>
                        <Icon name={isActive ? "Pause" : "Coffee"} size={16} />
                      </div>
                      
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-foreground">
                            Pause #{index + 1}
                          </span>
                          {isActive && (
                            <span className="text-xs bg-warning text-warning-foreground px-2 py-1 rounded-full">
                              En cours
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {formatDateTime(pause?.startTime)} - {
                            pause?.endTime ? formatDateTime(pause?.endTime) : 'En cours'
                          }
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-sm font-medium ${
                        isActive ? 'text-warning' : 'text-foreground'
                      }`}>
                        {formatTime(duration)}
                      </div>
                      {pause?.reason && (
                        <div className="text-xs text-muted-foreground">
                          {pause?.reason}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Weekly Summary */}
          {todayPauses?.length > 0 && (
            <div className="mt-6 pt-4 border-t border-border">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-lg font-semibold text-primary">
                    {Math.round(totalPauseTime / 60)} min
                  </div>
                  <div className="text-xs text-muted-foreground">Aujourd'hui</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-accent">
                    {Math.round(todayPauses?.length > 0 ? totalPauseTime / todayPauses?.length / 60 : 0)} min
                  </div>
                  <div className="text-xs text-muted-foreground">Moyenne</div>
                </div>
                <div>
                  <div className="text-lg font-semibold text-success">
                    {todayPauses?.length}
                  </div>
                  <div className="text-xs text-muted-foreground">Pauses</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PauseHistory;