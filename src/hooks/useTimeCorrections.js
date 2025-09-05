import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export const useTimeCorrections = (filters = {}) => {
  const [corrections, setCorrections] = useState([]);
  const [historicalCorrections, setHistoricalCorrections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    pending: 0,
    approvedToday: 0,
    urgent: 0,
    approvalRate: 0
  });
  const { profile } = useAuth();

  const fetchCorrections = async () => {
    if (!profile?.company_id) return;
    
    try {
      setLoading(true);
      
      // Récupérer les demandes de corrections en attente
      const { data: pendingData, error: pendingError } = await supabase
        .from('time_corrections')
        .select(`
          *,
          profile:profiles(
            first_name,
            last_name,
            employee_id,
            department:departments(name)
          ),
          work_session:work_sessions(
            check_in_time,
            check_out_time,
            workspace:workspaces(name)
          )
        `)
        .eq('status', 'pending')
        .eq('profiles.company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (pendingError) throw pendingError;

      // Récupérer l'historique des corrections
      const { data: historicalData, error: historicalError } = await supabase
        .from('time_corrections')
        .select(`
          *,
          profile:profiles(
            first_name,
            last_name,
            employee_id,
            department:departments(name)
          ),
          processed_by_profile:profiles!time_corrections_processed_by_fkey(
            first_name,
            last_name
          )
        `)
        .neq('status', 'pending')
        .eq('profiles.company_id', profile.company_id)
        .order('processed_at', { ascending: false })
        .limit(50);

      if (historicalError) throw historicalError;

      // Transformer les données en format attendu
      const transformedPending = (pendingData || []).map(correction => ({
        id: correction.id,
        employeeName: `${correction.profile?.first_name} ${correction.profile?.last_name}`,
        employeeId: correction.profile?.employee_id,
        department: correction.profile?.department?.name || 'N/A',
        type: mapCorrectionType(correction.correction_type),
        urgency: calculateUrgency(correction),
        date: correction.original_data?.date || new Date(correction.created_at).toISOString().split('T')[0],
        originalTime: correction.original_data?.time,
        requestedTime: correction.corrected_data?.time,
        submittedAt: correction.created_at,
        justification: correction.reason || 'Aucune justification fournie',
        workspace: correction.work_session?.workspace?.name || 'Non spécifié',
        hasDocuments: correction.metadata?.documents?.length > 0,
        documents: correction.metadata?.documents || [],
        requiresValidation: correction.metadata?.requires_validation || false,
        overtimeImpact: calculateOvertimeImpact(correction),
        validationWarnings: correction.metadata?.warnings || []
      }));

      const transformedHistorical = (historicalData || []).map(correction => ({
        id: correction.id,
        employeeName: `${correction.profile?.first_name} ${correction.profile?.last_name}`,
        employeeId: correction.profile?.employee_id,
        department: correction.profile?.department?.name || 'N/A',
        type: mapCorrectionType(correction.correction_type),
        date: correction.original_data?.date || new Date(correction.created_at).toISOString().split('T')[0],
        originalTime: correction.original_data?.time,
        requestedTime: correction.corrected_data?.time,
        status: correction.status,
        processedAt: correction.processed_at,
        processedBy: correction.processed_by_profile ? 
          `${correction.processed_by_profile.first_name} ${correction.processed_by_profile.last_name}` : 
          'Système',
        comment: correction.metadata?.comment || '',
        canRevert: correction.status === 'approved' && 
          new Date(correction.processed_at) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // 7 jours
      }));

      setCorrections(transformedPending);
      setHistoricalCorrections(transformedHistorical);

      // Calculer les statistiques
      const today = new Date().toISOString().split('T')[0];
      const approvedTodayCount = transformedHistorical.filter(c => 
        c.status === 'approved' && 
        c.processedAt?.startsWith(today)
      ).length;

      const urgentCount = transformedPending.filter(c => c.urgency === 'high').length;
      
      const totalProcessed = transformedHistorical.length;
      const approvedCount = transformedHistorical.filter(c => c.status === 'approved').length;
      const approvalRate = totalProcessed > 0 ? Math.round((approvedCount / totalProcessed) * 100) : 0;

      setStats({
        pending: transformedPending.length,
        approvedToday: approvedTodayCount,
        urgent: urgentCount,
        approvalRate
      });

    } catch (err) {
      console.error('Error fetching time corrections:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Helper functions
  const mapCorrectionType = (type) => {
    const typeMap = {
      'missing_check_in': 'forgotten-clock-in',
      'missing_check_out': 'forgotten-clock-out',
      'time_adjustment': 'session-modification',
      'session_correction': 'session-modification'
    };
    return typeMap[type] || type;
  };

  const calculateUrgency = (correction) => {
    const submittedDate = new Date(correction.created_at);
    const correctionDate = new Date(correction.original_data?.date || correction.created_at);
    const daysDiff = Math.floor((submittedDate - correctionDate) / (1000 * 60 * 60 * 24));

    if (daysDiff > 7) return 'low';
    if (daysDiff > 3) return 'medium';
    return 'high';
  };

  const calculateOvertimeImpact = (correction) => {
    // Calcul simplifié de l'impact sur les heures supplémentaires
    if (correction.corrected_data?.time && correction.original_data?.time) {
      const original = new Date(correction.original_data.time);
      const corrected = new Date(correction.corrected_data.time);
      const diffHours = Math.abs(corrected - original) / (1000 * 60 * 60);
      return Math.round(diffHours * 100) / 100;
    }
    return 0;
  };

  // Actions
  const approveCorrection = async (correctionId, comment = '') => {
    try {
      const { error } = await supabase
        .from('time_corrections')
        .update({
          status: 'approved',
          processed_at: new Date().toISOString(),
          processed_by: profile.id,
          metadata: { 
            ...corrections.find(c => c.id === correctionId)?.metadata,
            comment 
          }
        })
        .eq('id', correctionId);

      if (error) throw error;

      // Créer une notification pour l'employé
      const correction = corrections.find(c => c.id === correctionId);
      if (correction) {
        await supabase
          .from('notifications')
          .insert([{
            user_id: correction.profile?.id,
            type: 'correction_approved',
            title: 'Correction approuvée',
            message: `Votre demande de correction du ${correction.date} a été approuvée`,
            metadata: { correction_id: correctionId }
          }]);
      }

      await fetchCorrections();
      return { success: true };
    } catch (err) {
      console.error('Error approving correction:', err);
      return { success: false, error: err.message };
    }
  };

  const rejectCorrection = async (correctionId, comment = '') => {
    try {
      const { error } = await supabase
        .from('time_corrections')
        .update({
          status: 'rejected',
          processed_at: new Date().toISOString(),
          processed_by: profile.id,
          metadata: { 
            ...corrections.find(c => c.id === correctionId)?.metadata,
            comment 
          }
        })
        .eq('id', correctionId);

      if (error) throw error;

      // Créer une notification pour l'employé
      const correction = corrections.find(c => c.id === correctionId);
      if (correction) {
        await supabase
          .from('notifications')
          .insert([{
            user_id: correction.profile?.id,
            type: 'correction_rejected',
            title: 'Correction refusée',
            message: `Votre demande de correction du ${correction.date} a été refusée`,
            metadata: { correction_id: correctionId, comment }
          }]);
      }

      await fetchCorrections();
      return { success: true };
    } catch (err) {
      console.error('Error rejecting correction:', err);
      return { success: false, error: err.message };
    }
  };

  const requestMoreInfo = async (correctionId, comment = '') => {
    try {
      const { error } = await supabase
        .from('time_corrections')
        .update({
          status: 'needs_info',
          metadata: { 
            ...corrections.find(c => c.id === correctionId)?.metadata,
            info_request: comment 
          }
        })
        .eq('id', correctionId);

      if (error) throw error;

      // Créer une notification pour l'employé
      const correction = corrections.find(c => c.id === correctionId);
      if (correction) {
        await supabase
          .from('notifications')
          .insert([{
            user_id: correction.profile?.id,
            type: 'correction_info_needed',
            title: 'Informations supplémentaires requises',
            message: `Des informations supplémentaires sont requises pour votre demande de correction du ${correction.date}`,
            metadata: { correction_id: correctionId, comment }
          }]);
      }

      await fetchCorrections();
      return { success: true };
    } catch (err) {
      console.error('Error requesting info:', err);
      return { success: false, error: err.message };
    }
  };

  const revertCorrection = async (correctionId) => {
    try {
      const { error } = await supabase
        .from('time_corrections')
        .update({
          status: 'reverted',
          reverted_at: new Date().toISOString(),
          reverted_by: profile.id
        })
        .eq('id', correctionId);

      if (error) throw error;

      await fetchCorrections();
      return { success: true };
    } catch (err) {
      console.error('Error reverting correction:', err);
      return { success: false, error: err.message };
    }
  };

  useEffect(() => {
    fetchCorrections();
  }, [profile?.company_id]);

  return {
    corrections,
    historicalCorrections,
    stats,
    loading,
    error,
    actions: {
      approve: approveCorrection,
      reject: rejectCorrection,
      requestInfo: requestMoreInfo,
      revert: revertCorrection,
      refetch: fetchCorrections
    }
  };
};
