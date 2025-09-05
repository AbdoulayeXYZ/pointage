import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export const useObjectives = () => {
  const [objectives, setObjectives] = useState([]);
  const [initiatives, setInitiatives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { profile } = useAuth();

  const fetchObjectives = async () => {
    if (!profile?.company_id) return;
    
    try {
      setLoading(true);
      
      // Récupérer les objectifs des départements
      const today = new Date().toISOString().split('T')[0];
      
      const { data: objectivesData, error: objectivesError } = await supabase
        .from('department_objectives')
        .select(`
          *,
          department:departments(id, name)
        `)
        .eq('date', today)
        .eq('departments.company_id', profile.company_id);

      if (objectivesError) throw objectivesError;

      setObjectives(objectivesData || []);
      
    } catch (err) {
      console.error('Error fetching objectives:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchInitiatives = async () => {
    if (!profile?.company_id) return;
    
    try {
      // Simulated initiatives depuis les notes des employés ou commentaires
      // En attendant la création d'une table dédiée
      const simulatedInitiatives = [
        {
          id: 'init_001',
          departmentId: profile.department_id,
          employeeName: `${profile.first_name} ${profile.last_name}`,
          response: 'Optimiser l\'organisation des outils sur mon poste de travail pour réduire les temps de recherche.',
          timestamp: new Date().toISOString()
        }
      ];
      
      setInitiatives(simulatedInitiatives);
    } catch (err) {
      console.error('Error fetching initiatives:', err);
    }
  };

  const saveObjective = async (objectiveData) => {
    try {
      const { data, error } = await supabase
        .from('department_objectives')
        .upsert([
          {
            department_id: objectiveData.departmentId,
            objective: objectiveData.objective,
            date: objectiveData.date,
            created_by: profile.id
          }
        ])
        .select();

      if (error) throw error;

      // Mettre à jour localement
      const newObjective = data[0];
      setObjectives(prev => {
        const existing = prev.find(obj => 
          obj.department_id === newObjective.department_id && 
          obj.date === newObjective.date
        );
        
        if (existing) {
          return prev.map(obj => 
            obj.id === existing.id ? newObjective : obj
          );
        } else {
          return [...prev, newObjective];
        }
      });

      return { success: true, data: newObjective };
    } catch (err) {
      console.error('Error saving objective:', err);
      return { success: false, error: err.message };
    }
  };

  const deleteObjective = async (objectiveId) => {
    try {
      const { error } = await supabase
        .from('department_objectives')
        .delete()
        .eq('id', objectiveId);

      if (error) throw error;

      // Mettre à jour localement
      setObjectives(prev => prev.filter(obj => obj.id !== objectiveId));
      
      return { success: true };
    } catch (err) {
      console.error('Error deleting objective:', err);
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    fetchObjectives();
    fetchInitiatives();
  }, [profile?.company_id]);

  return {
    objectives,
    initiatives,
    loading,
    error,
    saveObjective,
    deleteObjective,
    refetch: () => {
      fetchObjectives();
      fetchInitiatives();
    }
  };
};
