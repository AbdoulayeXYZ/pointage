// =====================================================
// SERVICE TEMPS RÉEL
// Gestion des WebSocket et événements Supabase
// =====================================================

import { supabase } from '../lib/supabase';

export class RealtimeService {
  static subscriptions = new Map();
  static isInitialized = false;
  static connectionStatus = 'disconnected';
  static listeners = new Map();

  /**
   * Initialiser le service temps réel
   */
  static initialize() {
    if (this.isInitialized) return;

    // Écouter les changements d'état de connexion
    supabase.channel('connection_status')
      .on('presence', { event: 'sync' }, () => {
        this.connectionStatus = 'connected';
        this.notifyListeners('connection', { status: 'connected' });
      })
      .on('presence', { event: 'join' }, () => {
        this.connectionStatus = 'connected';
      })
      .on('presence', { event: 'leave' }, () => {
        this.connectionStatus = 'disconnected';
        this.notifyListeners('connection', { status: 'disconnected' });
      })
      .subscribe();

    this.isInitialized = true;
    console.log('RealtimeService initialized');
  }

  /**
   * Vérifier si le service est connecté
   */
  static isConnected() {
    return this.connectionStatus === 'connected';
  }

  /**
   * S'abonner aux changements d'une table
   */
  static subscribeToTable(table, callback, options = {}) {
    const {
      event = '*', // insert, update, delete, *
      filter = null,
      channelName = null
    } = options;

    const subscriptionKey = channelName || `${table}_${event}_${Date.now()}`;
    
    if (this.subscriptions.has(subscriptionKey)) {
      console.warn(`Subscription ${subscriptionKey} already exists`);
      return this.subscriptions.get(subscriptionKey);
    }

    let channel = supabase.channel(subscriptionKey);

    // Configuration du listener
    const config = {
      event,
      schema: 'public',
      table
    };

    if (filter) {
      config.filter = filter;
    }

    channel = channel.on('postgres_changes', config, (payload) => {
      console.log(`[RealtimeService] ${table} change:`, payload);
      callback(payload);
    });

    const subscription = channel.subscribe((status) => {
      console.log(`[RealtimeService] Subscription ${subscriptionKey} status:`, status);
      
      if (status === 'SUBSCRIBED') {
        this.notifyListeners('subscription', {
          key: subscriptionKey,
          status: 'subscribed'
        });
      }
    });

    this.subscriptions.set(subscriptionKey, {
      channel,
      subscription,
      table,
      callback,
      createdAt: Date.now()
    });

    return subscriptionKey;
  }

  /**
   * S'abonner aux sessions de travail d'un utilisateur
   */
  static subscribeToUserSessions(userId, callback) {
    return this.subscribeToTable(
      'work_sessions',
      callback,
      {
        filter: `user_id=eq.${userId}`,
        channelName: `user_sessions_${userId}`
      }
    );
  }

  /**
   * S'abonner aux notifications d'un utilisateur
   */
  static subscribeToUserNotifications(userId, callback) {
    return this.subscribeToTable(
      'notifications',
      callback,
      {
        filter: `user_id=eq.${userId}`,
        channelName: `user_notifications_${userId}`
      }
    );
  }

  /**
   * S'abonner aux espaces de travail d'une entreprise
   */
  static subscribeToCompanyWorkspaces(companyId, callback) {
    return this.subscribeToTable(
      'workspaces',
      callback,
      {
        filter: `company_id=eq.${companyId}`,
        channelName: `company_workspaces_${companyId}`
      }
    );
  }

  /**
   * S'abonner aux corrections de temps en attente
   */
  static subscribeToTimeCorrections(callback, status = 'pending') {
    return this.subscribeToTable(
      'time_corrections',
      callback,
      {
        filter: `status=eq.${status}`,
        channelName: `time_corrections_${status}`
      }
    );
  }

  /**
   * Se désabonner d'un canal
   */
  static unsubscribe(subscriptionKey) {
    const subscription = this.subscriptions.get(subscriptionKey);
    if (!subscription) {
      console.warn(`Subscription ${subscriptionKey} not found`);
      return false;
    }

    try {
      supabase.removeChannel(subscription.channel);
      this.subscriptions.delete(subscriptionKey);
      
      console.log(`[RealtimeService] Unsubscribed from ${subscriptionKey}`);
      return true;
    } catch (error) {
      console.error(`Error unsubscribing from ${subscriptionKey}:`, error);
      return false;
    }
  }

  /**
   * Se désabonner de tous les canaux
   */
  static unsubscribeAll() {
    const keys = Array.from(this.subscriptions.keys());
    
    keys.forEach(key => {
      this.unsubscribe(key);
    });

    console.log(`[RealtimeService] Unsubscribed from ${keys.length} channels`);
  }

  /**
   * Obtenir toutes les souscriptions actives
   */
  static getActiveSubscriptions() {
    return Array.from(this.subscriptions.entries()).map(([key, sub]) => ({
      key,
      table: sub.table,
      createdAt: sub.createdAt,
      age: Date.now() - sub.createdAt
    }));
  }

