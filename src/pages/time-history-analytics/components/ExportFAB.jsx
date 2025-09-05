import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const ExportFAB = ({ 
  onExport = () => {},
  className = ""
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const exportOptions = [
    {
      key: 'pdf',
      label: 'Rapport PDF',
      icon: 'FileText',
      color: 'bg-error text-error-foreground',
      description: 'Rapport détaillé avec graphiques'
    },
    {
      key: 'excel',
      label: 'Excel',
      icon: 'FileSpreadsheet',
      color: 'bg-success text-success-foreground',
      description: 'Données brutes pour analyse'
    },
    {
      key: 'csv',
      label: 'CSV',
      icon: 'Database',
      color: 'bg-accent text-accent-foreground',
      description: 'Format compatible RGPD'
    }
  ];

  const handleExport = (format) => {
    onExport(format);
    setIsExpanded(false);
  };

  return (
    <div className={`fixed bottom-20 right-6 z-200 ${className}`}>
      {/* Expanded Options */}
      {isExpanded && (
        <div className="absolute bottom-16 right-0 space-y-3 animate-slide-in">
          {exportOptions?.map((option, index) => (
            <div
              key={option?.key}
              className="flex items-center space-x-3"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Option Label */}
              <div className="bg-popover border border-border rounded-lg p-3 shadow-soft-md max-w-48">
                <p className="text-sm font-medium text-popover-foreground">
                  {option?.label}
                </p>
                <p className="text-xs text-muted-foreground">
                  {option?.description}
                </p>
              </div>
              
              {/* Option Button */}
              <button
                onClick={() => handleExport(option?.key)}
                className={`w-12 h-12 rounded-full shadow-soft-lg transition-all duration-200 hover:scale-110 hover:shadow-soft-xl ${option?.color}`}
              >
                <Icon name={option?.icon} size={20} />
              </button>
            </div>
          ))}
        </div>
      )}
      {/* Main Export Button */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className={`w-14 h-14 rounded-full shadow-soft-lg transition-all duration-200 hover:scale-110 hover:shadow-soft-xl ${
          isExpanded 
            ? 'bg-muted text-muted-foreground rotate-45' 
            : 'bg-secondary text-secondary-foreground'
        }`}
      >
        <Icon name={isExpanded ? "X" : "Download"} size={24} />
      </button>
      {/* Backdrop for mobile */}
      {isExpanded && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm -z-10 lg:hidden"
          onClick={() => setIsExpanded(false)}
        />
      )}
    </div>
  );
};

export default ExportFAB;