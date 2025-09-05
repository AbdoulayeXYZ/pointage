// =====================================================
// SERVICE GESTION DES ESPACES DE TRAVAIL
// Interface avec Supabase pour la gestion des espaces
// =====================================================

import { supabase } from '../lib/supabase';

export class WorkspaceService {
  /**
   * Obtenir tous les espaces de travail de l'entreprise
   */
  static async getWorkspaces({
    departmentId = null,
    isActive = null,
    search = '',
    limit = 50,
    offset = 0
  } = {}) {
    try {
      let query = supabase
        .from('workspaces')
        .select(`
          *,
          department:departments(
            id, name, color, manager_id
          ),
          _count:work_sessions(count)
        `)
        .order('name', { ascending: true });

      if (departmentId) query = query.eq('department_id', departmentId);
      if (isActive !== null) query = query.eq('is_active', isActive);
      
      if (search) {
        query = query.or(`name.ilike.%${search}%,location.ilike.%${search}%`);
      }

      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        workspaces: data,
        hasMore: data.length === limit
      };
    } catch (error) {
      console.error('Error getting workspaces:', error);
      return {
        success: false,
        error: error.message,
        workspaces: [],
        hasMore: false
      };
    }
  }

  /**
   * Obtenir un espace de travail par ID
   */
  static async getWorkspace(workspaceId) {
    try {
      const { data, error } = await supabase
        .from('workspaces')
        .select(`
          *,
          department:departments(
            id, name, color, manager_id
          ),
          active_sessions:work_sessions!inner(
            id, user_id, start_time, is_paused, status,
            user:profiles(
              id, first_name, last_name, avatar_url
            )
          )
        `)
        .eq('id', workspaceId)
        .eq('work_sessions.status', 'active')
        .single();

      if (error) throw error;

      return {
        success: true,
        workspace: data
      };
    } catch (error) {
      console.error('Error getting workspace:', error);
      return {
        success: false,
        error: error.message,
        workspace: null
      };
    }
  }

  /**
   * Créer un nouvel espace de travail
   */
  static async createWorkspace({
    name,
    description = null,
    location = null,
    capacity = 1,
    departmentId = null,
    settings = {}
  }) {
    try {
      // Générer un QR code unique
      const qrCode = this.generateQRCode();

      const { data, error } = await supabase
        .from('workspaces')
        .insert({
          name,
          description,
          location,
          capacity,
          department_id: departmentId,
          qr_code: qrCode,
          settings
        })
        .select(`
          *,
          department:departments(
            id, name, color
          )
        `)
        .single();

      if (error) throw error;

      return {
        success: true,
        workspace: data,
        message: 'Espace de travail créé avec succès'
      };
    } catch (error) {
      console.error('Error creating workspace:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mettre à jour un espace de travail
   */
  static async updateWorkspace(workspaceId, updates) {
    try {
      const { data, error } = await supabase
        .from('workspaces')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', workspaceId)
        .select(`
          *,
          department:departments(
            id, name, color
          )
        `)
        .single();

      if (error) throw error;

      return {
        success: true,
        workspace: data,
        message: 'Espace de travail mis à jour avec succès'
      };
    } catch (error) {
      console.error('Error updating workspace:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Activer/Désactiver un espace de travail
   */
  static async toggleWorkspaceStatus(workspaceId, isActive) {
    try {
      const { data, error } = await supabase
        .from('workspaces')
        .update({
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', workspaceId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        workspace: data,
        message: `Espace de travail ${isActive ? 'activé' : 'désactivé'} avec succès`
      };
    } catch (error) {
      console.error('Error toggling workspace status:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer un espace de travail
   */
  static async deleteWorkspace(workspaceId) {
    try {
      // Vérifier s'il y a des sessions actives
      const { data: activeSessions } = await supabase
        .from('work_sessions')
        .select('id')
        .eq('workspace_id', workspaceId)
        .in('status', ['active', 'paused']);

      if (activeSessions && activeSessions.length > 0) {
        throw new Error('Impossible de supprimer un espace avec des sessions actives');
      }

      const { error } = await supabase
        .from('workspaces')
        .delete()
        .eq('id', workspaceId);

      if (error) throw error;

      return {
        success: true,
        message: 'Espace de travail supprimé avec succès'
      };
    } catch (error) {
      console.error('Error deleting workspace:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Générer un nouveau QR code pour un espace
   */
  static async regenerateQRCode(workspaceId) {
    try {
      const qrCode = this.generateQRCode();

      const { data, error } = await supabase
        .from('workspaces')
        .update({
          qr_code: qrCode,
          updated_at: new Date().toISOString()
        })
        .eq('id', workspaceId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        workspace: data,
        qrCode,
        message: 'QR Code régénéré avec succès'
      };
    } catch (error) {
      console.error('Error regenerating QR code:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir les statistiques d'occupation en temps réel
   */
  static async getWorkspaceOccupancy(workspaceId = null) {
    try {
      let query = supabase
        .from('workspaces')
        .select(`
          id, name, capacity, is_active,
          active_users:work_sessions!inner(
            count,
            user:profiles(
              id, first_name, last_name
            )
          )
        `)
        .eq('work_sessions.status', 'active');

      if (workspaceId) {
        query = query.eq('id', workspaceId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const occupancy = data.map(workspace => ({
        id: workspace.id,
        name: workspace.name,
        capacity: workspace.capacity,
        isActive: workspace.is_active,
        currentOccupancy: workspace.active_users?.length || 0,
        occupancyRate: workspace.capacity > 0 
          ? ((workspace.active_users?.length || 0) / workspace.capacity * 100).toFixed(1)
          : 0,
        activeUsers: workspace.active_users || []
      }));

      return {
        success: true,
        occupancy: workspaceId ? occupancy[0] : occupancy
      };
    } catch (error) {
      console.error('Error getting workspace occupancy:', error);
      return {
        success: false,
        error: error.message,
        occupancy: workspaceId ? null : []
      };
    }
  }

  /**
   * Obtenir l'historique d'utilisation d'un espace
   */
  static async getWorkspaceUsageHistory(workspaceId, {
    startDate = null,
    endDate = null,
    limit = 100,
    offset = 0
  } = {}) {
    try {
      let query = supabase
        .from('work_sessions')
        .select(`
          *,
          user:profiles(
            id, first_name, last_name, employee_id
          )
        `)
        .eq('workspace_id', workspaceId)
        .order('start_time', { ascending: false });

      if (startDate) query = query.gte('start_time', startDate);
      if (endDate) query = query.lte('start_time', endDate);

      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        sessions: data,
        hasMore: data.length === limit
      };
    } catch (error) {
      console.error('Error getting workspace usage history:', error);
      return {
        success: false,
        error: error.message,
        sessions: [],
        hasMore: false
      };
    }
  }

  /**
   * Obtenir les statistiques d'utilisation
   */
  static async getWorkspaceStats(workspaceId = null, period = 'week') {
    try {
      const startDate = this.getStartDate(period);

      let query = supabase
        .from('work_sessions')
        .select(`
          id, workspace_id, working_duration, total_duration,
          start_time, status,
          workspace:workspaces(name)
        `)
        .gte('start_time', startDate)
        .neq('status', 'cancelled');

      if (workspaceId) {
        query = query.eq('workspace_id', workspaceId);
      }

      const { data, error } = await query;
      if (error) throw error;

      const stats = this.calculateWorkspaceStats(data);

      return {
        success: true,
        stats,
        period
      };
    } catch (error) {
      console.error('Error getting workspace stats:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Calculer les statistiques d'utilisation
   */
  static calculateWorkspaceStats(sessions) {
    if (!sessions || sessions.length === 0) {
      return {
        totalSessions: 0,
        totalHours: 0,
        averageSessionDuration: 0,
        mostUsedDays: [],
        peakHours: []
      };
    }

    const totalSessions = sessions.length;
    const totalSeconds = sessions.reduce((sum, session) => sum + (session.working_duration || 0), 0);
    const totalHours = (totalSeconds / 3600).toFixed(2);
    const averageSessionDuration = totalSeconds / totalSessions / 3600;

    // Analyser les jours les plus utilisés
    const dayUsage = {};
    const hourUsage = {};

    sessions.forEach(session => {
      const date = new Date(session.start_time);
      const day = date.toLocaleDateString('fr-FR', { weekday: 'long' });
      const hour = date.getHours();

      dayUsage[day] = (dayUsage[day] || 0) + 1;
      hourUsage[hour] = (hourUsage[hour] || 0) + 1;
    });

    const mostUsedDays = Object.entries(dayUsage)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([day, count]) => ({ day, count }));

    const peakHours = Object.entries(hourUsage)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 3)
      .map(([hour, count]) => ({ hour: parseInt(hour), count }));

    return {
      totalSessions,
      totalHours: parseFloat(totalHours),
      averageSessionDuration: parseFloat(averageSessionDuration.toFixed(2)),
      mostUsedDays,
      peakHours
    };
  }

  // =====================================================
  // GESTION DES DÉPARTEMENTS
  // =====================================================

  /**
   * Obtenir tous les départements
   */
  static async getDepartments() {
    try {
      const { data, error } = await supabase
        .from('departments')
        .select(`
          *,
          manager:profiles!departments_manager_id_fkey(
            id, first_name, last_name, email
          ),
          _count:profiles(count)
        `)
        .order('name', { ascending: true });

      if (error) throw error;

      return {
        success: true,
        departments: data
      };
    } catch (error) {
      console.error('Error getting departments:', error);
      return {
        success: false,
        error: error.message,
        departments: []
      };
    }
  }

  /**
   * Créer un département
   */
  static async createDepartment({
    name,
    description = null,
    color = '#1E40AF',
    managerId = null
  }) {
    try {
      const { data, error } = await supabase
        .from('departments')
        .insert({
          name,
          description,
          color,
          manager_id: managerId
        })
        .select(`
          *,
          manager:profiles!departments_manager_id_fkey(
            id, first_name, last_name, email
          )
        `)
        .single();

      if (error) throw error;

      return {
        success: true,
        department: data,
        message: 'Département créé avec succès'
      };
    } catch (error) {
      console.error('Error creating department:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mettre à jour un département
   */
  static async updateDepartment(departmentId, updates) {
    try {
      const { data, error } = await supabase
        .from('departments')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', departmentId)
        .select(`
          *,
          manager:profiles!departments_manager_id_fkey(
            id, first_name, last_name, email
          )
        `)
        .single();

      if (error) throw error;

      return {
        success: true,
        department: data,
        message: 'Département mis à jour avec succès'
      };
    } catch (error) {
      console.error('Error updating department:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer un département
   */
  static async deleteDepartment(departmentId) {
    try {
      // Vérifier s'il y a des employés dans ce département
      const { data: employees } = await supabase
        .from('profiles')
        .select('id')
        .eq('department_id', departmentId);

      if (employees && employees.length > 0) {
        throw new Error('Impossible de supprimer un département avec des employés');
      }

      const { error } = await supabase
        .from('departments')
        .delete()
        .eq('id', departmentId);

      if (error) throw error;

      return {
        success: true,
        message: 'Département supprimé avec succès'
      };
    } catch (error) {
      console.error('Error deleting department:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // =====================================================
  // UTILITAIRES
  // =====================================================

  /**
   * Générer un QR code unique
   */
  static generateQRCode() {
    const timestamp = Date.now().toString(36);
    const randomString = Math.random().toString(36).substring(2, 15);
    return `WS_${timestamp}_${randomString}`.toUpperCase();
  }

  /**
   * Obtenir la date de début selon la période
   */
  static getStartDate(period) {
    const now = new Date();
    switch (period) {
      case 'day':
        return new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      case 'week':
        const weekStart = new Date(now);
        weekStart.setDate(now.getDate() - now.getDay());
        return new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate()).toISOString();
      case 'month':
        return new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      case 'year':
        return new Date(now.getFullYear(), 0, 1).toISOString();
      default:
        return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    }
  }

  /**
   * Écouter les changements d'espaces de travail en temps réel
   */
  static subscribeToWorkspaceChanges(callback) {
    const subscription = supabase
      .channel('workspace_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'workspaces'
        },
        callback
      )
      .subscribe();

    return subscription;
  }

  /**
   * Se désabonner des changements
   */
  static unsubscribeFromChanges(subscription) {
    if (subscription) {
      supabase.removeChannel(subscription);
    }
  }
}

export default WorkspaceService;
