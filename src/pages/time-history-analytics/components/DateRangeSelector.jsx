import React, { useState } from 'react';

import Button from '../../../components/ui/Button';

const DateRangeSelector = ({ 
  selectedRange = { start: null, end: null },
  onRangeChange = () => {},
  className = ""
}) => {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [activePreset, setActivePreset] = useState('week');

  const presets = [
    { key: 'week', label: 'Cette semaine', days: 7 },
    { key: 'month', label: 'Ce mois', days: 30 },
    { key: 'quarter', label: 'Trimestre', days: 90 }
  ];

  const getPresetRange = (days) => {
    const end = new Date();
    const start = new Date();
    start?.setDate(end?.getDate() - days);
    return { start, end };
  };

  const handlePresetClick = (preset) => {
    setActivePreset(preset?.key);
    const range = getPresetRange(preset?.days);
    onRangeChange(range);
    setIsCalendarOpen(false);
  };

  const formatDateRange = () => {
    if (!selectedRange?.start || !selectedRange?.end) return 'Sélectionner une période';
    
    const start = selectedRange?.start?.toLocaleDateString('fr-FR', { 
      day: '2-digit', 
      month: '2-digit' 
    });
    const end = selectedRange?.end?.toLocaleDateString('fr-FR', { 
      day: '2-digit', 
      month: '2-digit',
      year: 'numeric'
    });
    
    return `${start} - ${end}`;
  };

  return (
    <div className={`bg-card border border-border rounded-lg p-4 ${className}`}>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between space-y-3 sm:space-y-0">
        {/* Preset Buttons */}
        <div className="flex flex-wrap gap-2">
          {presets?.map((preset) => (
            <Button
              key={preset?.key}
              variant={activePreset === preset?.key ? 'default' : 'outline'}
              size="sm"
              onClick={() => handlePresetClick(preset)}
              className="text-sm"
            >
              {preset?.label}
            </Button>
          ))}
        </div>

        {/* Custom Date Range */}
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={() => setIsCalendarOpen(!isCalendarOpen)}
            iconName="Calendar"
            iconPosition="left"
            className="text-sm"
          >
            {formatDateRange()}
          </Button>
          
          <Button
            variant="ghost"
            size="icon"
            iconName="RotateCcw"
            onClick={() => {
              setActivePreset('week');
              onRangeChange(getPresetRange(7));
            }}
            className="h-8 w-8"
          />
        </div>
      </div>
      {/* Custom Calendar Picker */}
      {isCalendarOpen && (
        <div className="mt-4 p-4 bg-muted rounded-lg border border-border">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Date de début
              </label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                value={selectedRange?.start?.toISOString()?.split('T')?.[0] || ''}
                onChange={(e) => {
                  const newStart = new Date(e.target.value);
                  onRangeChange({ ...selectedRange, start: newStart });
                  setActivePreset('custom');
                }}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Date de fin
              </label>
              <input
                type="date"
                className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground"
                value={selectedRange?.end?.toISOString()?.split('T')?.[0] || ''}
                onChange={(e) => {
                  const newEnd = new Date(e.target.value);
                  onRangeChange({ ...selectedRange, end: newEnd });
                  setActivePreset('custom');
                }}
              />
            </div>
          </div>
          
          <div className="flex justify-end mt-4">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsCalendarOpen(false)}
            >
              Fermer
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default DateRangeSelector;