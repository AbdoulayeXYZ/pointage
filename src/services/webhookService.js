// =====================================================
// SERVICE WEBHOOKS ET INTÉGRATIONS
// Gestion des webhooks et notifications externes
// =====================================================

import { supabase } from '../lib/supabase';

export class WebhookService {
  static events = {
    SESSION_STARTED: 'session.started',
    SESSION_ENDED: 'session.ended',
    SESSION_PAUSED: 'session.paused',
    SESSION_RESUMED: 'session.resumed',
    TIME_CORRECTION_REQUESTED: 'time_correction.requested',
    TIME_CORRECTION_APPROVED: 'time_correction.approved',
    TIME_CORRECTION_REJECTED: 'time_correction.rejected',
    USER_CREATED: 'user.created',
    USER_UPDATED: 'user.updated',
    WORKSPACE_CREATED: 'workspace.created',
    OVERTIME_DETECTED: 'overtime.detected',
    ABSENCE_DETECTED: 'absence.detected'
  };

  /**
   * Obtenir tous les webhooks de l'entreprise
   */
  static async getWebhooks() {
    try {
      const { data, error } = await supabase
        .from('webhooks')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      return {
        success: true,
        webhooks: data
      };
    } catch (error) {
      console.error('Error getting webhooks:', error);
      return {
        success: false,
        error: error.message,
        webhooks: []
      };
    }
  }

