import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const WorkspaceCard = ({ 
  workspace, 
  onEdit, 
  onDownloadQR, 
  onViewHistory, 
  onToggleStatus,
  onDelete,
  isSelected,
  onSelect
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const {
    id,
    name,
    capacity,
    currentOccupancy = 0,
    status = 'active',
    lastQRGeneration,
    department,
    location,
    qrCodeVersion = 1,
    activeEmployees = []
  } = workspace;

  const occupancyPercentage = capacity > 0 ? Math.round((currentOccupancy / capacity) * 100) : 0;

  const getStatusConfig = () => {
    switch (status) {
      case 'active':
        return {
          color: 'text-success',
          bgColor: 'bg-success/10',
          icon: 'CheckCircle',
          label: 'Actif'
        };
      case 'maintenance':
        return {
          color: 'text-warning',
          bgColor: 'bg-warning/10',
          icon: 'AlertTriangle',
          label: 'Maintenance'
        };
      case 'inactive':
        return {
          color: 'text-muted-foreground',
          bgColor: 'bg-muted',
          icon: 'XCircle',
          label: 'Inactif'
        };
      default:
        return {
          color: 'text-muted-foreground',
          bgColor: 'bg-muted',
          icon: 'Circle',
          label: 'Inconnu'
        };
    }
  };

  const getOccupancyColor = () => {
    if (occupancyPercentage >= 90) return 'text-error';
    if (occupancyPercentage >= 75) return 'text-warning';
    if (occupancyPercentage >= 50) return 'text-accent';
    return 'text-success';
  };

  const statusConfig = getStatusConfig();
  const occupancyColor = getOccupancyColor();

  const formatDate = (dateString) => {
    if (!dateString) return 'Jamais généré';
    const date = new Date(dateString);
    return date?.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className={`bg-card border rounded-lg p-4 shadow-soft transition-all duration-200 hover:shadow-soft-md ${
      isSelected ? 'border-primary ring-2 ring-primary/20' : 'border-border'
    }`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-start space-x-3 flex-1">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={(e) => onSelect(id, e?.target?.checked)}
              className="w-4 h-4 text-primary border-border rounded focus:ring-primary"
            />
            <div className={`w-12 h-12 rounded-lg ${statusConfig?.bgColor} flex items-center justify-center`}>
              <Icon name="Building" size={24} className={statusConfig?.color} />
            </div>
          </div>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center space-x-2 mb-1">
              <h3 className="font-semibold text-foreground truncate">{name}</h3>
              <div className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs ${statusConfig?.bgColor}`}>
                <Icon name={statusConfig?.icon} size={12} className={statusConfig?.color} />
                <span className={statusConfig?.color}>{statusConfig?.label}</span>
              </div>
            </div>
            
            <div className="flex items-center space-x-4 text-sm text-muted-foreground">
              <div className="flex items-center space-x-1">
                <Icon name="MapPin" size={14} />
                <span>{location || 'Non spécifié'}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Icon name="Users" size={14} />
                <span>{department || 'Tous départements'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions Menu */}
        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="h-8 w-8"
          >
            <Icon name="MoreVertical" size={16} />
          </Button>

          {isMenuOpen && (
            <div className="absolute top-full right-0 mt-1 w-48 bg-popover border border-border rounded-md shadow-soft-lg z-50">
              <div className="py-1">
                <button
                  onClick={() => {
                    onEdit(workspace);
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-popover-foreground hover:bg-muted transition-micro"
                >
                  <Icon name="Edit" size={16} />
                  <span>Modifier</span>
                </button>
                
                <button
                  onClick={() => {
                    onDownloadQR(workspace);
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-popover-foreground hover:bg-muted transition-micro"
                >
                  <Icon name="QrCode" size={16} />
                  <span>Télécharger QR</span>
                </button>
                
                <button
                  onClick={() => {
                    onViewHistory(workspace);
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-popover-foreground hover:bg-muted transition-micro"
                >
                  <Icon name="History" size={16} />
                  <span>Historique</span>
                </button>
                
                <div className="border-t border-border my-1" />
                
                <button
                  onClick={() => {
                    onToggleStatus(workspace);
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-popover-foreground hover:bg-muted transition-micro"
                >
                  <Icon name={status === 'active' ? 'Pause' : 'Play'} size={16} />
                  <span>{status === 'active' ? 'Désactiver' : 'Activer'}</span>
                </button>
                
                <button
                  onClick={() => {
                    onDelete(workspace);
                    setIsMenuOpen(false);
                  }}
                  className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-destructive hover:bg-muted transition-micro"
                >
                  <Icon name="Trash2" size={16} />
                  <span>Supprimer</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Occupancy Stats */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Occupation</span>
          <span className={`text-sm font-medium ${occupancyColor}`}>
            {currentOccupancy}/{capacity} ({occupancyPercentage}%)
          </span>
        </div>
        
        <div className="w-full bg-muted rounded-full h-2">
          <div 
            className={`h-2 rounded-full transition-all duration-300 ${
              occupancyPercentage >= 90 ? 'bg-error' :
              occupancyPercentage >= 75 ? 'bg-warning' :
              occupancyPercentage >= 50 ? 'bg-accent' : 'bg-success'
            }`}
            style={{ width: `${Math.min(occupancyPercentage, 100)}%` }}
          />
        </div>
      </div>
      {/* Active Employees Preview */}
      {activeEmployees?.length > 0 && (
        <div className="mb-4">
          <p className="text-sm text-muted-foreground mb-2">Employés présents</p>
          <div className="flex items-center space-x-2">
            <div className="flex -space-x-2">
              {activeEmployees?.slice(0, 3)?.map((employee, index) => (
                <div
                  key={index}
                  className="w-8 h-8 bg-primary rounded-full border-2 border-card flex items-center justify-center"
                  title={employee?.name}
                >
                  <span className="text-xs font-medium text-primary-foreground">
                    {employee?.name?.charAt(0) || 'U'}
                  </span>
                </div>
              ))}
            </div>
            
            {activeEmployees?.length > 3 && (
              <div className="w-8 h-8 bg-muted rounded-full border-2 border-card flex items-center justify-center">
                <span className="text-xs font-medium text-muted-foreground">
                  +{activeEmployees?.length - 3}
                </span>
              </div>
            )}
            
            <span className="text-sm text-muted-foreground ml-2">
              {activeEmployees?.length} présent{activeEmployees?.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      )}
      {/* QR Code Info */}
      <div className="flex items-center justify-between text-sm text-muted-foreground border-t border-border pt-3">
        <div className="flex items-center space-x-2">
          <Icon name="QrCode" size={14} />
          <span>QR v{qrCodeVersion}</span>
        </div>
        <span>{formatDate(lastQRGeneration)}</span>
      </div>
      {/* Quick Actions */}
      <div className="flex items-center space-x-2 mt-3">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onDownloadQR(workspace)}
          iconName="Download"
          className="flex-1"
        >
          QR Code
        </Button>
        
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onViewHistory(workspace)}
          iconName="BarChart3"
          className="flex-1"
        >
          Historique
        </Button>
      </div>
    </div>
  );
};

export default WorkspaceCard;