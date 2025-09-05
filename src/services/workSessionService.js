// =====================================================
// SERVICE GESTION DES SESSIONS DE TRAVAIL
// Interface avec Supabase pour le pointage
// =====================================================

import { supabase } from '../lib/supabase';

export class WorkSessionService {
  /**
   * Démarrer une nouvelle session de travail
   */
  static async startSession({
    workspaceId,
    checkInMethod = 'qr_code',
    location = null,
    degradedMode = false,
    justification = null
  }) {
    try {
      const { data, error } = await supabase.rpc('start_work_session', {
        p_workspace_id: workspaceId,
        p_check_in_method: checkInMethod,
        p_location: location,
        p_degraded_mode: degradedMode,
        p_justification: justification
      });

      if (error) throw error;

      return {
        success: true,
        sessionId: data,
        message: 'Session démarrée avec succès'
      };
    } catch (error) {
      console.error('Error starting work session:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Terminer une session de travail
   */
  static async endSession({
    sessionId,
    checkOutMethod = 'qr_code',
    location = null
  }) {
    try {
      const { error } = await supabase.rpc('end_work_session', {
        p_session_id: sessionId,
        p_check_out_method: checkOutMethod,
        p_location: location
      });

      if (error) throw error;

      return {
        success: true,
        message: 'Session terminée avec succès'
      };
    } catch (error) {
      console.error('Error ending work session:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Démarrer une pause
   */
  static async startBreak({
    sessionId,
    breakType = 'manual',
    reason = null
  }) {
    try {
      const { data, error } = await supabase.rpc('start_session_break', {
        p_session_id: sessionId,
        p_break_type: breakType,
        p_reason: reason
      });

      if (error) throw error;

      return {
        success: true,
        breakId: data,
        message: 'Pause démarrée'
      };
    } catch (error) {
      console.error('Error starting break:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Terminer une pause
   */
  static async endBreak(sessionId) {
    try {
      const { error } = await supabase.rpc('end_session_break_by_session', {
        p_session_id: sessionId
      });

      if (error) throw error;

      return {
        success: true,
        message: 'Pause terminée'
      };
    } catch (error) {
      console.error('Error ending break:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir la session active de l'utilisateur
   */
  static async getActiveSession() {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(
            id, name, location, qr_code
          ),
          department:departments(
            id, name, color
          )
        `)
        .eq('user_id', user.user.id)
        .in('status', ['active', 'paused'])
        .order('start_time', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      return {
        success: true,
        session: data || null
      };
    } catch (error) {
      console.error('Error getting active session:', error);
      return {
        success: false,
        error: error.message,
        session: null
      };
    }
  }

  /**
   * Obtenir toutes les sessions du jour pour un utilisateur
   */
  static async getTodaySessions(userId = null) {
    try {
      const { data: user } = await supabase.auth.getUser();
      const targetUserId = userId || user.user?.id;
      
      if (!targetUserId) throw new Error('User not authenticated');

      const today = new Date().toISOString().split('T')[0];

      const { data, error } = await supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(
            id, name, location
          ),
          session_breaks(
            id, start_time, end_time, duration, break_type, reason
          )
        `)
        .eq('user_id', targetUserId)
        .gte('start_time', `${today}T00:00:00`)
        .lt('start_time', `${today}T23:59:59`)
        .order('start_time', { ascending: true });

      if (error) throw error;

      // Calculer les statistiques du jour
      const stats = this.calculateDailyStats(data);

      return {
        success: true,
        sessions: data,
        stats
      };
    } catch (error) {
      console.error('Error getting today sessions:', error);
      return {
        success: false,
        error: error.message,
        sessions: [],
        stats: null
      };
    }
  }

  /**
   * Calculer les statistiques quotidiennes
   */
  static calculateDailyStats(sessions) {
    if (!sessions || sessions.length === 0) {
      return {
        totalSessions: 0,
        totalWorkingTime: 0,
        totalBreakTime: 0,
        totalTime: 0,
        firstCheckIn: null,
        lastActivity: null,
        workspaces: []
      };
    }

    const totalWorkingTime = sessions.reduce((sum, session) => sum + (session.working_duration || 0), 0);
    const totalBreakTime = sessions.reduce((sum, session) => sum + (session.pause_duration || 0), 0);
    const totalTime = sessions.reduce((sum, session) => sum + (session.total_duration || 0), 0);

    const firstCheckIn = sessions.length > 0 ? sessions[0].start_time : null;
    const lastActivity = sessions.reduce((latest, session) => {
      const sessionEnd = session.end_time || session.start_time;
      return sessionEnd > latest ? sessionEnd : latest;
    }, sessions[0].start_time);

    const workspaces = [...new Set(sessions.map(s => s.workspace?.name).filter(Boolean))];

    return {
      totalSessions: sessions.length,
      totalWorkingTime,
      totalBreakTime,
      totalTime,
      firstCheckIn,
      lastActivity,
      workspaces
    };
  }

  /**
   * Valider un QR code d'espace de travail
   */
  static async validateWorkspaceQR(qrCode) {
    try {
      const { data, error } = await supabase
        .from('workspaces')
        .select(`
          id, name, location, is_active, capacity,
          department:departments(
            id, name, color
          )
        `)
        .eq('qr_code', qrCode)
        .eq('is_active', true)
        .single();

      if (error) throw error;

      return {
        success: true,
        workspace: data
      };
    } catch (error) {
      console.error('Error validating QR code:', error);
      return {
        success: false,
        error: error.message === 'No rows returned' 
          ? 'QR code invalide ou espace de travail inactif'
          : error.message
      };
    }
  }

  /**
   * Obtenir l'historique des sessions avec filtres
   */
  static async getSessionHistory({
    userId = null,
    startDate = null,
    endDate = null,
    workspaceId = null,
    limit = 50,
    offset = 0
  } = {}) {
    try {
      const { data: user } = await supabase.auth.getUser();
      const targetUserId = userId || user.user?.id;
      
      if (!targetUserId) throw new Error('User not authenticated');

      let query = supabase
        .from('work_sessions')
        .select(`
          *,
          workspace:workspaces(
            id, name, location
          ),
          department:departments(
            id, name, color
          ),
          session_breaks(
            id, start_time, end_time, duration, break_type
          )
        `)
        .eq('user_id', targetUserId)
        .order('start_time', { ascending: false });

      if (startDate) query = query.gte('start_time', startDate);
      if (endDate) query = query.lte('start_time', endDate);
      if (workspaceId) query = query.eq('workspace_id', workspaceId);

      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        sessions: data,
        hasMore: data.length === limit
      };
    } catch (error) {
      console.error('Error getting session history:', error);
      return {
        success: false,
        error: error.message,
        sessions: [],
        hasMore: false
      };
    }
  }

  /**
   * Créer une demande de correction de temps
   */
  static async createTimeCorrection({
    sessionId = null,
    correctionType,
    originalData,
    correctedData,
    reason
  }) {
    try {
      const { data, error } = await supabase
        .from('time_corrections')
        .insert({
          session_id: sessionId,
          correction_type: correctionType,
          original_data: originalData,
          corrected_data: correctedData,
          reason
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        correction: data,
        message: 'Demande de correction créée avec succès'
      };
    } catch (error) {
      console.error('Error creating time correction:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir les statistiques en temps réel
   */
  static async getLiveStats() {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      // Session active
      const activeSession = await this.getActiveSession();
      
      // Sessions du jour
      const todaySessions = await this.getTodaySessions();

      // Calcul du temps en cours si session active
      let currentSessionTime = 0;
      if (activeSession.session) {
        const startTime = new Date(activeSession.session.start_time);
        const now = new Date();
        currentSessionTime = Math.floor((now - startTime) / 1000);
      }

      return {
        success: true,
        stats: {
          activeSession: activeSession.session,
          currentSessionTime,
          todayStats: todaySessions.stats,
          todaySessions: todaySessions.sessions?.length || 0
        }
      };
    } catch (error) {
      console.error('Error getting live stats:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Écouter les changements de sessions en temps réel
   */
  static subscribeToSessionChanges(userId, callback) {
    const subscription = supabase
      .channel('work_sessions_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'work_sessions',
          filter: `user_id=eq.${userId}`
        },
        callback
      )
      .subscribe();

    return subscription;
  }

  /**
   * Se désabonner des changements
   */
  static unsubscribeFromSessionChanges(subscription) {
    if (subscription) {
      supabase.removeChannel(subscription);
    }
  }
}

export default WorkSessionService;
