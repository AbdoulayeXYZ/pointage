import React, { useState, useRef, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const QRCodeGenerator = ({ 
  isOpen, 
  onClose, 
  workspaces = [], 
  onGenerate,
  isLoading = false 
}) => {
  const [settings, setSettings] = useState({
    workspaceIds: [],
    format: 'png',
    size: '256',
    includeText: true,
    textPosition: 'bottom',
    backgroundColor: '#FFFFFF',
    foregroundColor: '#000000',
    logoIncluded: false,
    batchNaming: 'workspace_name',
    compressionLevel: 'medium'
  });

  const canvasRef = useRef(null);

  const formatOptions = [
    { value: 'png', label: 'PNG (Recommandé)' },
    { value: 'jpg', label: 'JPEG' },
    { value: 'svg', label: 'SVG (Vectoriel)' },
    { value: 'pdf', label: 'PDF (Impression)' }
  ];

  const sizeOptions = [
    { value: '128', label: '128x128 px (Petit)' },
    { value: '256', label: '256x256 px (Standard)' },
    { value: '512', label: '512x512 px (Grand)' },
    { value: '1024', label: '1024x1024 px (Très grand)' }
  ];

  const textPositionOptions = [
    { value: 'top', label: 'En haut' },
    { value: 'bottom', label: 'En bas' },
    { value: 'none', label: 'Aucun texte' }
  ];

  const namingOptions = [
    { value: 'workspace_name', label: 'Nom de l\'espace' },
    { value: 'workspace_id', label: 'ID de l\'espace' },
    { value: 'custom', label: 'Préfixe personnalisé' }
  ];

  const compressionOptions = [
    { value: 'low', label: 'Faible (Meilleure qualité)' },
    { value: 'medium', label: 'Moyenne (Équilibré)' },
    { value: 'high', label: 'Élevée (Fichier plus petit)' }
  ];

  const workspaceOptions = workspaces?.map(workspace => ({
    value: workspace?.id,
    label: workspace?.name,
    description: `${workspace?.location} - Capacité: ${workspace?.capacity}`
  }));

  const handleSettingChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const handleWorkspaceSelection = (selectedIds) => {
    setSettings(prev => ({
      ...prev,
      workspaceIds: selectedIds
    }));
  };

  const generatePreview = () => {
    // Mock QR code preview generation
    const canvas = canvasRef?.current;
    if (!canvas) return;

    const ctx = canvas?.getContext('2d');
    const size = parseInt(settings?.size);
    
    canvas.width = size;
    canvas.height = settings?.includeText && settings?.textPosition !== 'none' ? size + 40 : size;
    
    // Background
    ctx.fillStyle = settings?.backgroundColor;
    ctx?.fillRect(0, 0, canvas?.width, canvas?.height);
    
    // Mock QR pattern
    ctx.fillStyle = settings?.foregroundColor;
    const cellSize = size / 25;
    
    // Create a simple pattern to simulate QR code
    for (let i = 0; i < 25; i++) {
      for (let j = 0; j < 25; j++) {
        if ((i + j) % 3 === 0 || (i === 0 || i === 24 || j === 0 || j === 24)) {
          ctx?.fillRect(i * cellSize, j * cellSize, cellSize, cellSize);
        }
      }
    }
    
    // Add text if enabled
    if (settings?.includeText && settings?.textPosition !== 'none') {
      ctx.fillStyle = settings?.foregroundColor;
      ctx.font = `${Math.max(12, size / 20)}px Arial`;
      ctx.textAlign = 'center';
      
      const text = 'Art\'Beau-Pointage';
      const textY = settings?.textPosition === 'top' ? 20 : size + 25;
      ctx?.fillText(text, size / 2, textY);
    }
  };

  React.useEffect(() => {
    if (isOpen) {
      setTimeout(generatePreview, 100);
    }
  }, [isOpen, settings]);

  const handleGenerate = () => {
    const selectedWorkspaces = workspaces?.filter(w => settings?.workspaceIds?.includes(w?.id));
    onGenerate({
      workspaces: selectedWorkspaces,
      settings: settings
    });
  };

  const handleSelectAll = () => {
    const allIds = workspaces?.map(w => w?.id);
    handleWorkspaceSelection(allIds);
  };

  const handleSelectNone = () => {
    handleWorkspaceSelection([]);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
      <div className="bg-card border border-border rounded-lg shadow-soft-xl w-full max-w-4xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Générateur de codes QR</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Configurez et générez des codes QR pour vos espaces de travail
            </p>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            disabled={isLoading}
          >
            <Icon name="X" size={20} />
          </Button>
        </div>

        <div className="flex h-[calc(90vh-140px)]">
          {/* Settings Panel */}
          <div className="flex-1 p-6 overflow-y-auto border-r border-border">
            <div className="space-y-6">
              {/* Workspace Selection */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium text-foreground">Sélection des espaces</h3>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleSelectAll}
                      className="text-xs"
                    >
                      Tout sélectionner
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleSelectNone}
                      className="text-xs"
                    >
                      Tout désélectionner
                    </Button>
                  </div>
                </div>
                
                <Select
                  label="Espaces de travail"
                  placeholder="Sélectionner les espaces"
                  options={workspaceOptions}
                  value={settings?.workspaceIds}
                  onChange={handleWorkspaceSelection}
                  multiple
                  searchable
                  description={`${settings?.workspaceIds?.length} espace(s) sélectionné(s)`}
                />
              </div>

              {/* Format Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-foreground">Format et qualité</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Select
                    label="Format de fichier"
                    options={formatOptions}
                    value={settings?.format}
                    onChange={(value) => handleSettingChange('format', value)}
                  />
                  
                  <Select
                    label="Taille"
                    options={sizeOptions}
                    value={settings?.size}
                    onChange={(value) => handleSettingChange('size', value)}
                  />
                </div>

                <Select
                  label="Compression"
                  options={compressionOptions}
                  value={settings?.compressionLevel}
                  onChange={(value) => handleSettingChange('compressionLevel', value)}
                  description="Affecte la taille du fichier et la qualité"
                />
              </div>

              {/* Appearance Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-foreground">Apparence</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Input
                    label="Couleur de fond"
                    type="color"
                    value={settings?.backgroundColor}
                    onChange={(e) => handleSettingChange('backgroundColor', e?.target?.value)}
                  />
                  
                  <Input
                    label="Couleur du code"
                    type="color"
                    value={settings?.foregroundColor}
                    onChange={(e) => handleSettingChange('foregroundColor', e?.target?.value)}
                  />
                </div>

                <Select
                  label="Position du texte"
                  options={textPositionOptions}
                  value={settings?.textPosition}
                  onChange={(value) => handleSettingChange('textPosition', value)}
                />
              </div>

              {/* Naming Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-medium text-foreground">Nommage des fichiers</h3>
                
                <Select
                  label="Convention de nommage"
                  options={namingOptions}
                  value={settings?.batchNaming}
                  onChange={(value) => handleSettingChange('batchNaming', value)}
                />

                {settings?.batchNaming === 'custom' && (
                  <Input
                    label="Préfixe personnalisé"
                    type="text"
                    placeholder="Ex: qr_code_"
                    value={settings?.customPrefix || ''}
                    onChange={(e) => handleSettingChange('customPrefix', e?.target?.value)}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Preview Panel */}
          <div className="w-80 p-6 bg-muted/30">
            <div className="space-y-4">
              <h3 className="text-lg font-medium text-foreground">Aperçu</h3>
              
              <div className="bg-card border border-border rounded-lg p-4 text-center">
                <canvas
                  ref={canvasRef}
                  className="max-w-full h-auto border border-border rounded"
                  style={{ maxHeight: '200px' }}
                />
                
                <p className="text-sm text-muted-foreground mt-2">
                  Aperçu du code QR généré
                </p>
              </div>

              {/* Generation Info */}
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Espaces sélectionnés:</span>
                  <span className="font-medium text-foreground">{settings?.workspaceIds?.length}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Format:</span>
                  <span className="font-medium text-foreground uppercase">{settings?.format}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taille:</span>
                  <span className="font-medium text-foreground">{settings?.size}x{settings?.size}px</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Taille estimée:</span>
                  <span className="font-medium text-foreground">
                    {Math.round(parseInt(settings?.size) * parseInt(settings?.size) * 0.001)}KB
                  </span>
                </div>
              </div>

              {/* Quick Actions */}
              <div className="space-y-2">
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    handleSettingChange('backgroundColor', '#FFFFFF');
                    handleSettingChange('foregroundColor', '#000000');
                  }}
                >
                  Réinitialiser couleurs
                </Button>
                
                <Button
                  variant="outline"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    handleSettingChange('format', 'png');
                    handleSettingChange('size', '256');
                    handleSettingChange('compressionLevel', 'medium');
                  }}
                >
                  Paramètres par défaut
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between p-6 border-t border-border bg-muted/30">
          <div className="text-sm text-muted-foreground">
            {settings?.workspaceIds?.length > 0 
              ? `${settings?.workspaceIds?.length} code(s) QR seront générés`
              : 'Sélectionnez au moins un espace de travail'
            }
          </div>
          
          <div className="flex items-center space-x-3">
            <Button
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Annuler
            </Button>
            
            <Button
              onClick={handleGenerate}
              disabled={settings?.workspaceIds?.length === 0 || isLoading}
              loading={isLoading}
              iconName="Download"
            >
              Générer et télécharger
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QRCodeGenerator;