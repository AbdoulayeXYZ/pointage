import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const TodayTimeSummary = ({ 
  timeData = null,
  sessions = [],
  onViewDetails = () => {},
  loading = false,
  error = null,
  onRefresh = () => {},
  progressPercentage = 0,
  isWorkingDay = false,
  className = ""
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Use provided data or show empty state
  const currentTimeData = timeData || {
    totalHours: 0,
    totalPauseTime: 0,
    workingTime: 0,
    expectedHours: 8,
    overtime: 0,
    sessionsCount: 0,
    lastClockIn: null,
    lastClockOut: null,
    efficiency: 0
  };
  
  const currentSessions = sessions || [];

  const formatHours = (hours) => {
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return `${h}h${m?.toString()?.padStart(2, '0')}`;
  };

  const getProgressPercentage = () => {
    return progressPercentage || Math.min((currentTimeData?.workingTime / currentTimeData?.expectedHours) * 100, 100);
  };

  const getStatusColor = () => {
    const percentage = getProgressPercentage();
    if (percentage >= 100) return 'text-success';
    if (percentage >= 75) return 'text-accent';
    if (percentage >= 50) return 'text-warning';
    return 'text-error';
  };

  const getSessionStatusIcon = (status) => {
    switch (status) {
      case 'active':
        return { icon: 'Play', color: 'text-success' };
      case 'paused':
        return { icon: 'Pause', color: 'text-warning' };
      case 'completed':
        return { icon: 'CheckCircle', color: 'text-muted-foreground' };
      default:
        return { icon: 'Circle', color: 'text-muted-foreground' };
    }
  };

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      {/* Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
              loading ? 'bg-muted animate-pulse' :
              error ? 'bg-destructive/10' :
              isWorkingDay ? 'bg-primary/10' : 'bg-muted/50'
            }`}>
              <Icon 
                name={error ? "AlertTriangle" : "Clock"} 
                size={24} 
                className={error ? "text-destructive" : "text-primary"} 
              />
            </div>
            <div>
              <h3 className="font-semibold text-foreground">
                Résumé du jour
                {loading && (
                  <div className="inline-block w-4 h-4 ml-2 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                )}
              </h3>
              <p className="text-sm text-muted-foreground">
                {new Date()?.toLocaleDateString('fr-FR', { 
                  weekday: 'long', 
                  day: 'numeric', 
                  month: 'long' 
                })}
              </p>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            {error && (
              <Button
                variant="ghost"
                size="sm"
                iconName="RefreshCw"
                onClick={onRefresh}
                disabled={loading}
              />
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsExpanded(!isExpanded)}
              disabled={loading}
            >
              <Icon 
                name="ChevronDown" 
                size={20} 
                className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`} 
              />
            </Button>
          </div>
        </div>
        
        {/* Error State */}
        {error && (
          <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
            <p className="text-sm text-destructive">
              Erreur lors du chargement: {error}
            </p>
          </div>
        )}
      </div>
      {/* Summary Stats */}
      <div className="p-6">
        {loading && !error ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center">
                <div className="w-16 h-8 bg-muted animate-pulse rounded mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Temps travaillé</p>
              </div>
              <div className="text-center">
                <div className="w-16 h-8 bg-muted animate-pulse rounded mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Temps de pause</p>
              </div>
            </div>
            <div className="w-full h-2 bg-muted animate-pulse rounded" />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground">
                  {formatHours(currentTimeData?.workingTime || 0)}
                </p>
                <p className="text-sm text-muted-foreground">Temps travaillé</p>
              </div>
              
              <div className="text-center">
                <p className="text-2xl font-bold text-foreground">
                  {formatHours(currentTimeData?.totalPauseTime || 0)}
                </p>
                <p className="text-sm text-muted-foreground">Temps de pause</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">Progression journalière</span>
                <span className={`text-sm font-medium ${getStatusColor()}`}>
                  {Math.round(getProgressPercentage())}%
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-500 ${
                    getProgressPercentage() >= 100 ? 'bg-success' :
                    getProgressPercentage() >= 75 ? 'bg-accent' :
                    getProgressPercentage() >= 50 ? 'bg-warning' : 'bg-primary'
                  }`}
                  style={{ width: `${Math.min(getProgressPercentage(), 100)}%` }}
                />
              </div>
              <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
                <span>0h</span>
                <span>{formatHours(currentTimeData?.expectedHours || 8)}</span>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-lg font-semibold text-foreground">
                  {currentTimeData?.sessionsCount || 0}
                </p>
                <p className="text-xs text-muted-foreground">Sessions</p>
              </div>
              
              <div>
                <p className="text-lg font-semibold text-foreground">
                  {currentTimeData?.efficiency || 0}%
                </p>
                <p className="text-xs text-muted-foreground">Efficacité</p>
              </div>
              
              <div>
                <p className={`text-lg font-semibold ${
                  (currentTimeData?.overtime || 0) > 0 ? 'text-warning' : 'text-muted-foreground'
                }`}>
                  {(currentTimeData?.overtime || 0) > 0 ? `+${formatHours(currentTimeData.overtime)}` : '0h'}
                </p>
                <p className="text-xs text-muted-foreground">Heures sup.</p>
              </div>
            </div>
          </>
        )}
      </div>
      {/* Expanded Details */}
      {isExpanded && !loading && (
        <div className="border-t border-border animate-slide-in">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-medium text-foreground">Sessions détaillées</h4>
              {!error && (
                <Button
                  variant="ghost"
                  size="sm"
                  iconName="RefreshCw"
                  onClick={onRefresh}
                  disabled={loading}
                />
              )}
            </div>
            
            {currentSessions.length === 0 ? (
              <div className="text-center py-8">
                <Icon name="Calendar" size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">
                  {isWorkingDay ? 'Aucune session détaillée disponible' : 'Aucune session aujourd\'hui'}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {currentSessions?.map((session) => {
                  const statusConfig = getSessionStatusIcon(session?.status);
                  return (
                    <div key={session?.id} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                      <div className="flex items-center space-x-3">
                        <Icon name={statusConfig?.icon} size={16} className={statusConfig?.color} />
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {session?.workspace || 'Espace inconnu'}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {session?.startTime} - {session?.endTime || 'En cours'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-foreground">
                          {formatHours(session?.duration || 0)}
                        </p>
                        {(session?.pauseTime || 0) > 0 && (
                          <p className="text-xs text-muted-foreground">
                            Pause: {formatHours(session.pauseTime)}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            <div className="mt-4 pt-4 border-t border-border">
              <Button
                variant="outline"
                fullWidth
                iconName="BarChart3"
                iconPosition="left"
                onClick={onViewDetails}
                disabled={loading}
              >
                Voir l'historique complet
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TodayTimeSummary;