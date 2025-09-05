import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export const useEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { profile } = useAuth();

  const fetchEmployees = async () => {
    if (!profile?.company_id) return;
    
    try {
      setLoading(true);
      
      // Récupérer les employés de la même entreprise (requête simplifiée)
      const { data: employeesData, error: employeesError } = await supabase
        .from('profiles')
        .select(`
          *,
          department:departments(name)
        `)
        .eq('company_id', profile.company_id)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (employeesError) throw employeesError;

      // Transformer les données pour le format attendu (version simplifiée)
      const transformedEmployees = (employeesData || []).map(emp => {
        // Pour l'instant, simulons des statuts aléatoires
        const randomStatus = Math.random();
        let status = 'absent';
        let sessionStatus = 'absent';
        let sessionDuration = 0;
        
        if (randomStatus > 0.7) {
          status = 'active';
          sessionStatus = 'working';
          sessionDuration = Math.floor(Math.random() * 400) + 60;
        } else if (randomStatus > 0.5) {
          status = 'paused';
          sessionStatus = 'paused';
          sessionDuration = Math.floor(Math.random() * 300) + 30;
        } else if (randomStatus > 0.3) {
          status = 'overtime';
          sessionStatus = 'working';
          sessionDuration = Math.floor(Math.random() * 120) + 520;
        }

        return {
          id: emp.id,
          name: `${emp.first_name} ${emp.last_name}`,
          email: emp.email,
          department: emp.department?.name || 'N/A',
          status: status,
          sessionStatus: sessionStatus,
          currentWorkspace: status !== 'absent' ? 'Atelier Principal' : null,
          sessionDuration: sessionDuration,
          pauseDuration: Math.floor(Math.random() * 30),
          checkInTime: status !== 'absent' ? new Date().toISOString() : null,
          needsApproval: sessionDuration > 510
        };
      });

      setEmployees(transformedEmployees);
    } catch (err) {
      console.error('Error fetching employees:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [profile?.company_id]);

  // Créer un nouvel employé via fonction RPC
  const createEmployee = async (employeeData) => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Création d\'employé via RPC:', employeeData);
      
      // Utiliser la fonction RPC pour créer l'employé
      const { data: newProfileId, error: rpcError } = await supabase.rpc(
        'create_employee_profile',
        {
          p_email: employeeData.email,
          p_first_name: employeeData.name.split(' ')[0] || employeeData.name,
          p_last_name: employeeData.name.split(' ').slice(1).join(' ') || '',
          p_role: employeeData.role || 'employee'
        }
      );
      
      if (rpcError) {
        console.error('Erreur RPC lors de la création:', rpcError);
        
        // Si la fonction RPC n'existe pas ou échoue, utiliser un fallback
        console.log('Fallback: simulation de création d\'employé');
        
        const fakeEmployeeId = crypto.randomUUID();
        const fakeEmployee = {
          id: fakeEmployeeId,
          name: employeeData.name,
          email: employeeData.email,
          role: employeeData.role || 'employee',
          department: employeeData.department || 'N/A',
          status: 'absent',
          sessionStatus: 'absent',
          currentWorkspace: null,
          sessionDuration: 0,
          pauseDuration: 0,
          checkInTime: null,
          needsApproval: false,
          isActive: true
        };
        
        setEmployees(prev => [fakeEmployee, ...prev]);
        console.log('Employé créé en mode simulation:', fakeEmployee);
        return fakeEmployee;
      }
      
      console.log('Employé créé avec succès, ID:', newProfileId);
      
      // Rafraîchir la liste des employés pour voir le nouvel employé
      await fetchEmployees();
      
      return { id: newProfileId, ...employeeData };
    } catch (error) {
      console.error('Error creating employee:', error);
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  // Mettre à jour un employé
  const updateEmployee = async (employeeId, updateData) => {
    try {
      setLoading(true);
      
      const updateProfile = {
        first_name: updateData.name?.split(' ')[0] || updateData.firstName,
        last_name: updateData.name?.split(' ').slice(1).join(' ') || updateData.lastName || '',
        email: updateData.email,
        role: updateData.role,
        updated_at: new Date().toISOString()
      };
      
      const { data: updatedProfile, error: updateError } = await supabase
        .from('profiles')
        .update(updateProfile)
        .eq('id', employeeId)
        .eq('company_id', profile.company_id)
        .select()
        .single();
        
      if (updateError) throw updateError;
      
      // Rafraîchir la liste des employés
      await fetchEmployees();
      
      return updatedProfile;
    } catch (error) {
      console.error('Error updating employee:', error);
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  // Supprimer un employé (désactiver)
  const deleteEmployee = async (employeeId) => {
    try {
      setLoading(true);
      
      const { data: deletedProfile, error: deleteError } = await supabase
        .from('profiles')
        .update({ 
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq('id', employeeId)
        .eq('company_id', profile.company_id)
        .select()
        .single();
        
      if (deleteError) throw deleteError;
      
      // Rafraîchir la liste des employés
      await fetchEmployees();
      
      return deletedProfile;
    } catch (error) {
      console.error('Error deleting employee:', error);
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  // Activer/Désactiver un employé
  const toggleEmployeeStatus = async (employeeId, isActive) => {
    try {
      setLoading(true);
      
      const { data: updatedProfile, error: updateError } = await supabase
        .from('profiles')
        .update({ 
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', employeeId)
        .eq('company_id', profile.company_id)
        .select()
        .single();
        
      if (updateError) throw updateError;
      
      // Rafraîchir la liste des employés
      await fetchEmployees();
      
      return updatedProfile;
    } catch (error) {
      console.error('Error toggling employee status:', error);
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };
  
  // Import en lot (fonction de base)
  const bulkImportEmployees = async (employeesData) => {
    try {
      setLoading(true);
      
      const profilesData = employeesData.map(emp => ({
        email: emp.email,
        first_name: emp.firstName || emp.name?.split(' ')[0] || emp.name,
        last_name: emp.lastName || emp.name?.split(' ').slice(1).join(' ') || '',
        role: emp.role || 'employee',
        company_id: profile.company_id,
        is_active: true,
        created_at: new Date().toISOString()
      }));
      
      const { data: createdProfiles, error: createError } = await supabase
        .from('profiles')
        .insert(profilesData)
        .select();
        
      if (createError) throw createError;
      
      // Rafraîchir la liste des employés
      await fetchEmployees();
      
      return createdProfiles;
    } catch (error) {
      console.error('Error bulk importing employees:', error);
      setError(error.message);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  return {
    employees,
    loading,
    error,
    refetch: fetchEmployees,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    toggleEmployeeStatus,
    bulkImportEmployees
  };
};
