// =====================================================
// CLIENT API UNIFIÉ
// Gestion des requêtes, erreurs et retry automatique
// =====================================================

import { supabase } from '../lib/supabase';

export class APIClient {
  // Configuration par défaut
  static config = {
    retryAttempts: 3,
    retryDelay: 1000, // ms
    timeout: 10000, // ms
    enableLogging: process.env.NODE_ENV === 'development'
  };

  // Cache pour optimiser les requêtes
  static cache = new Map();
  static cacheTimeout = 5 * 60 * 1000; // 5 minutes

  /**
   * Vérifier l'état de santé de la connexion Supabase
   */
  static async healthCheck() {
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('id')
        .limit(1);

      if (error) throw error;

      return {
        success: true,
        message: 'Database connection healthy',
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      console.error('Health check failed:', error);
      return {
        success: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Exécuter une requête avec retry automatique
   */
  static async executeWithRetry(operation, maxRetries = this.config.retryAttempts) {
    let lastError;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        this.log(`Attempting operation (${attempt}/${maxRetries})`);
        
        const result = await this.withTimeout(operation(), this.config.timeout);
        
        this.log('Operation successful');
        return result;
      } catch (error) {
        lastError = error;
        this.log(`Attempt ${attempt} failed:`, error.message);
        
        if (attempt < maxRetries && this.isRetryableError(error)) {
          const delay = this.config.retryDelay * attempt;
          this.log(`Retrying in ${delay}ms...`);
          await this.sleep(delay);
        } else {
          break;
        }
      }
    }
    
    throw lastError;
  }

  /**
   * Wrapper avec timeout
   */
  static withTimeout(promise, timeoutMs) {
    return Promise.race([
      promise,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout')), timeoutMs)
      )
    ]);
  }

  /**
   * Vérifier si l'erreur est retryable
   */
  static isRetryableError(error) {
    // Erreurs réseau temporaires
    if (error.message.includes('fetch')) return true;
    if (error.message.includes('timeout')) return true;
    if (error.message.includes('network')) return true;
    
    // Erreurs serveur temporaires (5xx)
    if (error.code >= 500 && error.code < 600) return true;
    
    // Erreurs de connexion Supabase
    if (error.message.includes('connection')) return true;
    
    return false;
  }

  /**
   * Utilitaire de sommeil
   */
  static sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Logger conditionnel
   */
  static log(message, ...args) {
    if (this.config.enableLogging) {
      console.log(`[APIClient] ${message}`, ...args);
    }
  }

  // =====================================================
  // MÉTHODES DE CACHE
  // =====================================================

  /**
   * Obtenir une valeur du cache
   */
  static getCached(key) {
    const cached = this.cache.get(key);
    if (!cached) return null;

    if (Date.now() - cached.timestamp > this.cacheTimeout) {
      this.cache.delete(key);
      return null;
    }

    return cached.data;
  }

  /**
   * Mettre en cache une valeur
   */
  static setCached(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }

  /**
   * Vider le cache
   */
  static clearCache() {
    this.cache.clear();
    this.log('Cache cleared');
  }

  /**
   * Exécuter une requête avec mise en cache
   */
  static async executeWithCache(key, operation, forceRefresh = false) {
    if (!forceRefresh) {
      const cached = this.getCached(key);
      if (cached) {
        this.log(`Cache hit for key: ${key}`);
        return cached;
      }
    }

    this.log(`Cache miss for key: ${key}, executing operation`);
    const result = await this.executeWithRetry(operation);
    this.setCached(key, result);
    
    return result;
  }

  // =====================================================
  // MÉTHODES HELPER SUPABASE
  // =====================================================

  /**
   * Exécuter une requête SELECT avec gestion d'erreurs
   */
  static async select(table, options = {}) {
    const {
      select = '*',
      filters = [],
      orderBy = null,
      limit = null,
      offset = null,
      single = false
    } = options;

    return this.executeWithRetry(async () => {
      let query = supabase.from(table).select(select);

      // Appliquer les filtres
      filters.forEach(filter => {
        const { column, operator, value } = filter;
        query = query.filter(column, operator, value);
      });

      // Tri
      if (orderBy) {
        query = query.order(orderBy.column, { ascending: orderBy.ascending });
      }

      // Pagination
      if (limit) {
        query = query.limit(limit);
      }
      if (offset) {
        query = query.range(offset, offset + (limit || 50) - 1);
      }

      // Single row
      if (single) {
        query = query.single();
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        data,
        count: Array.isArray(data) ? data.length : (data ? 1 : 0)
      };
    });
  }

