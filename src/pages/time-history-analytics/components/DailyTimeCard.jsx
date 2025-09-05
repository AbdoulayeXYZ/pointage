import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const DailyTimeCard = ({ 
  date = new Date(),
  totalHours = 0,
  workspaces = [],
  pauseDuration = 0,
  corrections = [],
  disputes = [],
  sessions = [],
  onDisputeSubmit = () => {},
  className = ""
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const formatTime = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h${mins > 0 ? ` ${mins}min` : ''}`;
  };

  const formatDate = (date) => {
    return date?.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  const getStatusColor = () => {
    if (disputes?.length > 0) return 'text-warning';
    if (corrections?.length > 0) return 'text-accent';
    return 'text-success';
  };

  const getStatusIcon = () => {
    if (disputes?.length > 0) return 'AlertTriangle';
    if (corrections?.length > 0) return 'Edit';
    return 'CheckCircle';
  };

  const getTotalWorkspaceTime = () => {
    return workspaces?.reduce((total, workspace) => total + workspace?.duration, 0);
  };

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      {/* Header */}
      <div 
        className="p-4 cursor-pointer hover:bg-muted/50 transition-micro"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
              <Icon name="Calendar" size={20} className="text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground capitalize">
                {formatDate(date)}
              </h3>
              <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                <Icon name={getStatusIcon()} size={14} className={getStatusColor()} />
                <span>{formatTime(totalHours)}</span>
                {workspaces?.length > 1 && (
                  <>
                    <span>•</span>
                    <span>{workspaces?.length} espaces</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <div className="text-right">
              <p className="text-lg font-semibold text-foreground">
                {formatTime(totalHours)}
              </p>
              {pauseDuration > 0 && (
                <p className="text-xs text-muted-foreground">
                  Pause: {formatTime(pauseDuration)}
                </p>
              )}
            </div>
            <Icon 
              name={isExpanded ? "ChevronUp" : "ChevronDown"} 
              size={20} 
              className="text-muted-foreground" 
            />
          </div>
        </div>
      </div>
      {/* Expanded Content */}
      {isExpanded && (
        <div className="border-t border-border">
          {/* Workspace Breakdown */}
          {workspaces?.length > 0 && (
            <div className="p-4 border-b border-border">
              <h4 className="font-medium text-foreground mb-3">Répartition par espace</h4>
              <div className="space-y-2">
                {workspaces?.map((workspace, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-muted rounded-md">
                    <div className="flex items-center space-x-2">
                      <Icon name="Building" size={16} className="text-muted-foreground" />
                      <span className="text-sm text-foreground">{workspace?.name}</span>
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {formatTime(workspace?.duration)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Sessions Timeline */}
          {sessions?.length > 0 && (
            <div className="p-4 border-b border-border">
              <h4 className="font-medium text-foreground mb-3">Sessions de travail</h4>
              <div className="space-y-3">
                {sessions?.map((session, index) => (
                  <div key={index} className="flex items-center space-x-3 p-2 bg-muted rounded-md">
                    <div className="w-2 h-2 bg-primary rounded-full" />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground">
                          {session?.startTime} - {session?.endTime}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          {formatTime(session?.duration)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">{session?.workspace}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Corrections & Disputes */}
          {(corrections?.length > 0 || disputes?.length > 0) && (
            <div className="p-4 border-b border-border">
              <h4 className="font-medium text-foreground mb-3">Corrections & Litiges</h4>
              
              {corrections?.map((correction, index) => (
                <div key={`correction-${index}`} className="flex items-start space-x-3 p-2 bg-accent/10 rounded-md mb-2">
                  <Icon name="Edit" size={16} className="text-accent mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Correction approuvée</p>
                    <p className="text-xs text-muted-foreground">{correction?.reason}</p>
                    <p className="text-xs text-muted-foreground">Par: {correction?.approvedBy}</p>
                  </div>
                </div>
              ))}

              {disputes?.map((dispute, index) => (
                <div key={`dispute-${index}`} className="flex items-start space-x-3 p-2 bg-warning/10 rounded-md mb-2">
                  <Icon name="AlertTriangle" size={16} className="text-warning mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">Litige en cours</p>
                    <p className="text-xs text-muted-foreground">{dispute?.reason}</p>
                    <p className="text-xs text-muted-foreground">Statut: {dispute?.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="p-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                iconName="AlertTriangle"
                iconPosition="left"
                onClick={() => onDisputeSubmit(date)}
              >
                Signaler un oubli
              </Button>
              
              <Button
                variant="ghost"
                size="sm"
                iconName="Download"
                iconPosition="left"
              >
                Exporter
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DailyTimeCard;