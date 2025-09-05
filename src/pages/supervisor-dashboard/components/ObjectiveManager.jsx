import React, { useState } from 'react';
import Icon from '../../../components/AppIcon';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Select from '../../../components/ui/Select';

const ObjectiveManager = ({ 
  departments = [],
  objectives = [],
  initiatives = [],
  onSaveObjective = () => {},
  onViewInitiatives = () => {},
  className = ""
}) => {
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [objectiveText, setObjectiveText] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  const departmentOptions = departments?.map(dept => ({
    value: dept?.id,
    label: dept?.name
  }));

  const getCurrentObjective = () => {
    if (!selectedDepartment) return null;
    return objectives?.find(obj => obj?.departmentId === selectedDepartment);
  };

  const getDepartmentInitiatives = () => {
    if (!selectedDepartment) return [];
    return initiatives?.filter(init => init?.departmentId === selectedDepartment);
  };

  const handleSaveObjective = () => {
    if (!selectedDepartment || !objectiveText?.trim()) return;
    
    onSaveObjective({
      departmentId: selectedDepartment,
      objective: objectiveText?.trim(),
      date: new Date()?.toISOString()?.split('T')?.[0]
    });
    
    setIsEditing(false);
  };

  const handleEditObjective = () => {
    const currentObj = getCurrentObjective();
    if (currentObj) {
      setObjectiveText(currentObj?.objective);
    }
    setIsEditing(true);
  };

  const currentObjective = getCurrentObjective();
  const departmentInitiatives = getDepartmentInitiatives();

  return (
    <div className={`bg-card border border-border rounded-lg shadow-soft ${className}`}>
      <div className="p-6 border-b border-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-accent/10 rounded-lg flex items-center justify-center">
              <Icon name="Target" size={20} className="text-accent" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-foreground">Objectifs départementaux</h3>
              <p className="text-sm text-muted-foreground">
                Gérer les objectifs quotidiens et initiatives
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="p-6 space-y-6">
        {/* Department Selection */}
        <div>
          <Select
            label="Sélectionner un département"
            placeholder="Choisir un département..."
            options={departmentOptions}
            value={selectedDepartment}
            onChange={setSelectedDepartment}
          />
        </div>

        {selectedDepartment && (
          <>
            {/* Current Objective */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-foreground">Objectif du jour</h4>
                {currentObjective && !isEditing && (
                  <Button
                    variant="outline"
                    size="sm"
                    iconName="Edit"
                    onClick={handleEditObjective}
                  >
                    Modifier
                  </Button>
                )}
              </div>

              {isEditing || !currentObjective ? (
                <div className="space-y-3">
                  <Input
                    label="Objectif quotidien"
                    placeholder="Définir l'objectif principal du département pour aujourd'hui..."
                    value={objectiveText}
                    onChange={(e) => setObjectiveText(e?.target?.value)}
                    className="w-full"
                  />
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="default"
                      size="sm"
                      onClick={handleSaveObjective}
                      disabled={!objectiveText?.trim()}
                    >
                      Enregistrer
                    </Button>
                    {isEditing && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setIsEditing(false);
                          setObjectiveText('');
                        }}
                      >
                        Annuler
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="p-4 bg-accent/5 border border-accent/20 rounded-lg">
                  <p className="text-foreground">{currentObjective?.objective}</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Défini le {new Date(currentObjective.date)?.toLocaleDateString('fr-FR')}
                  </p>
                </div>
              )}
            </div>

            {/* Department Initiatives */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="font-medium text-foreground">
                  Initiatives de l'équipe ({departmentInitiatives?.length})
                </h4>
                <Button
                  variant="outline"
                  size="sm"
                  iconName="Eye"
                  onClick={() => onViewInitiatives(selectedDepartment)}
                >
                  Voir tout
                </Button>
              </div>

              {departmentInitiatives?.length === 0 ? (
                <div className="text-center py-6">
                  <Icon name="MessageSquare" size={32} className="mx-auto mb-2 text-muted-foreground opacity-50" />
                  <p className="text-muted-foreground">Aucune initiative soumise aujourd'hui</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {departmentInitiatives?.slice(0, 3)?.map((initiative) => (
                    <div key={initiative?.id} className="p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2 mb-1">
                            <span className="font-medium text-foreground text-sm">
                              {initiative?.employeeName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {new Date(initiative.timestamp)?.toLocaleTimeString('fr-FR', {
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {initiative?.response}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          iconName="ExternalLink"
                          onClick={() => onViewInitiatives(selectedDepartment, initiative?.id)}
                        />
                      </div>
                    </div>
                  ))}
                  
                  {departmentInitiatives?.length > 3 && (
                    <div className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onViewInitiatives(selectedDepartment)}
                      >
                        Voir {departmentInitiatives?.length - 3} initiative{departmentInitiatives?.length - 3 > 1 ? 's' : ''} de plus
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ObjectiveManager;