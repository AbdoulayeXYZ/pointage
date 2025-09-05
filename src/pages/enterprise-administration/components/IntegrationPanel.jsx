import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';

const IntegrationPanel = ({ 
  integrations = {},
  onIntegrationUpdate = () => {},
  onTestConnection = () => {},
  isLoading = false 
}) => {
  const [activeTab, setActiveTab] = useState('payroll');
  const [testResults, setTestResults] = useState({});

  // Mock integration configurations
  const [payrollConfig, setPayrollConfig] = useState({
    provider: 'sage',
    apiUrl: 'https://api.sage.fr/v1',
    apiKey: '••••••••••••••••',
    companyId: 'ARTBEAU001',
    exportFormat: 'csv',
    autoExport: true,
    exportSchedule: 'monthly',
    lastExport: '2025-08-25T10:30:00',
    status: 'connected'
  });

  const [webhookConfig, setWebhookConfig] = useState({
    clockInUrl: 'https://api.artbeau.fr/webhooks/clock-in',
    clockOutUrl: 'https://api.artbeau.fr/webhooks/clock-out',
    approvalUrl: 'https://api.artbeau.fr/webhooks/approval',
    secretKey: '••••••••••••••••',
    retryAttempts: 3,
    timeout: 30,
    enabled: true,
    lastActivity: '2025-08-30T16:15:00'
  });

  const [exportConfig, setExportConfig] = useState({
    defaultFormat: 'excel',
    includeHeaders: true,
    dateFormat: 'dd/mm/yyyy',
    timeFormat: '24h',
    encoding: 'utf-8',
    delimiter: ';',
    customFields: ['employee_id', 'department', 'workspace', 'duration']
  });

  const payrollProviders = [
    { value: 'sage', label: 'Sage Paie' },
    { value: 'cegid', label: 'Cegid Paie' },
    { value: 'silae', label: 'Silae' },
    { value: 'adp', label: 'ADP' },
    { value: 'custom', label: 'API personnalisée' }
  ];

  const exportFormatOptions = [
    { value: 'csv', label: 'CSV' },
    { value: 'excel', label: 'Excel (.xlsx)' },
    { value: 'json', label: 'JSON' },
    { value: 'xml', label: 'XML' }
  ];

  const scheduleOptions = [
    { value: 'daily', label: 'Quotidien' },
    { value: 'weekly', label: 'Hebdomadaire' },
    { value: 'monthly', label: 'Mensuel' },
    { value: 'manual', label: 'Manuel uniquement' }
  ];

  const dateFormatOptions = [
    { value: 'dd/mm/yyyy', label: 'DD/MM/YYYY' },
    { value: 'mm/dd/yyyy', label: 'MM/DD/YYYY' },
    { value: 'yyyy-mm-dd', label: 'YYYY-MM-DD' }
  ];

  const timeFormatOptions = [
    { value: '24h', label: '24 heures (14:30)' },
    { value: '12h', label: '12 heures (2:30 PM)' }
  ];

  const encodingOptions = [
    { value: 'utf-8', label: 'UTF-8' },
    { value: 'iso-8859-1', label: 'ISO-8859-1' },
    { value: 'windows-1252', label: 'Windows-1252' }
  ];

  const customFieldOptions = [
    { value: 'employee_id', label: 'ID Employé' },
    { value: 'department', label: 'Département' },
    { value: 'workspace', label: 'Espace de travail' },
    { value: 'duration', label: 'Durée' },
    { value: 'overtime', label: 'Heures supplémentaires' },
    { value: 'breaks', label: 'Pauses' },
    { value: 'cost_center', label: 'Centre de coût' }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'connected': return 'text-success';
      case 'error': return 'text-error';
      case 'warning': return 'text-warning';
      case 'disconnected': return 'text-muted-foreground';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'connected': return 'CheckCircle';
      case 'error': return 'XCircle';
      case 'warning': return 'AlertTriangle';
      case 'disconnected': return 'Circle';
      default: return 'Circle';
    }
  };

  const handleTestConnection = async (type) => {
    setTestResults(prev => ({ ...prev, [type]: 'testing' }));
    
    // Simulate API call
    setTimeout(() => {
      setTestResults(prev => ({ 
        ...prev, 
        [type]: Math.random() > 0.3 ? 'success' : 'error' 
      }));
    }, 2000);
  };

  const formatDate = (dateString) => {
    return new Date(dateString)?.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const tabs = [
    { key: 'payroll', label: 'Logiciel de paie', icon: 'Calculator' },
    { key: 'webhooks', label: 'Webhooks', icon: 'Webhook' },
    { key: 'exports', label: 'Formats d\'export', icon: 'Download' },
    { key: 'api', label: 'API & Sécurité', icon: 'Shield' }
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-foreground">Intégrations & API</h3>
        <p className="text-sm text-muted-foreground">
          Configuration des intégrations avec les systèmes externes
        </p>
      </div>
      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Icon name="Calculator" size={20} className="text-primary" />
              <div>
                <p className="font-medium text-foreground">Logiciel de paie</p>
                <p className="text-sm text-muted-foreground">Sage Paie</p>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name={getStatusIcon(payrollConfig?.status)} size={16} className={getStatusColor(payrollConfig?.status)} />
              <span className={`text-sm ${getStatusColor(payrollConfig?.status)}`}>
                {payrollConfig?.status === 'connected' ? 'Connecté' : 'Déconnecté'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Icon name="Webhook" size={20} className="text-accent" />
              <div>
                <p className="font-medium text-foreground">Webhooks</p>
                <p className="text-sm text-muted-foreground">3 endpoints</p>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name="CheckCircle" size={16} className="text-success" />
              <span className="text-sm text-success">Actifs</span>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Icon name="Download" size={20} className="text-secondary" />
              <div>
                <p className="font-medium text-foreground">Dernière export</p>
                <p className="text-sm text-muted-foreground">25/08/2025</p>
              </div>
            </div>
            <div className="flex items-center space-x-1">
              <Icon name="CheckCircle" size={16} className="text-success" />
              <span className="text-sm text-success">Réussi</span>
            </div>
          </div>
        </div>
      </div>
      {/* Tabs */}
      <div className="border-b border-border">
        <nav className="flex space-x-8">
          {tabs?.map((tab) => (
            <button
              key={tab?.key}
              onClick={() => setActiveTab(tab?.key)}
              className={`flex items-center space-x-2 py-2 px-1 border-b-2 font-medium text-sm transition-micro ${
                activeTab === tab?.key
                  ? 'border-primary text-primary' :'border-transparent text-muted-foreground hover:text-foreground hover:border-muted'
              }`}
            >
              <Icon name={tab?.icon} size={16} />
              <span>{tab?.label}</span>
            </button>
          ))}
        </nav>
      </div>
      {/* Tab Content */}
      <div className="bg-card border border-border rounded-lg p-6">
        {activeTab === 'payroll' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-medium text-foreground">Configuration du logiciel de paie</h4>
              <Button
                variant="outline"
                iconName="TestTube"
                iconPosition="left"
                onClick={() => handleTestConnection('payroll')}
                loading={testResults?.payroll === 'testing'}
              >
                Tester la connexion
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Fournisseur"
                options={payrollProviders}
                value={payrollConfig?.provider}
                onChange={(value) => setPayrollConfig(prev => ({ ...prev, provider: value }))}
              />

              <Input
                label="ID Entreprise"
                type="text"
                value={payrollConfig?.companyId}
                onChange={(e) => setPayrollConfig(prev => ({ ...prev, companyId: e?.target?.value }))}
                placeholder="Identifiant dans le système de paie"
              />

              <Input
                label="URL de l'API"
                type="url"
                value={payrollConfig?.apiUrl}
                onChange={(e) => setPayrollConfig(prev => ({ ...prev, apiUrl: e?.target?.value }))}
                placeholder="https://api.provider.com/v1"
              />

              <Input
                label="Clé API"
                type="password"
                value={payrollConfig?.apiKey}
                onChange={(e) => setPayrollConfig(prev => ({ ...prev, apiKey: e?.target?.value }))}
                placeholder="Clé d'authentification"
              />

              <Select
                label="Format d'export"
                options={exportFormatOptions}
                value={payrollConfig?.exportFormat}
                onChange={(value) => setPayrollConfig(prev => ({ ...prev, exportFormat: value }))}
              />

              <Select
                label="Planification"
                options={scheduleOptions}
                value={payrollConfig?.exportSchedule}
                onChange={(value) => setPayrollConfig(prev => ({ ...prev, exportSchedule: value }))}
              />
            </div>

            <div className="space-y-3">
              <Checkbox
                label="Export automatique"
                description="Exporter automatiquement les données selon la planification"
                checked={payrollConfig?.autoExport}
                onChange={(e) => setPayrollConfig(prev => ({ ...prev, autoExport: e?.target?.checked }))}
              />
            </div>

            {payrollConfig?.lastExport && (
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground">
                  Dernier export: {formatDate(payrollConfig?.lastExport)}
                </p>
              </div>
            )}

            {testResults?.payroll && (
              <div className={`p-4 rounded-lg ${
                testResults?.payroll === 'success' ? 'bg-success/10 border border-success/20' :
                testResults?.payroll === 'error'? 'bg-error/10 border border-error/20' : 'bg-muted/50'
              }`}>
                <div className="flex items-center space-x-2">
                  <Icon 
                    name={testResults?.payroll === 'success' ? 'CheckCircle' : 'XCircle'} 
                    size={16} 
                    className={testResults?.payroll === 'success' ? 'text-success' : 'text-error'} 
                  />
                  <span className={`text-sm ${
                    testResults?.payroll === 'success' ? 'text-success' : 'text-error'
                  }`}>
                    {testResults?.payroll === 'success' ? 'Connexion réussie' : 'Échec de la connexion'}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'webhooks' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-lg font-medium text-foreground">Configuration des Webhooks</h4>
              <Button
                variant="outline"
                iconName="TestTube"
                iconPosition="left"
                onClick={() => handleTestConnection('webhooks')}
                loading={testResults?.webhooks === 'testing'}
              >
                Tester les webhooks
              </Button>
            </div>

            <div className="space-y-4">
              <Input
                label="URL Pointage d'entrée"
                type="url"
                value={webhookConfig?.clockInUrl}
                onChange={(e) => setWebhookConfig(prev => ({ ...prev, clockInUrl: e?.target?.value }))}
                placeholder="https://api.example.com/clock-in"
              />

              <Input
                label="URL Pointage de sortie"
                type="url"
                value={webhookConfig?.clockOutUrl}
                onChange={(e) => setWebhookConfig(prev => ({ ...prev, clockOutUrl: e?.target?.value }))}
                placeholder="https://api.example.com/clock-out"
              />

              <Input
                label="URL Approbations"
                type="url"
                value={webhookConfig?.approvalUrl}
                onChange={(e) => setWebhookConfig(prev => ({ ...prev, approvalUrl: e?.target?.value }))}
                placeholder="https://api.example.com/approval"
              />

              <Input
                label="Clé secrète"
                type="password"
                value={webhookConfig?.secretKey}
                onChange={(e) => setWebhookConfig(prev => ({ ...prev, secretKey: e?.target?.value }))}
                description="Utilisée pour signer les requêtes webhook"
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input
                  label="Tentatives de retry"
                  type="number"
                  value={webhookConfig?.retryAttempts}
                  onChange={(e) => setWebhookConfig(prev => ({ ...prev, retryAttempts: parseInt(e?.target?.value) }))}
                  min="1"
                  max="10"
                />

                <Input
                  label="Timeout (secondes)"
                  type="number"
                  value={webhookConfig?.timeout}
                  onChange={(e) => setWebhookConfig(prev => ({ ...prev, timeout: parseInt(e?.target?.value) }))}
                  min="5"
                  max="120"
                />
              </div>

              <Checkbox
                label="Webhooks activés"
                description="Activer l'envoi des webhooks vers les URLs configurées"
                checked={webhookConfig?.enabled}
                onChange={(e) => setWebhookConfig(prev => ({ ...prev, enabled: e?.target?.checked }))}
              />
            </div>

            {webhookConfig?.lastActivity && (
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-sm text-muted-foreground">
                  Dernière activité: {formatDate(webhookConfig?.lastActivity)}
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'exports' && (
          <div className="space-y-6">
            <h4 className="text-lg font-medium text-foreground">Configuration des formats d'export</h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Format par défaut"
                options={exportFormatOptions}
                value={exportConfig?.defaultFormat}
                onChange={(value) => setExportConfig(prev => ({ ...prev, defaultFormat: value }))}
              />

              <Select
                label="Format de date"
                options={dateFormatOptions}
                value={exportConfig?.dateFormat}
                onChange={(value) => setExportConfig(prev => ({ ...prev, dateFormat: value }))}
              />

              <Select
                label="Format d'heure"
                options={timeFormatOptions}
                value={exportConfig?.timeFormat}
                onChange={(value) => setExportConfig(prev => ({ ...prev, timeFormat: value }))}
              />

              <Select
                label="Encodage"
                options={encodingOptions}
                value={exportConfig?.encoding}
                onChange={(value) => setExportConfig(prev => ({ ...prev, encoding: value }))}
              />

              <Input
                label="Délimiteur CSV"
                type="text"
                value={exportConfig?.delimiter}
                onChange={(e) => setExportConfig(prev => ({ ...prev, delimiter: e?.target?.value }))}
                maxLength="1"
                placeholder=";"
              />
            </div>

            <div className="space-y-3">
              <Checkbox
                label="Inclure les en-têtes"
                description="Ajouter une ligne d'en-tête dans les exports CSV/Excel"
                checked={exportConfig?.includeHeaders}
                onChange={(e) => setExportConfig(prev => ({ ...prev, includeHeaders: e?.target?.checked }))}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Champs personnalisés à inclure
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {customFieldOptions?.map((field) => (
                  <Checkbox
                    key={field?.value}
                    label={field?.label}
                    checked={exportConfig?.customFields?.includes(field?.value)}
                    onChange={(e) => {
                      const newFields = e?.target?.checked
                        ? [...exportConfig?.customFields, field?.value]
                        : exportConfig?.customFields?.filter(f => f !== field?.value);
                      setExportConfig(prev => ({ ...prev, customFields: newFields }));
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'api' && (
          <div className="space-y-6">
            <h4 className="text-lg font-medium text-foreground">API & Sécurité</h4>

            <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
              <div className="flex items-start space-x-3">
                <Icon name="Shield" size={20} className="text-warning mt-0.5" />
                <div>
                  <h5 className="font-medium text-warning mb-2">Sécurité API</h5>
                  <p className="text-sm text-muted-foreground">
                    Les clés API et tokens d'accès sont chiffrés et stockés de manière sécurisée. 
                    Renouvelez régulièrement vos clés pour maintenir la sécurité.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <h5 className="font-medium text-foreground">Clés API actives</h5>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div>
                      <p className="font-medium text-foreground">Clé principale</p>
                      <p className="text-sm text-muted-foreground">Créée le 15/01/2025</p>
                    </div>
                    <Button variant="outline" size="sm">
                      Renouveler
                    </Button>
                  </div>
                  <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                    <div>
                      <p className="font-medium text-foreground">Clé webhook</p>
                      <p className="text-sm text-muted-foreground">Créée le 20/02/2025</p>
                    </div>
                    <Button variant="outline" size="sm">
                      Renouveler
                    </Button>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h5 className="font-medium text-foreground">Limites d'utilisation</h5>
                <div className="space-y-3">
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-foreground">Requêtes/heure</span>
                      <span className="text-sm font-medium text-foreground">1,250 / 5,000</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full" style={{ width: '25%' }} />
                    </div>
                  </div>
                  <div className="p-3 bg-muted/50 rounded-lg">
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm text-foreground">Webhooks/jour</span>
                      <span className="text-sm font-medium text-foreground">450 / 1,000</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-accent h-2 rounded-full" style={{ width: '45%' }} />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      {/* Save Button */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-border">
        <Button
          variant="outline"
          onClick={() => {}}
        >
          Réinitialiser
        </Button>
        <Button
          onClick={() => onIntegrationUpdate(activeTab, {
            payroll: payrollConfig,
            webhooks: webhookConfig,
            exports: exportConfig
          })}
          loading={isLoading}
          iconName="Save"
          iconPosition="left"
        >
          Enregistrer la configuration
        </Button>
      </div>
    </div>
  );
};

export default IntegrationPanel;