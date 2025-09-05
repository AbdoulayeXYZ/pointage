// =====================================================
// INDEX PRINCIPAL DES SERVICES BACKEND
// Exportation centralisée de tous les services API
// =====================================================

// Services principaux
import { WorkSessionService } from './workSessionService';
import { UserService } from './userService';
import { WorkspaceService } from './workspaceService';
import { NotificationService } from './notificationService';

// Service utilitaires
import { APIClient } from './apiClient';
import { RealtimeService } from './realtimeService';
import { StorageService } from './storageService';

// =====================================================
// CLASSE PRINCIPALE API
// Point d'entrée unifié pour toutes les APIs
// =====================================================

export class API {
  // Services principaux
  static WorkSession = WorkSessionService;
  static User = UserService;
  static Workspace = WorkspaceService;
  static Notification = NotificationService;
  
  // Services utilitaires
  static Client = APIClient;
  static Realtime = RealtimeService;
  static Storage = StorageService;

  /**
   * Initialiser tous les services
   */
  static async initialize() {
    try {
      // Vérifier la connexion Supabase
      await APIClient.healthCheck();
      
      // Initialiser les services temps réel si nécessaire
      RealtimeService.initialize();
      
      console.log('✅ API Services initialized successfully');
      
      return {
        success: true,
        message: 'All services initialized'
      };
    } catch (error) {
      console.error('❌ Error initializing API services:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Nettoyer toutes les connexions
   */
  static cleanup() {
    try {
      // Nettoyer les abonnements temps réel
      RealtimeService.cleanup();
      
      console.log('✅ API Services cleaned up');
    } catch (error) {
      console.error('❌ Error cleaning up services:', error);
    }
  }

  /**
   * Obtenir le statut de tous les services
   */
  static async getServicesStatus() {
    const status = {
      database: false,
      auth: false,
      realtime: false,
      storage: false,
      lastCheck: new Date().toISOString()
    };

    try {
      // Vérifier la base de données
      const healthCheck = await APIClient.healthCheck();
      status.database = healthCheck.success;

      // Vérifier l'authentification
      const authCheck = await UserService.getCurrentProfile();
      status.auth = authCheck.success;

      // Vérifier le temps réel
      status.realtime = RealtimeService.isConnected();

      // Vérifier le stockage
      status.storage = await StorageService.isAvailable();

      return {
        success: true,
        status
      };
    } catch (error) {
      return {
        success: false,
        error: error.message,
        status
      };
    }
  }
}

// =====================================================
// EXPORTS INDIVIDUELS POUR RÉTROCOMPATIBILITÉ
// =====================================================

export { WorkSessionService };
export { UserService };
export { WorkspaceService };  
export { NotificationService };

// Services utilitaires (à créer)
export { APIClient } from './apiClient';
export { RealtimeService } from './realtimeService';
export { StorageService } from './storageService';

// Export par défaut
export default API;