  /**
   * Créer un nouveau webhook
   */
  static async createWebhook({
    name,
    url,
    events,
    secretKey = null,
    isActive = true
  }) {
    try {
      const generatedSecret = secretKey || this.generateSecretKey();

      const { data, error } = await supabase
        .from('webhooks')
        .insert({
          name,
          url,
          events,
          secret_key: generatedSecret,
          is_active: isActive
        })
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        webhook: data,
        message: 'Webhook créé avec succès'
      };
    } catch (error) {
      console.error('Error creating webhook:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mettre à jour un webhook
   */
  static async updateWebhook(webhookId, updates) {
    try {
      const { data, error } = await supabase
        .from('webhooks')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', webhookId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        webhook: data,
        message: 'Webhook mis à jour avec succès'
      };
    } catch (error) {
      console.error('Error updating webhook:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer un webhook
   */
  static async deleteWebhook(webhookId) {
    try {
      const { error } = await supabase
        .from('webhooks')
        .delete()
        .eq('id', webhookId);

      if (error) throw error;

      return {
        success: true,
        message: 'Webhook supprimé avec succès'
      };
    } catch (error) {
      console.error('Error deleting webhook:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Tester un webhook
   */
  static async testWebhook(webhookId) {
    try {
      const { data: webhook } = await supabase
        .from('webhooks')
        .select('*')
        .eq('id', webhookId)
        .single();

      if (!webhook) {
        throw new Error('Webhook non trouvé');
      }

      const testPayload = {
        event: 'webhook.test',
        timestamp: new Date().toISOString(),
        data: {
          message: 'Test webhook',
          webhook_id: webhookId
        }
      };

      const result = await this.sendWebhook(webhook, testPayload);

      return {
        success: true,
        result,
        message: 'Test webhook envoyé'
      };
    } catch (error) {
      console.error('Error testing webhook:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Envoyer un webhook
   */
  static async sendWebhook(webhook, payload) {
    try {
      const signature = this.generateSignature(payload, webhook.secret_key);

      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': payload.event,
          'User-Agent': 'ArtBeau-Pointage/1.0'
        },
        body: JSON.stringify(payload),
        // Timeout de 30 secondes
        signal: AbortSignal.timeout(30000)
      });

      const success = response.ok;
      const responseData = await response.text();

      // Mettre à jour les statistiques du webhook
      await this.updateWebhookStats(webhook.id, success, responseData);

      return {
        success,
        status: response.status,
        statusText: response.statusText,
        response: responseData
      };
    } catch (error) {
      console.error('Error sending webhook:', error);
      
      // Mettre à jour les statistiques d'erreur
      await this.updateWebhookStats(webhook.id, false, error.message);

      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Envoyer un événement à tous les webhooks concernés
   */
  static async triggerEvent(eventType, eventData) {
    try {
      const { data: webhooks } = await supabase
        .from('webhooks')
        .select('*')
        .eq('is_active', true)
        .contains('events', [eventType]);

      if (!webhooks || webhooks.length === 0) {
        return {
          success: true,
          message: 'Aucun webhook configuré pour cet événement',
          sentCount: 0
        };
      }

      const payload = {
        event: eventType,
        timestamp: new Date().toISOString(),
        data: eventData
      };

      const results = await Promise.allSettled(
        webhooks.map(webhook => this.sendWebhook(webhook, payload))
      );

      const successful = results.filter(r => r.status === 'fulfilled' && r.value.success).length;
      const failed = results.length - successful;

      return {
        success: true,
        sentCount: webhooks.length,
        successful,
        failed,
        results: results.map((result, index) => ({
          webhook: webhooks[index].name,
          success: result.status === 'fulfilled' && result.value.success,
          error: result.status === 'rejected' ? result.reason : (result.value.success ? null : result.value.error)
        }))
      };
    } catch (error) {
      console.error('Error triggering webhook event:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mettre à jour les statistiques d'un webhook
   */
  static async updateWebhookStats(webhookId, success, response) {
    try {
      const updates = {
        retry_count: success ? 0 : undefined,
        updated_at: new Date().toISOString()
      };

      if (success) {
        updates.last_success_at = new Date().toISOString();
        updates.last_error = null;
      } else {
        updates.last_error_at = new Date().toISOString();
        updates.last_error = response;
      }

      await supabase
        .from('webhooks')
        .update(updates)
        .eq('id', webhookId);

    } catch (error) {
      console.error('Error updating webhook stats:', error);
    }
  }

  /**
   * Générer une clé secrète
   */
  static generateSecretKey() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = 'whsec_';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  /**
   * Générer une signature pour vérifier l'authenticité
   */
  static generateSignature(payload, secretKey) {
    const crypto = require('crypto');
    const hmac = crypto.createHmac('sha256', secretKey);
    hmac.update(JSON.stringify(payload));
    return 'sha256=' + hmac.digest('hex');
  }

  /**
   * Vérifier une signature webhook
   */
  static verifySignature(payload, signature, secretKey) {
    const expectedSignature = this.generateSignature(payload, secretKey);
    return signature === expectedSignature;
  }

  // =====================================================
  // ÉVÉNEMENTS PRÉDÉFINIS
  // =====================================================

  /**
   * Déclencher l'événement de début de session
   */
  static async triggerSessionStarted(sessionData) {
    return this.triggerEvent(this.events.SESSION_STARTED, {
      session_id: sessionData.id,
      user_id: sessionData.user_id,
      workspace_id: sessionData.workspace_id,
      start_time: sessionData.start_time,
      check_in_method: sessionData.check_in_method,
      degraded_mode: sessionData.degraded_mode
    });
  }

  /**
   * Déclencher l'événement de fin de session
   */
  static async triggerSessionEnded(sessionData) {
    return this.triggerEvent(this.events.SESSION_ENDED, {
      session_id: sessionData.id,
      user_id: sessionData.user_id,
      workspace_id: sessionData.workspace_id,
      start_time: sessionData.start_time,
      end_time: sessionData.end_time,
      total_duration: sessionData.total_duration,
      working_duration: sessionData.working_duration,
      pause_duration: sessionData.pause_duration
    });
  }

  /**
   * Déclencher l'événement de demande de correction
   */
  static async triggerTimeCorrectionRequested(correctionData) {
    return this.triggerEvent(this.events.TIME_CORRECTION_REQUESTED, {
      correction_id: correctionData.id,
      user_id: correctionData.user_id,
      session_id: correctionData.session_id,
      correction_type: correctionData.correction_type,
      reason: correctionData.reason,
      original_data: correctionData.original_data,
      corrected_data: correctionData.corrected_data
    });
  }

  /**
   * Déclencher l'événement de correction approuvée
   */
  static async triggerTimeCorrectionApproved(correctionData) {
    return this.triggerEvent(this.events.TIME_CORRECTION_APPROVED, {
      correction_id: correctionData.id,
      user_id: correctionData.user_id,
      supervisor_id: correctionData.supervisor_id,
      correction_type: correctionData.correction_type,
      reviewer_notes: correctionData.reviewer_notes
    });
  }

  /**
   * Déclencher l'événement de détection d'heures supplémentaires
   */
  static async triggerOvertimeDetected(overtimeData) {
    return this.triggerEvent(this.events.OVERTIME_DETECTED, {
      user_id: overtimeData.user_id,
      date: overtimeData.date,
      total_hours: overtimeData.total_hours,
      overtime_hours: overtimeData.overtime_hours,
      sessions: overtimeData.sessions
    });
  }

  /**
   * Déclencher l'événement de création d'utilisateur
   */
  static async triggerUserCreated(userData) {
    return this.triggerEvent(this.events.USER_CREATED, {
      user_id: userData.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      role: userData.role,
      department_id: userData.department_id,
      employee_id: userData.employee_id
    });
  }

  // =====================================================
  // INTÉGRATIONS SPÉCIALISÉES
  // =====================================================

  /**
   * Intégration Slack - Envoyer un message
   */
  static async sendSlackMessage(webhookUrl, message, options = {}) {
    try {
      const {
        channel = '#general',
        username = 'Art\'Beau Pointage',
        iconEmoji = ':clock1:'
      } = options;

      const payload = {
        channel,
        username,
        icon_emoji: iconEmoji,
        text: message,
        attachments: options.attachments || []
      };

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      return {
        success: response.ok,
        status: response.status,
        message: response.ok ? 'Message Slack envoyé' : 'Erreur Slack'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Intégration Microsoft Teams
   */
  static async sendTeamsMessage(webhookUrl, message, options = {}) {
    try {
      const payload = {
        '@type': 'MessageCard',
        '@context': 'http://schema.org/extensions',
        summary: options.summary || 'Notification Art\'Beau Pointage',
        themeColor: options.color || '0076D7',
        sections: [{
          activityTitle: options.title || 'Art\'Beau Pointage',
          activitySubtitle: options.subtitle || '',
          text: message,
          facts: options.facts || []
        }]
      };

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      return {
        success: response.ok,
        status: response.status,
        message: response.ok ? 'Message Teams envoyé' : 'Erreur Teams'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Intégration par email (via service externe)
   */
  static async sendEmailNotification(emailConfig, notification) {
    try {
      // Cette méthode devrait être implémentée avec un service d'email
      // comme SendGrid, Mailgun, ou AWS SES
      
      const {
        to,
        subject,
        template,
        data
      } = notification;

      // Exemple avec une API générique
      const response = await fetch(emailConfig.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${emailConfig.apiKey}`
        },
        body: JSON.stringify({
          to,
          subject,
          template,
          data
        })
      });

      return {
        success: response.ok,
        status: response.status,
        message: response.ok ? 'Email envoyé' : 'Erreur email'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  // =====================================================
  // GESTION DES ERREURS ET RETRY
  // =====================================================

  /**
   * Traiter les webhooks en échec avec retry
   */
  static async processFailedWebhooks(maxRetries = 3) {
    try {
      const { data: failedWebhooks } = await supabase
        .from('webhooks')
        .select('*')
        .not('last_error', 'is', null)
        .lt('retry_count', maxRetries)
        .eq('is_active', true);

      if (!failedWebhooks || failedWebhooks.length === 0) {
        return {
          success: true,
          processedCount: 0,
          message: 'Aucun webhook en échec à reprendre'
        };
      }

      const results = [];

      for (const webhook of failedWebhooks) {
        // Créer un payload de test pour retry
        const retryPayload = {
          event: 'webhook.retry',
          timestamp: new Date().toISOString(),
          retry_attempt: webhook.retry_count + 1,
          data: {
            message: 'Tentative de reconnexion',
            last_error: webhook.last_error
          }
        };

        const result = await this.sendWebhook(webhook, retryPayload);
        
        if (result.success) {
          // Réinitialiser les compteurs d'erreur
          await supabase
            .from('webhooks')
            .update({
              retry_count: 0,
              last_error: null,
              last_error_at: null,
              last_success_at: new Date().toISOString()
            })
            .eq('id', webhook.id);
        } else {
          // Incrémenter le compteur de retry
          await supabase
            .from('webhooks')
            .update({
              retry_count: webhook.retry_count + 1
            })
            .eq('id', webhook.id);
        }

        results.push({
          webhook: webhook.name,
          success: result.success,
          attempt: webhook.retry_count + 1
        });
      }

      return {
        success: true,
        processedCount: failedWebhooks.length,
        results
      };
    } catch (error) {
      console.error('Error processing failed webhooks:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir les statistiques des webhooks
   */
  static async getWebhookStats(webhookId = null) {
    try {
      let query = supabase
        .from('webhooks')
        .select('*');

      if (webhookId) {
        query = query.eq('id', webhookId);
      }

      const { data: webhooks } = await query;

      const stats = {
        total: webhooks.length,
        active: webhooks.filter(w => w.is_active).length,
        inactive: webhooks.filter(w => !w.is_active).length,
        withErrors: webhooks.filter(w => w.last_error).length,
        averageRetries: webhooks.reduce((sum, w) => sum + w.retry_count, 0) / webhooks.length
      };

      return {
        success: true,
        stats,
        webhooks: webhookId ? webhooks[0] : undefined
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default WebhookService;
