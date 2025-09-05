// =====================================================
// SERVICE GESTION DES NOTIFICATIONS
// Interface avec Supabase pour les notifications temps réel
// =====================================================

import { supabase } from '../lib/supabase';

export class NotificationService {
  /**
   * Obtenir toutes les notifications de l'utilisateur
   */
  static async getNotifications({
    isRead = null,
    type = null,
    limit = 50,
    offset = 0
  } = {}) {
    try {
      let query = supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (isRead !== null) query = query.eq('is_read', isRead);
      if (type) query = query.eq('type', type);

      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        notifications: data,
        hasMore: data.length === limit
      };
    } catch (error) {
      console.error('Error getting notifications:', error);
      return {
        success: false,
        error: error.message,
        notifications: [],
        hasMore: false
      };
    }
  }

  /**
   * Obtenir le nombre de notifications non lues
   */
  static async getUnreadCount() {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('id')
        .eq('is_read', false);

      if (error) throw error;

      return {
        success: true,
        count: data.length
      };
    } catch (error) {
      console.error('Error getting unread count:', error);
      return {
        success: false,
        error: error.message,
        count: 0
      };
    }
  }

  /**
   * Marquer une notification comme lue
   */
  static async markAsRead(notificationId) {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({
          is_read: true,
          read_at: new Date().toISOString()
        })
        .eq('id', notificationId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        notification: data,
        message: 'Notification marquée comme lue'
      };
    } catch (error) {
      console.error('Error marking notification as read:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Marquer toutes les notifications comme lues
   */
  static async markAllAsRead() {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .update({
          is_read: true,
          read_at: new Date().toISOString()
        })
        .eq('is_read', false)
        .select();

      if (error) throw error;

      return {
        success: true,
        updatedCount: data.length,
        message: `${data.length} notifications marquées comme lues`
      };
    } catch (error) {
      console.error('Error marking all notifications as read:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer une notification
   */
  static async deleteNotification(notificationId) {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);

      if (error) throw error;

      return {
        success: true,
        message: 'Notification supprimée'
      };
    } catch (error) {
      console.error('Error deleting notification:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer toutes les notifications lues
   */
  static async clearReadNotifications() {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .delete()
        .eq('is_read', true)
        .select();

      if (error) throw error;

      return {
        success: true,
        deletedCount: data.length,
        message: `${data.length} notifications supprimées`
      };
    } catch (error) {
      console.error('Error clearing read notifications:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Créer une notification pour un utilisateur (superviseurs/admins)
   */
  static async createNotification({
    userId,
    type,
    title,
    message,
    data = {},
    expiresHours = null
  }) {
    try {
      const { data: result, error } = await supabase.rpc('create_notification', {
        p_user_id: userId,
        p_type: type,
        p_title: title,
        p_message: message,
        p_data: data,
        p_expires_hours: expiresHours
      });

      if (error) throw error;

      return {
        success: true,
        notificationId: result,
        message: 'Notification créée avec succès'
      };
    } catch (error) {
      console.error('Error creating notification:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Créer des notifications en masse
   */
  static async createBulkNotifications({
    userIds,
    type,
    title,
    message,
    data = {},
    expiresHours = null
  }) {
    try {
      const results = [];
      const errors = [];

      for (const userId of userIds) {
        const result = await this.createNotification({
          userId,
          type,
          title,
          message,
          data,
          expiresHours
        });

        if (result.success) {
          results.push(result.notificationId);
        } else {
          errors.push({ userId, error: result.error });
        }
      }

      return {
        success: true,
        results: {
          created: results,
          errors
        },
        message: `${results.length} notifications créées, ${errors.length} erreurs`
      };
    } catch (error) {
      console.error('Error creating bulk notifications:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir les notifications par type avec filtres avancés
   */
  static async getNotificationsByType(type, {
    startDate = null,
    endDate = null,
    limit = 50
  } = {}) {
    try {
      let query = supabase
        .from('notifications')
        .select('*')
        .eq('type', type)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (startDate) query = query.gte('created_at', startDate);
      if (endDate) query = query.lte('created_at', endDate);

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        notifications: data
      };
    } catch (error) {
      console.error('Error getting notifications by type:', error);
      return {
        success: false,
        error: error.message,
        notifications: []
      };
    }
  }

  /**
   * Obtenir les statistiques des notifications
   */
  static async getNotificationStats() {
    try {
      const { data, error } = await supabase
        .from('notifications')
        .select('type, is_read, created_at');

      if (error) throw error;

      const stats = {
        total: data.length,
        unread: data.filter(n => !n.is_read).length,
        byType: {},
        byDay: {}
      };

      // Grouper par type
      data.forEach(notification => {
        if (!stats.byType[notification.type]) {
          stats.byType[notification.type] = { total: 0, unread: 0 };
        }
        stats.byType[notification.type].total++;
        if (!notification.is_read) {
          stats.byType[notification.type].unread++;
        }

        // Grouper par jour
        const day = notification.created_at.split('T')[0];
        stats.byDay[day] = (stats.byDay[day] || 0) + 1;
      });

      return {
        success: true,
        stats
      };
    } catch (error) {
      console.error('Error getting notification stats:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * S'abonner aux notifications en temps réel
   */
  static subscribeToNotifications(userId, callback) {
    const subscription = supabase
      .channel(`notifications_${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        callback
      )
      .subscribe();

    return subscription;
  }

  /**
   * Se désabonner des notifications
   */
  static unsubscribeFromNotifications(subscription) {
    if (subscription) {
      supabase.removeChannel(subscription);
    }
  }

  // =====================================================
  // NOTIFICATIONS PRÉDÉFINIES
  // =====================================================

  /**
   * Notification de session abandonnée
   */
  static async notifyAbandonedSession(userId, sessionData) {
    return this.createNotification({
      userId,
      type: 'warning',
      title: 'Session abandonnée détectée',
      message: `Votre session dans ${sessionData.workspaceName} semble avoir été oubliée`,
      data: {
        sessionId: sessionData.sessionId,
        workspaceName: sessionData.workspaceName,
        startTime: sessionData.startTime
      },
      expiresHours: 24
    });
  }

  /**
   * Notification d'heures supplémentaires
   */
  static async notifyOvertime(userId, overtimeData) {
    return this.createNotification({
      userId,
      type: 'info',
      title: 'Heures supplémentaires détectées',
      message: `Vous avez travaillé ${overtimeData.extraHours}h supplémentaires aujourd'hui`,
      data: {
        totalHours: overtimeData.totalHours,
        extraHours: overtimeData.extraHours,
        date: overtimeData.date
      },
      expiresHours: 48
    });
  }

  /**
   * Notification de correction approuvée
   */
  static async notifyCorrectionApproved(userId, correctionData) {
    return this.createNotification({
      userId,
      type: 'success',
      title: 'Correction approuvée',
      message: 'Votre demande de correction de temps a été approuvée',
      data: {
        correctionId: correctionData.correctionId,
        correctionType: correctionData.correctionType,
        approvedBy: correctionData.approvedBy
      },
      expiresHours: 72
    });
  }

  /**
   * Notification de correction rejetée
   */
  static async notifyCorrectionRejected(userId, correctionData) {
    return this.createNotification({
      userId,
      type: 'error',
      title: 'Correction rejetée',
      message: `Votre demande de correction a été rejetée: ${correctionData.reason}`,
      data: {
        correctionId: correctionData.correctionId,
        correctionType: correctionData.correctionType,
        rejectedBy: correctionData.rejectedBy,
        reason: correctionData.reason
      },
      expiresHours: 72
    });
  }

  /**
   * Notification de pause prolongée
   */
  static async notifyExtendedBreak(userId, breakData) {
    return this.createNotification({
      userId,
      type: 'warning',
      title: 'Pause prolongée',
      message: `Votre pause dure depuis ${breakData.duration} minutes`,
      data: {
        breakId: breakData.breakId,
        duration: breakData.duration,
        workspaceName: breakData.workspaceName
      },
      expiresHours: 4
    });
  }

  /**
   * Notification de nouvel objectif départemental
   */
  static async notifyNewObjective(userId, objectiveData) {
    return this.createNotification({
      userId,
      type: 'info',
      title: 'Nouvel objectif départemental',
      message: `Un nouvel objectif a été défini: ${objectiveData.title}`,
      data: {
        objectiveId: objectiveData.objectiveId,
        title: objectiveData.title,
        department: objectiveData.department,
        deadline: objectiveData.deadline
      },
      expiresHours: 168 // 1 semaine
    });
  }

  /**
   * Notification de demande d'approbation pour superviseurs
   */
  static async notifyApprovalRequest(supervisorId, requestData) {
    return this.createNotification({
      userId: supervisorId,
      type: 'approval',
      title: 'Nouvelle demande d\'approbation',
      message: `${requestData.employeeName} demande une correction de temps`,
      data: {
        correctionId: requestData.correctionId,
        employeeName: requestData.employeeName,
        employeeId: requestData.employeeId,
        correctionType: requestData.correctionType,
        reason: requestData.reason
      },
      expiresHours: 72
    });
  }

  // =====================================================
  // SYSTÈME DE PUSH NOTIFICATIONS (Futur)
  // =====================================================

  /**
   * Enregistrer un token de push notification
   */
  static async registerPushToken(userId, token, platform = 'web') {
    try {
      // Cette fonctionnalité sera implémentée avec un service de push
      // comme Firebase Cloud Messaging ou Web Push API
      
      const { data, error } = await supabase
        .from('push_tokens')
        .upsert({
          user_id: userId,
          token,
          platform,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      return {
        success: true,
        message: 'Token de push enregistré'
      };
    } catch (error) {
      console.error('Error registering push token:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Envoyer une push notification
   */
  static async sendPushNotification(userId, { title, body, data = {} }) {
    try {
      // Implémentation future avec service de push
      // Pour le moment, on utilise uniquement les notifications en base
      
      return this.createNotification({
        userId,
        type: 'info',
        title,
        message: body,
        data
      });
    } catch (error) {
      console.error('Error sending push notification:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default NotificationService;
