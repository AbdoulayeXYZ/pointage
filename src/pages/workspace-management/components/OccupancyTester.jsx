import React from 'react';
import { useOccupancyAnalytics } from '../../../hooks/useOccupancyAnalytics';
import Icon from '../../../components/AppIcon';

const OccupancyTester = () => {
  const {
    peakHour,
    lowHour,
    peakOccupancy,
    lowOccupancy,
    hourlyPattern,
    loading,
    error,
    getCurrentHourAnalysis,
    getBusinessHoursSummary
  } = useOccupancyAnalytics();

  const currentHourData = getCurrentHourAnalysis();
  const businessData = getBusinessHoursSummary();

  if (loading) {
    return (
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center space-x-2 text-sm text-muted-foreground">
          <Icon name="Clock" size={16} className="animate-spin" />
          <span>Analyse des données d'occupation en cours...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center space-x-2 text-sm text-error">
          <Icon name="AlertCircle" size={16} />
          <span>Erreur: {error}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card border border-border rounded-lg p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">
        Test des données d'occupation dynamiques
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Peak & Low Hours */}
        <div className="space-y-3">
          <h4 className="font-medium text-foreground">Heures d'affluence</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Pic d'occupation</span>
              <span className="text-sm font-medium text-foreground">
                {peakHour || 'Aucune donnée'} ({peakOccupancy} sessions)
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Creux d'occupation</span>
              <span className="text-sm font-medium text-foreground">
                {lowHour || 'Aucune donnée'} ({lowOccupancy} sessions)
              </span>
            </div>
          </div>
        </div>

        {/* Current Hour Analysis */}
        <div className="space-y-3">
          <h4 className="font-medium text-foreground">Analyse actuelle</h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Heure actuelle</span>
              <span className="text-sm font-medium text-foreground">
                {currentHourData.currentHour}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Occupation attendue</span>
              <span className="text-sm font-medium text-foreground">
                {currentHourData.expectedOccupancy} sessions
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Tendance</span>
              <span className={`text-sm font-medium ${
                currentHourData.trend === 'peak' ? 'text-error' :
                currentHourData.trend === 'low' ? 'text-success' :
                'text-warning'
              }`}>
                {currentHourData.trend === 'peak' ? 'Pic' : 
                 currentHourData.trend === 'low' ? 'Creux' : 'Normal'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Hourly Pattern Chart */}
      {hourlyPattern && hourlyPattern.length > 0 && (
        <div className="mt-6">
          <h4 className="font-medium text-foreground mb-3">
            Profil d'occupation (30 derniers jours)
          </h4>
          <div className="grid grid-cols-12 gap-1">
            {hourlyPattern.slice(0, 24).map((hour, index) => (
              <div key={index} className="text-center">
                <div 
                  className="bg-primary/20 rounded-sm mb-1"
                  style={{
                    height: `${Math.max(8, (hour.avgOccupancy / Math.max(1, Math.max(...hourlyPattern.map(h => h.avgOccupancy)))) * 40)}px`
                  }}
                />
                <span className="text-xs text-muted-foreground">
                  {index}h
                </span>
                <div className="text-xs text-foreground">
                  {hour.avgOccupancy}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Business Hours Summary */}
      <div className="mt-6 pt-4 border-t border-border">
        <h4 className="font-medium text-foreground mb-3">Heures d'affaires</h4>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">Occupation moyenne</span>
          <span className="text-sm font-medium text-foreground">
            {businessData.avgBusinessOccupancy} sessions
          </span>
        </div>
      </div>
    </div>
  );
};

export default OccupancyTester;
