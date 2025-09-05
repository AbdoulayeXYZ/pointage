import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const SystemHealthPanel = ({ 
  onRefreshMetrics = () => {},
  onConfigureAlert = () => {},
  isLoading = false 
}) => {
  const [refreshInterval, setRefreshInterval] = useState(30);
  const [lastUpdate, setLastUpdate] = useState(new Date());

  // Mock system metrics
  const [systemMetrics, setSystemMetrics] = useState({
    performance: {
      responseTime: 145,
      throughput: 2450,
      errorRate: 0.02,
      uptime: 99.97
    },
    usage: {
      activeUsers: 127,
      totalSessions: 1834,
      apiCalls: 45230,
      storageUsed: 78.5
    },
    health: {
      database: 'healthy',
      api: 'healthy',
      webhooks: 'warning',
      exports: 'healthy'
    }
  });

  // Auto-refresh metrics
  useEffect(() => {
    const interval = setInterval(() => {
      // Simulate real-time updates
      setSystemMetrics(prev => ({
        ...prev,
        performance: {
          ...prev?.performance,
          responseTime: Math.max(100, prev?.performance?.responseTime + (Math.random() - 0.5) * 20),
          throughput: Math.max(2000, prev?.performance?.throughput + (Math.random() - 0.5) * 100),
          errorRate: Math.max(0, Math.min(1, prev?.performance?.errorRate + (Math.random() - 0.5) * 0.01))
        },
        usage: {
          ...prev?.usage,
          activeUsers: Math.max(100, prev?.usage?.activeUsers + Math.floor((Math.random() - 0.5) * 10)),
          apiCalls: prev?.usage?.apiCalls + Math.floor(Math.random() * 50)
        }
      }));
      setLastUpdate(new Date());
    }, refreshInterval * 1000);

    return () => clearInterval(interval);
  }, [refreshInterval]);

  const getHealthColor = (status) => {
    switch (status) {
      case 'healthy': return 'text-success';
      case 'warning': return 'text-warning';
      case 'error': return 'text-error';
      default: return 'text-muted-foreground';
    }
  };

  const getHealthIcon = (status) => {
    switch (status) {
      case 'healthy': return 'CheckCircle';
      case 'warning': return 'AlertTriangle';
      case 'error': return 'XCircle';
      default: return 'Circle';
    }
  };

  const getHealthLabel = (status) => {
    switch (status) {
      case 'healthy': return 'Sain';
      case 'warning': return 'Attention';
      case 'error': return 'Erreur';
      default: return 'Inconnu';
    }
  };

  const getPerformanceColor = (value, thresholds) => {
    if (value <= thresholds?.good) return 'text-success';
    if (value <= thresholds?.warning) return 'text-warning';
    return 'text-error';
  };

  const formatNumber = (num) => {
    if (num >= 1000000) return (num / 1000000)?.toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000)?.toFixed(1) + 'K';
    return num?.toString();
  };

  const formatUptime = (uptime) => {
    return `${uptime?.toFixed(2)}%`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h3 className="text-lg font-semibold text-foreground">État du système</h3>
          <p className="text-sm text-muted-foreground">
            Surveillance en temps réel des performances et de la santé du système
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-2 text-sm text-muted-foreground">
            <Icon name="Clock" size={16} />
            <span>Dernière mise à jour: {lastUpdate?.toLocaleTimeString('fr-FR')}</span>
          </div>
          <Button
            variant="outline"
            iconName="RefreshCw"
            iconPosition="left"
            onClick={onRefreshMetrics}
            loading={isLoading}
          >
            Actualiser
          </Button>
        </div>
      </div>
      {/* System Health Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Object.entries(systemMetrics?.health)?.map(([service, status]) => (
          <div key={service} className="bg-card border border-border rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Icon 
                  name={service === 'database' ? 'Database' : 
                        service === 'api' ? 'Server' :
                        service === 'webhooks' ? 'Webhook' : 'Download'} 
                  size={20} 
                  className="text-primary" 
                />
                <div>
                  <p className="font-medium text-foreground capitalize">
                    {service === 'webhooks' ? 'Webhooks' : service}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-1">
                <Icon name={getHealthIcon(status)} size={16} className={getHealthColor(status)} />
                <span className={`text-sm ${getHealthColor(status)}`}>
                  {getHealthLabel(status)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {/* Performance Metrics */}
      <div className="bg-card border border-border rounded-lg p-6">
        <h4 className="text-lg font-medium text-foreground mb-4">Métriques de performance</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-3 relative">
              <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray={`${Math.min(100, (300 - systemMetrics?.performance?.responseTime) / 3)}, 100`}
                  className={getPerformanceColor(systemMetrics?.performance?.responseTime, { good: 200, warning: 500 })}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-foreground">
                  {Math.round(systemMetrics?.performance?.responseTime)}
                </span>
              </div>
            </div>
            <p className="font-medium text-foreground">Temps de réponse</p>
            <p className="text-sm text-muted-foreground">ms (moyenne)</p>
          </div>

          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-3 relative">
              <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray={`${Math.min(100, systemMetrics?.performance?.throughput / 50)}, 100`}
                  className="text-success"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-foreground">
                  {formatNumber(systemMetrics?.performance?.throughput)}
                </span>
              </div>
            </div>
            <p className="font-medium text-foreground">Débit</p>
            <p className="text-sm text-muted-foreground">req/min</p>
          </div>

          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-3 relative">
              <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray={`${systemMetrics?.performance?.errorRate * 100}, 100`}
                  className={getPerformanceColor(systemMetrics?.performance?.errorRate, { good: 0.01, warning: 0.05 })}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-foreground">
                  {(systemMetrics?.performance?.errorRate * 100)?.toFixed(2)}
                </span>
              </div>
            </div>
            <p className="font-medium text-foreground">Taux d'erreur</p>
            <p className="text-sm text-muted-foreground">%</p>
          </div>

          <div className="text-center">
            <div className="w-20 h-20 mx-auto mb-3 relative">
              <svg className="w-20 h-20 transform -rotate-90" viewBox="0 0 36 36">
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className="text-muted"
                />
                <path
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray={`${systemMetrics?.performance?.uptime}, 100`}
                  className="text-success"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-lg font-bold text-foreground">
                  {formatUptime(systemMetrics?.performance?.uptime)}
                </span>
              </div>
            </div>
            <p className="font-medium text-foreground">Disponibilité</p>
            <p className="text-sm text-muted-foreground">30 derniers jours</p>
          </div>
        </div>
      </div>
      {/* Usage Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-card border border-border rounded-lg p-6">
          <h4 className="text-lg font-medium text-foreground mb-4">Utilisation en temps réel</h4>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Icon name="Users" size={16} className="text-primary" />
                <span className="text-sm text-foreground">Utilisateurs actifs</span>
              </div>
              <span className="text-lg font-bold text-foreground">
                {systemMetrics?.usage?.activeUsers}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Icon name="Activity" size={16} className="text-accent" />
                <span className="text-sm text-foreground">Sessions totales</span>
              </div>
              <span className="text-lg font-bold text-foreground">
                {formatNumber(systemMetrics?.usage?.totalSessions)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Icon name="Server" size={16} className="text-secondary" />
                <span className="text-sm text-foreground">Appels API</span>
              </div>
              <span className="text-lg font-bold text-foreground">
                {formatNumber(systemMetrics?.usage?.apiCalls)}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <Icon name="HardDrive" size={16} className="text-warning" />
                  <span className="text-sm text-foreground">Stockage utilisé</span>
                </div>
                <span className="text-lg font-bold text-foreground">
                  {systemMetrics?.usage?.storageUsed}%
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div 
                  className={`h-2 rounded-full transition-all duration-300 ${
                    systemMetrics?.usage?.storageUsed > 90 ? 'bg-error' :
                    systemMetrics?.usage?.storageUsed > 75 ? 'bg-warning' : 'bg-success'
                  }`}
                  style={{ width: `${systemMetrics?.usage?.storageUsed}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-6">
          <h4 className="text-lg font-medium text-foreground mb-4">Alertes et notifications</h4>
          
          <div className="space-y-3">
            <div className="flex items-start space-x-3 p-3 bg-warning/10 border border-warning/20 rounded-lg">
              <Icon name="AlertTriangle" size={16} className="text-warning mt-0.5" />
              <div>
                <p className="text-sm font-medium text-warning">Webhooks en délai</p>
                <p className="text-xs text-muted-foreground">
                  3 webhooks ont dépassé le timeout de 30 secondes
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-3 bg-primary/10 border border-primary/20 rounded-lg">
              <Icon name="Info" size={16} className="text-primary mt-0.5" />
              <div>
                <p className="text-sm font-medium text-primary">Maintenance programmée</p>
                <p className="text-xs text-muted-foreground">
                  Mise à jour système prévue dimanche 01/09 à 02h00
                </p>
              </div>
            </div>

            <div className="flex items-start space-x-3 p-3 bg-success/10 border border-success/20 rounded-lg">
              <Icon name="CheckCircle" size={16} className="text-success mt-0.5" />
              <div>
                <p className="text-sm font-medium text-success">Sauvegarde réussie</p>
                <p className="text-xs text-muted-foreground">
                  Sauvegarde automatique terminée à 03h00
                </p>
              </div>
            </div>
          </div>

          <Button
            variant="outline"
            size="sm"
            fullWidth
            iconName="Settings"
            iconPosition="left"
            onClick={onConfigureAlert}
            className="mt-4"
          >
            Configurer les alertes
          </Button>
        </div>
      </div>
      {/* Refresh Settings */}
      <div className="bg-muted/50 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium text-foreground">Actualisation automatique</p>
            <p className="text-sm text-muted-foreground">
              Les métriques sont actualisées toutes les {refreshInterval} secondes
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshInterval(10)}
              className={refreshInterval === 10 ? 'bg-primary text-primary-foreground' : ''}
            >
              10s
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshInterval(30)}
              className={refreshInterval === 30 ? 'bg-primary text-primary-foreground' : ''}
            >
              30s
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setRefreshInterval(60)}
              className={refreshInterval === 60 ? 'bg-primary text-primary-foreground' : ''}
            >
              1min
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemHealthPanel;