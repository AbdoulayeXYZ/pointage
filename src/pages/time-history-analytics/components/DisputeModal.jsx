import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const DisputeModal = ({ 
  isOpen = false,
  onClose = () => {},
  onSubmit = () => {},
  selectedDate = null,
  className = ""
}) => {
  const [formData, setFormData] = useState({
    type: '',
    description: '',
    expectedTime: '',
    actualTime: '',
    workspace: '',
    attachments: []
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const disputeTypes = [
    { value: 'forgot_checkin', label: 'Oubli de pointage d\'entrée' },
    { value: 'forgot_checkout', label: 'Oubli de pointage de sortie' },
    { value: 'wrong_workspace', label: 'Mauvais espace de travail' },
    { value: 'technical_issue', label: 'Problème technique' },
    { value: 'other', label: 'Autre' }
  ];

  const workspaces = [
    { value: 'atelier-principal', label: 'Atelier Principal' },
    { value: 'bureau-design', label: 'Bureau Design' },
    { value: 'salle-reunion', label: 'Salle de Réunion' },
    { value: 'espace-client', label: 'Espace Client' }
  ];

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleFileUpload = (event) => {
    const files = Array.from(event?.target?.files);
    setFormData(prev => ({
      ...prev,
      attachments: [...prev?.attachments, ...files]
    }));
  };

  const removeAttachment = (index) => {
    setFormData(prev => ({
      ...prev,
      attachments: prev?.attachments?.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    setIsSubmitting(true);
    
    try {
      await onSubmit({
        ...formData,
        date: selectedDate,
        timestamp: new Date()?.toISOString()
      });
      
      // Reset form
      setFormData({
        type: '',
        description: '',
        expectedTime: '',
        actualTime: '',
        workspace: '',
        attachments: []
      });
      
      onClose();
    } catch (error) {
      console.error('Error submitting dispute:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatDate = (date) => {
    return date?.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-300 flex items-center justify-center p-4">
      <div className={`bg-card border border-border rounded-lg shadow-soft-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-border">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-warning/10 rounded-lg flex items-center justify-center">
              <Icon name="AlertTriangle" size={20} className="text-warning" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">Signaler un litige</h2>
              <p className="text-sm text-muted-foreground">
                {selectedDate ? formatDate(selectedDate) : 'Date non spécifiée'}
              </p>
            </div>
          </div>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="h-8 w-8"
          >
            <Icon name="X" size={16} />
          </Button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Dispute Type */}
          <Select
            label="Type de litige"
            description="Sélectionnez le type de problème rencontré"
            options={disputeTypes}
            value={formData?.type}
            onChange={(value) => handleInputChange('type', value)}
            required
          />

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Description détaillée *
            </label>
            <textarea
              className="w-full px-3 py-2 border border-border rounded-md bg-background text-foreground resize-none"
              rows={4}
              placeholder="Décrivez précisément le problème rencontré..."
              value={formData?.description}
              onChange={(e) => handleInputChange('description', e?.target?.value)}
              required
            />
          </div>

          {/* Time Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input
              label="Heure attendue"
              type="time"
              description="Heure à laquelle vous auriez dû pointer"
              value={formData?.expectedTime}
              onChange={(e) => handleInputChange('expectedTime', e?.target?.value)}
            />
            
            <Input
              label="Heure réelle"
              type="time"
              description="Heure à laquelle vous étiez réellement présent"
              value={formData?.actualTime}
              onChange={(e) => handleInputChange('actualTime', e?.target?.value)}
            />
          </div>

          {/* Workspace */}
          <Select
            label="Espace de travail concerné"
            description="Espace où vous étiez censé travailler"
            options={workspaces}
            value={formData?.workspace}
            onChange={(value) => handleInputChange('workspace', value)}
          />

          {/* File Attachments */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Pièces justificatives
            </label>
            <div className="border-2 border-dashed border-border rounded-lg p-4">
              <input
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                onChange={handleFileUpload}
                className="hidden"
                id="file-upload"
              />
              <label
                htmlFor="file-upload"
                className="flex flex-col items-center justify-center cursor-pointer"
              >
                <Icon name="Upload" size={24} className="text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground text-center">
                  Cliquez pour ajouter des fichiers ou glissez-déposez
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  PDF, Images, Documents (max 10MB par fichier)
                </p>
              </label>
            </div>

            {/* Attachment List */}
            {formData?.attachments?.length > 0 && (
              <div className="mt-3 space-y-2">
                {formData?.attachments?.map((file, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-muted rounded-md">
                    <div className="flex items-center space-x-2">
                      <Icon name="File" size={16} className="text-muted-foreground" />
                      <span className="text-sm text-foreground">{file?.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(file?.size / 1024 / 1024)?.toFixed(2)} MB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeAttachment(index)}
                      className="h-6 w-6"
                    >
                      <Icon name="X" size={12} />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end sm:space-x-3 space-y-3 space-y-reverse sm:space-y-0 pt-4 border-t border-border">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Annuler
            </Button>
            
            <Button
              type="submit"
              loading={isSubmitting}
              iconName="Send"
              iconPosition="left"
              disabled={!formData?.type || !formData?.description}
            >
              Envoyer le litige
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DisputeModal;