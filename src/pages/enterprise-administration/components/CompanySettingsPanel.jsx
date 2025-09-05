import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';
import { Checkbox } from '../../../components/ui/Checkbox';

const CompanySettingsPanel = ({ 
  settings = {},
  onSettingsChange = () => {},
  onSave = () => {},
  isLoading = false 
}) => {
  const [localSettings, setLocalSettings] = useState({
    companyName: "Art'Beau-Rescence",
    legalHours: "35",
    overtimeThreshold: "35",
    roundingRule: "15min",
    workingDays: ["monday", "tuesday", "wednesday", "thursday", "friday"],
    startTime: "08:00",
    endTime: "17:00",
    lunchBreakDuration: "60",
    maxOvertimePerWeek: "10",
    nightWorkStart: "22:00",
    nightWorkEnd: "06:00",
    sundayWorkAllowed: false,
    holidayWorkAllowed: false,
    complianceMode: "strict",
    ...settings
  });

  const [errors, setErrors] = useState({});

  const roundingOptions = [
    { value: "1min", label: "1 minute" },
    { value: "5min", label: "5 minutes" },
    { value: "15min", label: "15 minutes" },
    { value: "30min", label: "30 minutes" }
  ];

  const complianceModeOptions = [
    { value: "strict", label: "Strict - Conformité totale" },
    { value: "flexible", label: "Flexible - Adaptations autorisées" },
    { value: "custom", label: "Personnalisé - Règles spécifiques" }
  ];

  const workingDayOptions = [
    { value: "monday", label: "Lundi" },
    { value: "tuesday", label: "Mardi" },
    { value: "wednesday", label: "Mercredi" },
    { value: "thursday", label: "Jeudi" },
    { value: "friday", label: "Vendredi" },
    { value: "saturday", label: "Samedi" },
    { value: "sunday", label: "Dimanche" }
  ];

  const handleInputChange = (field, value) => {
    setLocalSettings(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Clear error when user starts typing
    if (errors?.[field]) {
      setErrors(prev => ({
        ...prev,
        [field]: null
      }));
    }
  };

  const validateSettings = () => {
    const newErrors = {};

    if (!localSettings?.companyName?.trim()) {
      newErrors.companyName = "Le nom de l'entreprise est requis";
    }

    const legalHours = parseInt(localSettings?.legalHours);
    if (legalHours < 1 || legalHours > 48) {
      newErrors.legalHours = "Les heures légales doivent être entre 1 et 48";
    }

    const overtimeThreshold = parseInt(localSettings?.overtimeThreshold);
    if (overtimeThreshold < legalHours) {
      newErrors.overtimeThreshold = "Le seuil d'heures supplémentaires doit être >= heures légales";
    }

    setErrors(newErrors);
    return Object.keys(newErrors)?.length === 0;
  };

  const handleSave = () => {
    if (validateSettings()) {
      onSave(localSettings);
    }
  };

  return (
    <div className="space-y-6">
      {/* Company Information */}
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Icon name="Building" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Informations de l'entreprise</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Nom de l'entreprise"
            type="text"
            value={localSettings?.companyName}
            onChange={(e) => handleInputChange('companyName', e?.target?.value)}
            error={errors?.companyName}
            required
            placeholder="Nom de votre entreprise"
          />

          <Select
            label="Mode de conformité"
            options={complianceModeOptions}
            value={localSettings?.complianceMode}
            onChange={(value) => handleInputChange('complianceMode', value)}
            description="Niveau de conformité au code du travail français"
          />
        </div>
      </div>
      {/* Working Hours Configuration */}
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Icon name="Clock" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Configuration des horaires</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <Input
            label="Heures légales par semaine"
            type="number"
            value={localSettings?.legalHours}
            onChange={(e) => handleInputChange('legalHours', e?.target?.value)}
            error={errors?.legalHours}
            min="1"
            max="48"
            required
            description="Selon le code du travail français (35h standard)"
          />

          <Input
            label="Seuil heures supplémentaires"
            type="number"
            value={localSettings?.overtimeThreshold}
            onChange={(e) => handleInputChange('overtimeThreshold', e?.target?.value)}
            error={errors?.overtimeThreshold}
            min="1"
            max="48"
            required
            description="Déclenchement des heures supplémentaires"
          />

          <Input
            label="Maximum heures sup./semaine"
            type="number"
            value={localSettings?.maxOvertimePerWeek}
            onChange={(e) => handleInputChange('maxOvertimePerWeek', e?.target?.value)}
            min="0"
            max="20"
            description="Limite légale des heures supplémentaires"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Input
            label="Heure de début"
            type="time"
            value={localSettings?.startTime}
            onChange={(e) => handleInputChange('startTime', e?.target?.value)}
          />

          <Input
            label="Heure de fin"
            type="time"
            value={localSettings?.endTime}
            onChange={(e) => handleInputChange('endTime', e?.target?.value)}
          />

          <Input
            label="Pause déjeuner (min)"
            type="number"
            value={localSettings?.lunchBreakDuration}
            onChange={(e) => handleInputChange('lunchBreakDuration', e?.target?.value)}
            min="0"
            max="120"
          />

          <Select
            label="Règle d'arrondi"
            options={roundingOptions}
            value={localSettings?.roundingRule}
            onChange={(value) => handleInputChange('roundingRule', value)}
            description="Arrondi des temps de pointage"
          />
        </div>
      </div>
      {/* Working Days */}
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Icon name="Calendar" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Jours de travail</h3>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
          {workingDayOptions?.map((day) => (
            <Checkbox
              key={day?.value}
              label={day?.label}
              checked={localSettings?.workingDays?.includes(day?.value)}
              onChange={(e) => {
                const newWorkingDays = e?.target?.checked
                  ? [...localSettings?.workingDays, day?.value]
                  : localSettings?.workingDays?.filter(d => d !== day?.value);
                handleInputChange('workingDays', newWorkingDays);
              }}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Checkbox
            label="Travail dominical autorisé"
            description="Permet le travail le dimanche avec majoration"
            checked={localSettings?.sundayWorkAllowed}
            onChange={(e) => handleInputChange('sundayWorkAllowed', e?.target?.checked)}
          />

          <Checkbox
            label="Travail jours fériés autorisé"
            description="Permet le travail les jours fériés avec majoration"
            checked={localSettings?.holidayWorkAllowed}
            onChange={(e) => handleInputChange('holidayWorkAllowed', e?.target?.checked)}
          />
        </div>
      </div>
      {/* Night Work Configuration */}
      <div className="bg-card border border-border rounded-lg p-6">
        <div className="flex items-center space-x-2 mb-4">
          <Icon name="Moon" size={20} className="text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Travail de nuit</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input
            label="Début travail de nuit"
            type="time"
            value={localSettings?.nightWorkStart}
            onChange={(e) => handleInputChange('nightWorkStart', e?.target?.value)}
            description="Heure de début du travail de nuit (22h00 légal)"
          />

          <Input
            label="Fin travail de nuit"
            type="time"
            value={localSettings?.nightWorkEnd}
            onChange={(e) => handleInputChange('nightWorkEnd', e?.target?.value)}
            description="Heure de fin du travail de nuit (06h00 légal)"
          />
        </div>
      </div>
      {/* Compliance Information */}
      <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <Icon name="AlertTriangle" size={20} className="text-warning mt-0.5" />
          <div>
            <h4 className="font-medium text-warning mb-2">Conformité légale</h4>
            <p className="text-sm text-muted-foreground">
              Ces paramètres doivent respecter le code du travail français. Les modifications peuvent impacter 
              les calculs de paie et la conformité légale. Consultez votre service juridique avant modification.
            </p>
          </div>
        </div>
      </div>
      {/* Save Button */}
      <div className="flex justify-end space-x-3 pt-4 border-t border-border">
        <Button
          variant="outline"
          onClick={() => setLocalSettings(settings)}
          disabled={isLoading}
        >
          Annuler
        </Button>
        <Button
          onClick={handleSave}
          loading={isLoading}
          iconName="Save"
          iconPosition="left"
        >
          Enregistrer les paramètres
        </Button>
      </div>
    </div>
  );
};

export default CompanySettingsPanel;