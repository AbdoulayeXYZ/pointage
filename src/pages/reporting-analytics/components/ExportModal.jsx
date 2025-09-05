import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';

const ExportModal = ({ 
  isOpen = false,
  onClose = () => {},
  onExport = () => {},
  reportType = 'general',
  className = ""
}) => {
  const [exportConfig, setExportConfig] = useState({
    format: 'excel',
    dateRange: 'current',
    includeCharts: true,
    includeRawData: true,
    includeSummary: true,
    fileName: `rapport-${new Date()?.toISOString()?.split('T')?.[0]}`,
    email: '',
    schedule: false,
    scheduleFrequency: 'weekly'
  });

  const formatOptions = [
    { value: 'excel', label: 'Excel (.xlsx)' },
    { value: 'csv', label: 'CSV (.csv)' },
    { value: 'pdf', label: 'PDF (.pdf)' },
    { value: 'json', label: 'JSON (.json)' }
  ];

  const dateRangeOptions = [
    { value: 'current', label: 'Période actuelle' },
    { value: 'last7days', label: '7 derniers jours' },
    { value: 'last30days', label: '30 derniers jours' },
    { value: 'thisMonth', label: 'Ce mois' },
    { value: 'lastMonth', label: 'Mois dernier' },
    { value: 'custom', label: 'Période personnalisée' }
  ];

  const scheduleOptions = [
    { value: 'daily', label: 'Quotidien' },
    { value: 'weekly', label: 'Hebdomadaire' },
    { value: 'monthly', label: 'Mensuel' },
    { value: 'quarterly', label: 'Trimestriel' }
  ];

  const handleConfigChange = (key, value) => {
    setExportConfig(prev => ({ ...prev, [key]: value }));
  };

  const handleExport = () => {
    onExport(exportConfig);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
      <div className={`bg-card border border-border rounded-lg shadow-soft-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto ${className}`}>
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
              <Icon name="Download" size={20} className="text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Exporter le rapport</h2>
              <p className="text-sm text-muted-foreground">Configurez les options d'export</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
          >
            <Icon name="X" size={20} />
          </Button>
        </div>

        <div className="p-6 space-y-6">
          {/* Format Selection */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Format d'export</h3>
            <Select
              label="Format de fichier"
              options={formatOptions}
              value={exportConfig?.format}
              onChange={(value) => handleConfigChange('format', value)}
            />
          </div>

          {/* Date Range */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Période</h3>
            <Select
              label="Plage de dates"
              options={dateRangeOptions}
              value={exportConfig?.dateRange}
              onChange={(value) => handleConfigChange('dateRange', value)}
            />
          </div>

          {/* Content Options */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Contenu à inclure</h3>
            <div className="space-y-3">
              <Checkbox
                label="Graphiques et visualisations"
                checked={exportConfig?.includeCharts}
                onChange={(e) => handleConfigChange('includeCharts', e?.target?.checked)}
              />
              <Checkbox
                label="Données brutes"
                checked={exportConfig?.includeRawData}
                onChange={(e) => handleConfigChange('includeRawData', e?.target?.checked)}
              />
              <Checkbox
                label="Résumé exécutif"
                checked={exportConfig?.includeSummary}
                onChange={(e) => handleConfigChange('includeSummary', e?.target?.checked)}
              />
            </div>
          </div>

          {/* File Name */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Nom du fichier</h3>
            <Input
              label="Nom du fichier"
              value={exportConfig?.fileName}
              onChange={(e) => handleConfigChange('fileName', e?.target?.value)}
              placeholder="rapport-analytics"
            />
          </div>

          {/* Email Options */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Options d'envoi</h3>
            <Input
              label="Envoyer par email (optionnel)"
              type="email"
              value={exportConfig?.email}
              onChange={(e) => handleConfigChange('email', e?.target?.value)}
              placeholder="destinataire@entreprise.com"
            />
          </div>

          {/* Scheduling */}
          <div className="space-y-4">
            <h3 className="font-medium text-foreground">Planification</h3>
            <Checkbox
              label="Programmer des exports automatiques"
              checked={exportConfig?.schedule}
              onChange={(e) => handleConfigChange('schedule', e?.target?.checked)}
            />
            {exportConfig?.schedule && (
              <Select
                label="Fréquence"
                options={scheduleOptions}
                value={exportConfig?.scheduleFrequency}
                onChange={(value) => handleConfigChange('scheduleFrequency', value)}
              />
            )}
          </div>

          {/* Preview Info */}
          <div className="bg-muted/50 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <Icon name="Info" size={16} className="text-primary mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-foreground mb-1">Aperçu de l'export</p>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Format: {formatOptions?.find(f => f?.value === exportConfig?.format)?.label}</li>
                  <li>• Période: {dateRangeOptions?.find(d => d?.value === exportConfig?.dateRange)?.label}</li>
                  <li>• Taille estimée: ~2.5 MB</li>
                  {exportConfig?.schedule && (
                    <li>• Planification: {scheduleOptions?.find(s => s?.value === exportConfig?.scheduleFrequency)?.label}</li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-3 p-6 border-t border-border">
          <Button
            variant="outline"
            onClick={onClose}
          >
            Annuler
          </Button>
          <Button
            variant="default"
            iconName="Download"
            onClick={handleExport}
          >
            Exporter maintenant
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ExportModal;