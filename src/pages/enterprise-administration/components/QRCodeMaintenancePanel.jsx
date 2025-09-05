import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';

const QRCodeMaintenancePanel = ({ 
  onMaintenanceAction = () => {},
  onBulkReprint = () => {},
  onReplaceQRCode = () => {},
  isLoading = false 
}) => {
  const [activeTab, setActiveTab] = useState('maintenance');
  const [selectedCodes, setSelectedCodes] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [showReprintModal, setShowReprintModal] = useState(false);

  // Mock QR codes data with maintenance info
  const qrCodes = [
    {
      id: 1,
      workspaceId: 'WS-001',
      workspaceName: 'Station Assembly Line 1',
      location: 'Atelier A - Ligne 1',
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=WS-001',
      status: 'active',
      lastScanned: '2025-08-30T14:30:00',
      printedDate: '2025-08-15T09:00:00',
      scanCount: 1247,
      condition: 'good',
      issues: [],
      printHistory: [
        { date: '2025-08-15T09:00:00', reason: 'Initial creation', printedBy: 'Sophie Laurent' },
        { date: '2025-07-10T14:00:00', reason: 'Replacement - damaged', printedBy: 'Pierre Martin' }
      ]
    },
    {
      id: 2,
      workspaceId: 'WS-002',
      workspaceName: 'Quality Control Station',
      location: 'Atelier B - Zone Qualité',
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=WS-002',
      status: 'warning',
      lastScanned: '2025-08-29T16:15:00',
      printedDate: '2025-06-20T11:30:00',
      scanCount: 892,
      condition: 'worn',
      issues: ['Edges slightly damaged', 'Some fading visible'],
      printHistory: [
        { date: '2025-06-20T11:30:00', reason: 'Initial creation', printedBy: 'Marie Dubois' }
      ]
    },
    {
      id: 3,
      workspaceId: 'WS-003',
      workspaceName: 'Packaging Station',
      location: 'Atelier C - Emballage',
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=WS-003',
      status: 'critical',
      lastScanned: '2025-08-25T12:00:00',
      printedDate: '2025-05-10T08:15:00',
      scanCount: 2156,
      condition: 'damaged',
      issues: ['Severely faded', 'Torn corner', 'Difficult to scan'],
      printHistory: [
        { date: '2025-05-10T08:15:00', reason: 'Initial creation', printedBy: 'Jean Moreau' },
        { date: '2025-03-15T10:00:00', reason: 'Replacement - lost', printedBy: 'Sophie Laurent' }
      ]
    },
    {
      id: 4,
      workspaceId: 'WS-004',
      workspaceName: 'Storage Area Main',
      location: 'Entrepôt - Zone A',
      qrCodeUrl: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=WS-004',
      status: 'inactive',
      lastScanned: '2025-08-20T09:45:00',
      printedDate: '2025-08-01T13:20:00',
      scanCount: 45,
      condition: 'good',
      issues: [],
      printHistory: [
        { date: '2025-08-01T13:20:00', reason: 'New workspace', printedBy: 'Pierre Martin' }
      ]
    }
  ];

  const statusOptions = [
    { value: 'all', label: 'Tous les statuts' },
    { value: 'active', label: 'Actifs' },
    { value: 'warning', label: 'Avertissement' },
    { value: 'critical', label: 'Critique' },
    { value: 'inactive', label: 'Inactifs' }
  ];

  const [reprintOptions, setReprintOptions] = useState({
    reason: 'maintenance',
    size: '256',
    format: 'png',
    includeText: true,
    backgroundColor: '#FFFFFF',
    foregroundColor: '#000000',
    printDate: new Date()?.toISOString()?.split('T')?.[0],
    notes: ''
  });

  const reasonOptions = [
    { value: 'maintenance', label: 'Maintenance préventive' },
    { value: 'damaged', label: 'Code endommagé' },
    { value: 'lost', label: 'Code perdu' },
    { value: 'faded', label: 'Code décoloré' },
    { value: 'upgrade', label: 'Mise à niveau' },
    { value: 'relocation', label: 'Déménagement d\'espace' }
  ];

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return 'text-success';
      case 'warning': return 'text-warning';
      case 'critical': return 'text-destructive';
      case 'inactive': return 'text-muted-foreground';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active': return 'Actif';
      case 'warning': return 'Avertissement';
      case 'critical': return 'Critique';
      case 'inactive': return 'Inactif';
      default: return status;
    }
  };

  const getConditionColor = (condition) => {
    switch (condition) {
      case 'good': return 'text-success';
      case 'worn': return 'text-warning';
      case 'damaged': return 'text-destructive';
      default: return 'text-muted-foreground';
    }
  };

  const getConditionBadge = (condition) => {
    switch (condition) {
      case 'good': return 'Bon état';
      case 'worn': return 'Usé';
      case 'damaged': return 'Endommagé';
      default: return condition;
    }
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

  const filteredCodes = qrCodes?.filter(code => {
    const matchesSearch = code?.workspaceName?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                         code?.workspaceId?.toLowerCase()?.includes(searchTerm?.toLowerCase()) ||
                         code?.location?.toLowerCase()?.includes(searchTerm?.toLowerCase());
    const matchesStatus = filterStatus === 'all' || code?.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  const handleCodeSelect = (codeId) => {
    setSelectedCodes(prev => 
      prev?.includes(codeId) 
        ? prev?.filter(id => id !== codeId)
        : [...prev, codeId]
    );
  };

  const handleSelectAll = () => {
    if (selectedCodes?.length === filteredCodes?.length) {
      setSelectedCodes([]);
    } else {
      setSelectedCodes(filteredCodes?.map(code => code?.id));
    }
  };

  const getDaysSincePrint = (printDate) => {
    const days = Math.floor((new Date() - new Date(printDate)) / (1000 * 60 * 60 * 24));
    return days;
  };

  const getMaintenanceRecommendation = (code) => {
    const daysSincePrint = getDaysSincePrint(code?.printedDate);
    const scanCount = code?.scanCount;
    
    if (code?.condition === 'damaged' || code?.status === 'critical') {
      return { level: 'urgent', message: 'Remplacement immédiat requis' };
    } else if (code?.condition === 'worn' || daysSincePrint > 90) {
      return { level: 'soon', message: 'Remplacement recommandé bientôt' };
    } else if (daysSincePrint > 60 || scanCount > 1000) {
      return { level: 'monitor', message: 'À surveiller' };
    }
    return { level: 'good', message: 'Bon état' };
  };

  const handleBulkReprint = () => {
    const selectedCodesData = qrCodes?.filter(code => selectedCodes?.includes(code?.id));
    onBulkReprint(selectedCodesData, reprintOptions);
    setSelectedCodes([]);
    setShowReprintModal(false);
  };

  const renderMaintenanceTab = () => (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Maintenance des codes QR</h3>
          <p className="text-sm text-muted-foreground">
            {qrCodes?.length} codes • {qrCodes?.filter(c => c?.status === 'critical')?.length} critiques • {qrCodes?.filter(c => c?.status === 'warning')?.length} à surveiller
          </p>
        </div>
        
        <div className="flex space-x-2">
          <Button
            variant="outline"
            iconName="AlertTriangle"
            onClick={() => {
              const criticalCodes = qrCodes?.filter(c => c?.status === 'critical')?.map(c => c?.id);
              setSelectedCodes(criticalCodes);
              setShowReprintModal(true);
            }}
          >
            Réimprimer critiques ({qrCodes?.filter(c => c?.status === 'critical')?.length})
          </Button>
          <Button
            variant="outline"
            iconName="Printer"
            disabled={selectedCodes?.length === 0}
            onClick={() => setShowReprintModal(true)}
          >
            Réimprimer sélectionnés ({selectedCodes?.length})
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-lg p-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Input
            type="search"
            placeholder="Rechercher par nom, ID ou localisation..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e?.target?.value)}
          />
          
          <Select
            placeholder="Filtrer par statut"
            options={statusOptions}
            value={filterStatus}
            onChange={setFilterStatus}
          />
          
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              iconName="RefreshCw"
              onClick={() => onMaintenanceAction('refresh', {})}
            >
              Actualiser statuts
            </Button>
          </div>
        </div>
      </div>

      {/* QR Codes Table */}
      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted border-b border-border">
              <tr>
                <th className="text-left p-4">
                  <Checkbox
                    checked={selectedCodes?.length === filteredCodes?.length && filteredCodes?.length > 0}
                    onChange={handleSelectAll}
                  />
                </th>
                <th className="text-left p-4 font-medium text-foreground">Espace de travail</th>
                <th className="text-left p-4 font-medium text-foreground">Code QR</th>
                <th className="text-left p-4 font-medium text-foreground">Statut</th>
                <th className="text-left p-4 font-medium text-foreground">État physique</th>
                <th className="text-left p-4 font-medium text-foreground">Utilisation</th>
                <th className="text-left p-4 font-medium text-foreground">Recommandation</th>
                <th className="text-left p-4 font-medium text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredCodes?.map((code) => {
                const recommendation = getMaintenanceRecommendation(code);
                const daysSincePrint = getDaysSincePrint(code?.printedDate);
                
                return (
                  <tr key={code?.id} className="hover:bg-muted/50 transition-micro">
                    <td className="p-4">
                      <Checkbox
                        checked={selectedCodes?.includes(code?.id)}
                        onChange={() => handleCodeSelect(code?.id)}
                      />
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="font-medium text-foreground">{code?.workspaceName}</p>
                        <p className="text-sm text-muted-foreground">{code?.workspaceId}</p>
                        <p className="text-sm text-muted-foreground">{code?.location}</p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <img 
                          src={code?.qrCodeUrl} 
                          alt={`QR Code ${code?.workspaceId}`}
                          className="w-16 h-16 border border-border rounded"
                        />
                        <div>
                          <p className="text-sm text-foreground">Imprimé le:</p>
                          <p className="text-sm text-muted-foreground">
                            {formatDate(code?.printedDate)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Il y a {daysSincePrint} jour(s)
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${
                          code?.status === 'active' ? 'bg-success' :
                          code?.status === 'warning' ? 'bg-warning' :
                          code?.status === 'critical' ? 'bg-destructive' : 'bg-muted-foreground'
                        }`} />
                        <span className={`text-sm font-medium ${getStatusColor(code?.status)}`}>
                          {getStatusBadge(code?.status)}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="space-y-1">
                        <span className={`text-sm font-medium ${getConditionColor(code?.condition)}`}>
                          {getConditionBadge(code?.condition)}
                        </span>
                        {code?.issues?.length > 0 && (
                          <div className="space-y-1">
                            {code?.issues?.map((issue, index) => (
                              <p key={index} className="text-xs text-muted-foreground">
                                • {issue}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="p-4">
                      <div>
                        <p className="text-sm text-foreground">{code?.scanCount} scans</p>
                        <p className="text-sm text-muted-foreground">
                          Dernier: {formatDate(code?.lastScanned)}
                        </p>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${
                          recommendation?.level === 'urgent' ? 'bg-destructive' :
                          recommendation?.level === 'soon' ? 'bg-warning' :
                          recommendation?.level === 'monitor' ? 'bg-accent' : 'bg-success'
                        }`} />
                        <span className="text-sm text-foreground">
                          {recommendation?.message}
                        </span>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onMaintenanceAction('view', code)}
                        >
                          <Icon name="Eye" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onReplaceQRCode('single', code)}
                        >
                          <Icon name="Printer" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onMaintenanceAction('history', code)}
                        >
                          <Icon name="History" size={16} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => onMaintenanceAction('test', code)}
                        >
                          <Icon name="Scan" size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="QrCode" size={20} className="text-primary" />
            <div>
              <p className="text-2xl font-bold text-foreground">{qrCodes?.length}</p>
              <p className="text-sm text-muted-foreground">Codes QR total</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="AlertTriangle" size={20} className="text-destructive" />
            <div>
              <p className="text-2xl font-bold text-destructive">{qrCodes?.filter(c => c?.status === 'critical')?.length}</p>
              <p className="text-sm text-muted-foreground">Critiques</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="AlertCircle" size={20} className="text-warning" />
            <div>
              <p className="text-2xl font-bold text-warning">{qrCodes?.filter(c => c?.status === 'warning')?.length}</p>
              <p className="text-sm text-muted-foreground">À surveiller</p>
            </div>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <Icon name="CheckCircle" size={20} className="text-success" />
            <div>
              <p className="text-2xl font-bold text-success">{qrCodes?.filter(c => c?.status === 'active')?.length}</p>
              <p className="text-sm text-muted-foreground">En bon état</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      {renderMaintenanceTab()}

      {/* Bulk Reprint Modal */}
      {showReprintModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
          <div className="bg-popover border border-border rounded-lg shadow-soft-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-popover-foreground">
                  Réimpression de codes QR
                </h3>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowReprintModal(false)}
                >
                  <Icon name="X" size={20} />
                </Button>
              </div>

              <div className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="text-sm text-foreground mb-2">
                    <strong>{selectedCodes?.length} code(s) QR</strong> seront réimprimés:
                  </p>
                  <div className="max-h-32 overflow-y-auto">
                    {qrCodes?.filter(code => selectedCodes?.includes(code?.id))?.map((code) => (
                      <p key={code?.id} className="text-sm text-muted-foreground">
                        • {code?.workspaceName} ({code?.workspaceId})
                      </p>
                    ))}
                  </div>
                </div>

                <Select
                  label="Raison de la réimpression"
                  options={reasonOptions}
                  value={reprintOptions?.reason}
                  onChange={(value) => setReprintOptions(prev => ({ ...prev, reason: value }))}
                  required
                />

                <div className="grid grid-cols-2 gap-4">
                  <Select
                    label="Taille"
                    options={[
                      { value: '128', label: '128x128 px' },
                      { value: '256', label: '256x256 px' },
                      { value: '512', label: '512x512 px' }
                    ]}
                    value={reprintOptions?.size}
                    onChange={(value) => setReprintOptions(prev => ({ ...prev, size: value }))}
                  />

                  <Select
                    label="Format"
                    options={[
                      { value: 'png', label: 'PNG' },
                      { value: 'pdf', label: 'PDF' }
                    ]}
                    value={reprintOptions?.format}
                    onChange={(value) => setReprintOptions(prev => ({ ...prev, format: value }))}
                  />
                </div>

                <Input
                  label="Date de réimpression"
                  type="date"
                  value={reprintOptions?.printDate}
                  onChange={(e) => setReprintOptions(prev => ({ ...prev, printDate: e?.target?.value }))}
                />

                <Input
                  label="Notes (optionnel)"
                  type="textarea"
                  rows={3}
                  value={reprintOptions?.notes}
                  onChange={(e) => setReprintOptions(prev => ({ ...prev, notes: e?.target?.value }))}
                  placeholder="Notes sur la réimpression, problèmes constatés..."
                />

                <Checkbox
                  label="Inclure le nom de l'espace sous le code QR"
                  checked={reprintOptions?.includeText}
                  onChange={(e) => setReprintOptions(prev => ({ ...prev, includeText: e?.target?.checked }))}
                />
              </div>

              <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-border">
                <Button
                  variant="outline"
                  onClick={() => setShowReprintModal(false)}
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleBulkReprint}
                  loading={isLoading}
                  iconName="Printer"
                  iconPosition="left"
                >
                  Réimprimer {selectedCodes?.length} code(s)
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QRCodeMaintenancePanel;