  // =====================================================
  // SYSTÈME DE LISTENERS GLOBAUX
  // =====================================================

  /**
   * Ajouter un listener global
   */
  static addEventListener(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    
    this.listeners.get(event).add(callback);
    
    return () => this.removeEventListener(event, callback);
  }

  /**
   * Supprimer un listener global
   */
  static removeEventListener(event, callback) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.delete(callback);
      
      if (eventListeners.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /**
   * Notifier tous les listeners d'un événement
   */
  static notifyListeners(event, data) {
    const eventListeners = this.listeners.get(event);
    if (eventListeners) {
      eventListeners.forEach(callback => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error in listener for event ${event}:`, error);
        }
      });
    }
  }

  // =====================================================
  // PRÉSENCE (Future feature)
  // =====================================================

  /**
   * Rejoindre un canal de présence
   */
  static async joinPresence(channelName, userInfo = {}) {
    try {
      const channel = supabase.channel(channelName, {
        config: {
          presence: {
            key: userInfo.id || 'anonymous'
          }
        }
      });

      channel.on('presence', { event: 'sync' }, () => {
        const newState = channel.presenceState();
        console.log('Presence sync:', newState);
        this.notifyListeners('presence_sync', { channel: channelName, state: newState });
      });

      channel.on('presence', { event: 'join' }, ({ key, newPresences }) => {
        console.log('Presence join:', key, newPresences);
        this.notifyListeners('presence_join', { channel: channelName, key, presences: newPresences });
      });

      channel.on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        console.log('Presence leave:', key, leftPresences);
        this.notifyListeners('presence_leave', { channel: channelName, key, presences: leftPresences });
      });

      await channel.subscribe(async (status) => {
        if (status !== 'SUBSCRIBED') return;

        await channel.track(userInfo);
      });

      this.subscriptions.set(`presence_${channelName}`, {
        channel,
        type: 'presence',
        channelName,
        createdAt: Date.now()
      });

      return `presence_${channelName}`;
    } catch (error) {
      console.error('Error joining presence:', error);
      return null;
    }
  }

  /**
   * Quitter un canal de présence
   */
  static async leavePresence(channelName) {
    const subscriptionKey = `presence_${channelName}`;
    return this.unsubscribe(subscriptionKey);
  }

  // =====================================================
  // BROADCAST (Messaging temps réel)
  // =====================================================

  /**
   * S'abonner aux messages broadcast
   */
  static subscribeToBroadcast(channelName, eventType, callback) {
    const subscriptionKey = `broadcast_${channelName}_${eventType}`;

    if (this.subscriptions.has(subscriptionKey)) {
      return subscriptionKey;
    }

    const channel = supabase.channel(channelName);
    
    channel.on('broadcast', { event: eventType }, (payload) => {
      console.log(`[RealtimeService] Broadcast ${eventType}:`, payload);
      callback(payload);
    });

    channel.subscribe((status) => {
      console.log(`[RealtimeService] Broadcast subscription ${subscriptionKey}:`, status);
    });

    this.subscriptions.set(subscriptionKey, {
      channel,
      type: 'broadcast',
      eventType,
      callback,
      createdAt: Date.now()
    });

    return subscriptionKey;
  }

  /**
   * Envoyer un message broadcast
   */
  static async sendBroadcast(channelName, eventType, payload) {
    try {
      const channel = supabase.channel(channelName);
      
      const result = await channel.send({
        type: 'broadcast',
        event: eventType,
        payload
      });

      return {
        success: true,
        result
      };
    } catch (error) {
      console.error('Error sending broadcast:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // =====================================================
  // NETTOYAGE ET MAINTENANCE
  // =====================================================

  /**
   * Nettoyer toutes les ressources
   */
  static cleanup() {
    this.unsubscribeAll();
    this.listeners.clear();
    this.connectionStatus = 'disconnected';
    this.isInitialized = false;
    
    console.log('[RealtimeService] Cleaned up all resources');
  }

  /**
   * Obtenir les statistiques du service
   */
  static getStats() {
    return {
      isInitialized: this.isInitialized,
      connectionStatus: this.connectionStatus,
      activeSubscriptions: this.subscriptions.size,
      activeListeners: this.listeners.size,
      subscriptions: this.getActiveSubscriptions()
    };
  }

  /**
   * Reconnecter toutes les souscriptions
   */
  static async reconnectAll() {
    console.log('[RealtimeService] Reconnecting all subscriptions...');
    
    // Sauvegarder les souscriptions actuelles
    const currentSubscriptions = new Map(this.subscriptions);
    
    // Nettoyer
    this.cleanup();
    
    // Réinitialiser
    this.initialize();
    
    // Recréer les souscriptions
    for (const [key, sub] of currentSubscriptions) {
      if (sub.type === 'database') {
        // Recréer les souscriptions de base de données
        this.subscribeToTable(sub.table, sub.callback, {
          channelName: key
        });
      }
      // Ajouter d'autres types si nécessaire
    }
    
    console.log('[RealtimeService] Reconnection completed');
  }
}

export default RealtimeService;
