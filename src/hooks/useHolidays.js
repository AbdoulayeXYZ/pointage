import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useNotifications } from './useNotifications';

export const useHolidays = () => {
  const [holidays, setHolidays] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const { showNotification } = useNotifications();

  // Fetch holidays from database
  const fetchHolidays = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error: fetchError } = await supabase
        .from('holidays')
        .select('*')
        .order('date', { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      setHolidays(data || []);
    } catch (err) {
      console.error('Error fetching holidays:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de charger les jours fériés'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Create a new holiday
  const createHoliday = async (holidayData) => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: createError } = await supabase
        .from('holidays')
        .insert([{
          ...holidayData,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (createError) {
        throw createError;
      }

      setHolidays(prev => [...prev, data]);
      showNotification({
        type: 'success',
        title: 'Succès',
        message: 'Jour férié créé avec succès'
      });

      return data;
    } catch (err) {
      console.error('Error creating holiday:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de créer le jour férié'
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Update an existing holiday
  const updateHoliday = async (id, holidayData) => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: updateError } = await supabase
        .from('holidays')
        .update({
          ...holidayData,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (updateError) {
        throw updateError;
      }

      setHolidays(prev => prev.map(holiday => 
        holiday.id === id ? data : holiday
      ));

      showNotification({
        type: 'success',
        title: 'Succès',
        message: 'Jour férié mis à jour avec succès'
      });

      return data;
    } catch (err) {
      console.error('Error updating holiday:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de mettre à jour le jour férié'
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Delete a holiday
  const deleteHoliday = async (id) => {
    setIsLoading(true);
    setError(null);

    try {
      const { error: deleteError } = await supabase
        .from('holidays')
        .delete()
        .eq('id', id);

      if (deleteError) {
        throw deleteError;
      }

      setHolidays(prev => prev.filter(holiday => holiday.id !== id));
      showNotification({
        type: 'success',
        title: 'Succès',
        message: 'Jour férié supprimé avec succès'
      });
    } catch (err) {
      console.error('Error deleting holiday:', err);
      setError(err.message);
      showNotification({
        type: 'error',
        title: 'Erreur',
        message: 'Impossible de supprimer le jour férié'
      });
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  // Get holidays for a specific year
  const getHolidaysByYear = (year) => {
    return holidays.filter(holiday => 
      holiday?.date?.startsWith(year.toString())
    ).sort((a, b) => new Date(a.date) - new Date(b.date));
  };

  // Get holidays statistics
  const getHolidaysStats = (yearHolidays) => {
    return {
      total: yearHolidays.length,
      legal: yearHolidays.filter(h => h.type === 'legal').length,
      company: yearHolidays.filter(h => h.type === 'company').length,
      regional: yearHolidays.filter(h => h.type === 'regional').length,
      custom: yearHolidays.filter(h => h.type === 'custom').length,
      paid: yearHolidays.filter(h => h.affects_pay === true).length,
      recurring: yearHolidays.filter(h => h.is_recurring === true).length
    };
  };

  // Generate year options based on current year
  const getYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    
    for (let i = currentYear - 2; i <= currentYear + 3; i++) {
      years.push({
        value: i.toString(),
        label: i.toString()
      });
    }
    
    return years;
  };

  // Get type options
  const getTypeOptions = () => [
    { value: 'legal', label: 'Jour férié légal' },
    { value: 'company', label: 'Fermeture entreprise' },
    { value: 'regional', label: 'Jour férié régional' },
    { value: 'custom', label: 'Personnalisé' }
  ];

  // Initialize data on mount
  useEffect(() => {
    fetchHolidays();
  }, []);

  return {
    holidays,
    isLoading,
    error,
    fetchHolidays,
    createHoliday,
    updateHoliday,
    deleteHoliday,
    getHolidaysByYear,
    getHolidaysStats,
    getYearOptions,
    getTypeOptions
  };
};