  /**
   * Exécuter une requête INSERT
   */
  static async insert(table, data, options = {}) {
    const { select = '*', single = true } = options;

    return this.executeWithRetry(async () => {
      let query = supabase.from(table).insert(data);

      if (select) {
        query = query.select(select);
      }
      
      if (single && !Array.isArray(data)) {
        query = query.single();
      }

      const { data: result, error } = await query;
      if (error) throw error;

      return {
        success: true,
        data: result,
        message: 'Record created successfully'
      };
    });
  }

  /**
   * Exécuter une requête UPDATE
   */
  static async update(table, updates, filters, options = {}) {
    const { select = '*', single = false } = options;

    return this.executeWithRetry(async () => {
      let query = supabase.from(table).update(updates);

      // Appliquer les filtres
      filters.forEach(filter => {
        const { column, operator, value } = filter;
        query = query.filter(column, operator, value);
      });

      if (select) {
        query = query.select(select);
      }

      if (single) {
        query = query.single();
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        data,
        message: 'Record updated successfully'
      };
    });
  }

  /**
   * Exécuter une requête DELETE
   */
  static async delete(table, filters, options = {}) {
    const { select = null } = options;

    return this.executeWithRetry(async () => {
      let query = supabase.from(table).delete();

      // Appliquer les filtres
      filters.forEach(filter => {
        const { column, operator, value } = filter;
        query = query.filter(column, operator, value);
      });

      if (select) {
        query = query.select(select);
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        data,
        message: 'Record deleted successfully'
      };
    });
  }

  /**
   * Exécuter une fonction RPC
   */
  static async rpc(functionName, params = {}, options = {}) {
    const { single = false } = options;

    return this.executeWithRetry(async () => {
      let query = supabase.rpc(functionName, params);

      if (single) {
        query = query.single();
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        data
      };
    });
  }

  // =====================================================
  // MÉTHODES DE BATCH
  // =====================================================

  /**
   * Exécuter plusieurs opérations en parallèle
   */
  static async batch(operations) {
    try {
      const results = await Promise.allSettled(
        operations.map(op => this.executeWithRetry(op))
      );

      const successful = [];
      const failed = [];

      results.forEach((result, index) => {
        if (result.status === 'fulfilled') {
          successful.push({ index, data: result.value });
        } else {
          failed.push({ index, error: result.reason });
        }
      });

      return {
        success: true,
        results: {
          successful,
          failed,
          total: operations.length,
          successCount: successful.length,
          failureCount: failed.length
        }
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Exécuter des opérations en séquence avec limite
   */
  static async batchSequential(operations, batchSize = 5) {
    const results = [];
    
    for (let i = 0; i < operations.length; i += batchSize) {
      const batch = operations.slice(i, i + batchSize);
      const batchResults = await this.batch(batch);
      results.push(batchResults);
      
      // Petite pause entre les batches
      if (i + batchSize < operations.length) {
        await this.sleep(100);
      }
    }

    return {
      success: true,
      batches: results,
      totalOperations: operations.length
    };
  }

  // =====================================================
  // MÉTHODES DE MONITORING
  // =====================================================

  /**
   * Obtenir les métriques de performance
   */
  static getMetrics() {
    return {
      cacheSize: this.cache.size,
      cacheHitRate: this.calculateCacheHitRate(),
      config: { ...this.config }
    };
  }

  /**
   * Calculer le taux de succès du cache (simplified)
   */
  static calculateCacheHitRate() {
    // Implémentation simplifiée - dans une vraie app,
    // on trackrait les hits/miss
    return this.cache.size > 0 ? 0.8 : 0;
  }

  /**
   * Réinitialiser les métriques
   */
  static resetMetrics() {
    this.clearCache();
    this.log('Metrics reset');
  }
}

export default APIClient;
