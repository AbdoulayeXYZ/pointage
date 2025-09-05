import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';

const InitiativeQuestionCard = ({ 
  question = null,
  onSubmitResponse = () => {},
  existingResponse = null,
  className = ""
}) => {
  const [response, setResponse] = useState(existingResponse || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const defaultQuestion = {
    id: 1,
    text: "Quelle est LA chose essentielle que vous pouvez faire cette semaine qui rendrait tout le reste plus facile ou inutile ?",
    week: "Semaine du 26 au 30 août 2025",
    deadline: "2025-08-30T18:00:00",
    isRequired: true,
    maxLength: 500
  };

  const currentQuestion = question || defaultQuestion;

  const handleSubmit = async () => {
    if (!response?.trim()) return;
    
    setIsSubmitting(true);
    try {
      await onSubmitResponse({
        questionId: currentQuestion?.id,
        response: response?.trim(),
        submittedAt: new Date()?.toISOString()
      });
    } catch (error) {
      console.error('Error submitting response:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTimeRemaining = () => {
    const now = new Date();
    const deadline = new Date(currentQuestion.deadline);
    const diffTime = deadline - now;
    const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
    
    if (diffTime < 0) return { text: 'Échéance dépassée', color: 'text-error', urgent: true };
    if (diffHours <= 2) return { text: `${diffHours}h restantes`, color: 'text-error', urgent: true };
    if (diffHours <= 8) return { text: `${diffHours}h restantes`, color: 'text-warning', urgent: false };
    return { text: `${diffHours}h restantes`, color: 'text-muted-foreground', urgent: false };
  };

  const timeRemaining = getTimeRemaining();
  const hasResponse = existingResponse && existingResponse?.trim()?.length > 0;

  return (
    <div className={`bg-card border border-border rounded-lg p-6 shadow-soft ${className}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center">
            <Icon name="Lightbulb" size={24} className="text-accent" />
          </div>
          <div>
            <h3 className="font-semibold text-foreground">Question Initiative</h3>
            <p className="text-sm text-muted-foreground">{currentQuestion?.week}</p>
          </div>
        </div>
        
        <div className={`flex items-center space-x-2 px-3 py-1 rounded-full ${
          hasResponse ? 'bg-success/10' : timeRemaining?.urgent ? 'bg-error/10' : 'bg-warning/10'
        }`}>
          <Icon 
            name={hasResponse ? "CheckCircle" : timeRemaining?.urgent ? "AlertTriangle" : "Clock"} 
            size={14} 
            className={hasResponse ? "text-success" : timeRemaining?.color} 
          />
          <span className={`text-xs font-medium ${hasResponse ? "text-success" : timeRemaining?.color}`}>
            {hasResponse ? 'Répondu' : timeRemaining?.text}
          </span>
        </div>
      </div>
      {/* Question */}
      <div className="mb-6">
        <div className="bg-primary/5 border-l-4 border-primary rounded-r-lg p-4">
          <p className="text-foreground font-medium leading-relaxed">
            {currentQuestion?.text}
          </p>
        </div>
      </div>
      {/* Response Area */}
      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">
            Votre réponse {currentQuestion?.isRequired && <span className="text-error">*</span>}
          </label>
          <textarea
            value={response}
            onChange={(e) => setResponse(e?.target?.value)}
            placeholder="Décrivez votre initiative prioritaire pour cette semaine..."
            className="w-full h-32 px-3 py-2 border border-border rounded-lg bg-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:border-transparent resize-none transition-micro"
            maxLength={currentQuestion?.maxLength}
            disabled={hasResponse}
          />
          <div className="flex items-center justify-between mt-2">
            <span className="text-xs text-muted-foreground">
              {response?.length}/{currentQuestion?.maxLength} caractères
            </span>
            {currentQuestion?.isRequired && (
              <span className="text-xs text-muted-foreground">
                Réponse obligatoire
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between">
          {hasResponse ? (
            <div className="flex items-center space-x-2 text-success">
              <Icon name="CheckCircle" size={16} />
              <span className="text-sm font-medium">Réponse enregistrée</span>
            </div>
          ) : (
            <div className="flex items-center space-x-2 text-muted-foreground">
              <Icon name="Info" size={16} />
              <span className="text-sm">Cette réponse vous aidera à prioriser vos tâches</span>
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            {hasResponse && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setResponse(existingResponse)}
                disabled={response === existingResponse}
              >
                Modifier
              </Button>
            )}
            <Button
              variant="default"
              size="sm"
              onClick={handleSubmit}
              loading={isSubmitting}
              disabled={!response?.trim() || response === existingResponse}
              iconName="Send"
              iconPosition="right"
            >
              {hasResponse ? 'Mettre à jour' : 'Envoyer'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default InitiativeQuestionCard;