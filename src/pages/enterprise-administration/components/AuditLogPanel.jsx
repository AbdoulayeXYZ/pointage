import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const AuditLogPanel = ({ 
  logs = [],
  onExportLogs = () => {},
  onFilterChange = () => {},
  isLoading = false 
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAction, setSelectedAction] = useState('all');
  const [selectedUser, setSelectedUser] = useState('all');
  const [dateRange, setDateRange] = useState({
    start: '2025-08-01',
    end: '2025-08-30'
  });

  // Mock audit logs
  const mockLogs = [
    {
      id: 1,
      timestamp: "2025-08-30T16:30:00",
      user: "Sophie Laurent",
      userRole: "admin",
      action: "user_created",
      resource: "Utilisateur",
      resourceId: "user_123",
      details: "Création de l\'utilisateur Marie Dubois",
      ipAddress: "192.168.1.100",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      severity: "info"
    },
    {
      id: 2,
      timestamp: "2025-08-30T16:15:00",
      user: "Pierre Martin",
      userRole: "supervisor",
      action: "time_correction_approved",
      resource: "Correction temps",
      resourceId: "correction_456",
      details: "Approbation correction temps pour Jean Moreau - 30/08/2025",
      ipAddress: "192.168.1.101",
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      severity: "info"
    },
    {
      id: 3,
      timestamp: "2025-08-30T15:45:00",
      user: "System",
      userRole: "system",
      action: "failed_login",
      resource: "Authentification",
      resourceId: "auth_789",
      details: "Tentative de connexion échouée pour marie.dubois@artbeau.fr",
      ipAddress: "203.0.113.42",
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 14_7_1 like Mac OS X)",
      severity: "warning"
    },
    {
      id: 4,
      timestamp: "2025-08-30T14:30:00",
      user: "Sophie Laurent",
      userRole: "admin",
      action: "settings_updated",
      resource: "Paramètres entreprise",
      resourceId: "settings_001",
      details: "Modification des heures légales: 35h → 37h",
      ipAddress: "192.168.1.100",
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      severity: "high"
    },
    {
      id: 5,
      timestamp: "2025-08-30T13:15:00",
      user: "Marie Dubois",
      userRole: "employee",
      action: "clock_in",
      resource: "Pointage",
      resourceId: "clock_101",
      details: "Pointage d\'entrée - Atelier Production",
      ipAddress: "192.168.1.102",
      userAgent: "Mozilla/5.0 (Android 11; Mobile; rv:68.0)",
      severity: "info"
    },
    {
      id: 6,
      timestamp: "2025-08-30T12:00:00",
      user: "System",
      userRole: "system",
      action: "data_export",
      resource: "Export données",
      resourceId: "export_202",
      details: "Export automatique vers Sage Paie - 1,250 enregistrements",
      ipAddress: "127.0.0.1",
      userAgent: "Art'Beau-Pointage/1.0 (Automated Export)",
      severity: "info"
    }
  ];

  const actionOptions = [
    { value: 'all', label: 'Toutes les actions' },
    { value: 'user_created', label: 'Création utilisateur' },
    { value: 'user_updated', label: 'Modification utilisateur' },
    { value: 'user_deleted', label: 'Suppression utilisateur' },
    { value: 'settings_updated', label: 'Modification paramètres' },
    { value: 'time_correction_approved', label: 'Approbation correction' },
    { value: 'clock_in', label: 'Pointage entrée' },
    { value: 'clock_out', label: 'Pointage sortie' },
    { value: 'failed_login', label: 'Échec connexion' },
    { value: 'data_export', label: 'Export données' }
  ];

  const userOptions = [
    { value: 'all', label: 'Tous les utilisateurs' },
    { value: 'Sophie Laurent', label: 'Sophie Laurent' },
    { value: 'Pierre Martin', label: 'Pierre Martin' },
    { value: 'Marie Dubois', label: 'Marie Dubois' },
    { value: 'System', label: 'Système' }
  ];

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'high': return 'text-error';
      case 'warning': return 'text-warning';
      case 'info': return 'text-primary';
      default: return 'text-muted-foreground';
    }
  };

  const getSeverityIcon = (severity) => {
    switch (severity) {
      case 'high': return 'AlertTriangle';
      case 'warning': return 'AlertCircle';
      case 'info': return 'Info';
      default: return 'Circle';
    }
  };

  const getSeverityLabel = (severity) => {
    switch (severity) {
      case 'high': return 'Élevé';
      case 'warning': return 'Attention';
      case 'info': return 'Information';
      default: return severity;
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'user_created': case'user_updated': case'user_deleted':
        return 'User';
      case 'settings_updated':
        return 'Settings';
      case 'time_correction_approved':
        return 'CheckCircle';
      case 'clock_in': case'clock_out':
        return 'Clock';
      case 'failed_login':
        return 'Shield';
      case 'data_export':
        return 'Download';
      default:
        return 'Activity';
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString)?.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const filteredLogs = mockLogs?.filter(log => {
    const matchesSearch = log?.details?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                         log?.user?.toLowerCase()?.includes(searchTerm?.toLowerCase());
    const matchesAction = selectedAction === 'all' || log?.action === selectedAction;
    const matchesUser = selectedUser === 'all' || log?.user === selectedUser;
    
    return matchesSearch && matchesAction && matchesUser;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Journal d'audit</h3>
          <p className="text-sm text-muted-foreground">
            Historique complet des actions effectuées dans le système
          </p>
        </div>
        
        <div className="flex space-x-2">
          <Button
            variant="outline"
            iconName="Download"
            iconPosition="left"
            onClick={() => onExportLogs(filteredLogs)}
          >
            Exporter
          </Button>
          <Button
            variant="outline"
            iconName="RefreshCw"
            iconPosition="left"
            loading={isLoading}
          >
            Actualiser
          </Button>
        </div>
      </div>
      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="Activity" size={20} className="text-primary" />
            <div>
              <p className="text-2xl font-bold text-foreground">{mockLogs?.length}</p>
              <p className="text-sm text-muted-foreground">Actions totales</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="AlertTriangle" size={20} className="text-error" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {mockLogs?.filter(l => l?.severity === 'high')?.length}
              </p>
              <p className="text-sm text-muted-foreground">Alertes élevées</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="AlertCircle" size={20} className="text-warning" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {mockLogs?.filter(l => l?.severity === 'warning')?.length}
              </p>
              <p className="text-sm text-muted-foreground">Avertissements</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="Users" size={20} className="text-accent" />
            <div>
              <p className="text-2xl font-bold text-foreground">
                {new Set(mockLogs.map(l => l.user))?.size}
              </p>
              <p className="text-sm text-muted-foreground">Utilisateurs actifs</p>
            </div>
          </div>
        </div>
      </div>
      {/* Filters */}
      <div className="bg-card border border-border rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <Input
            type="search"
            placeholder="Rechercher dans les logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e?.target?.value)}
          />
          
          <Select
            placeholder="Filtrer par action"
            options={actionOptions}
            value={selectedAction}
            onChange={setSelectedAction}
          />
          
          <Select
            placeholder="Filtrer par utilisateur"
            options={userOptions}
            value={selectedUser}
            onChange={setSelectedUser}
          />
          
          <Input
            label="Date début"
            type="date"
            value={dateRange?.start}
            onChange={(e) => setDateRange(prev => ({ ...prev, start: e?.target?.value }))}
          />
          
          <Input
            label="Date fin"
            type="date"
            value={dateRange?.end}
            onChange={(e) => setDateRange(prev => ({ ...prev, end: e?.target?.value }))}
          />
        </div>
      </div>
      {/* Logs Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="text-left p-4 font-medium text-foreground">Horodatage</th>
                <th className="text-left p-4 font-medium text-foreground">Utilisateur</th>
                <th className="text-left p-4 font-medium text-foreground">Action</th>
                <th className="text-left p-4 font-medium text-foreground">Détails</th>
                <th className="text-left p-4 font-medium text-foreground">Sévérité</th>
                <th className="text-left p-4 font-medium text-foreground">IP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredLogs?.map((log) => (
                <tr key={log?.id} className="hover:bg-muted/50 transition-micro">
                  <td className="p-4">
                    <span className="text-sm font-mono text-foreground">
                      {formatDate(log?.timestamp)}
                    </span>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium text-primary-foreground">
                          {log?.user?.charAt(0)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{log?.user}</p>
                        <p className="text-xs text-muted-foreground capitalize">{log?.userRole}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <Icon name={getActionIcon(log?.action)} size={16} className="text-muted-foreground" />
                      <span className="text-sm text-foreground">{log?.resource}</span>
                    </div>
                  </td>
                  <td className="p-4">
                    <p className="text-sm text-foreground max-w-md truncate" title={log?.details}>
                      {log?.details}
                    </p>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center space-x-2">
                      <Icon 
                        name={getSeverityIcon(log?.severity)} 
                        size={16} 
                        className={getSeverityColor(log?.severity)} 
                      />
                      <span className={`text-sm ${getSeverityColor(log?.severity)}`}>
                        {getSeverityLabel(log?.severity)}
                      </span>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="text-sm font-mono text-muted-foreground">
                      {log?.ipAddress}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Affichage de {filteredLogs?.length} résultats sur {mockLogs?.length} au total
        </p>
        
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" disabled>
            <Icon name="ChevronLeft" size={16} />
            Précédent
          </Button>
          <span className="text-sm text-muted-foreground">Page 1 sur 1</span>
          <Button variant="outline" size="sm" disabled>
            Suivant
            <Icon name="ChevronRight" size={16} />
          </Button>
        </div>
      </div>
      {/* Compliance Information */}
      <div className="bg-primary/10 border border-primary/20 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Icon name="Shield" size={20} className="text-primary mt-0.5" />
          <div>
            <h4 className="font-medium text-primary mb-2">Conformité et archivage</h4>
            <p className="text-sm text-muted-foreground">
              Les journaux d'audit sont conservés pendant 5 ans conformément aux exigences légales. 
              Toutes les actions sont horodatées et signées cryptographiquement pour garantir leur intégrité. 
              Les données sont automatiquement archivées et peuvent être exportées pour les contrôles réglementaires.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuditLogPanel;