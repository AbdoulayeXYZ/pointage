// =====================================================
// SERVICE DE STOCKAGE
// Gestion des fichiers et du stockage Supabase
// =====================================================

import { supabase } from '../lib/supabase';

export class StorageService {
  static buckets = {
    AVATARS: 'avatars',
    QR_CODES: 'qr-codes',
    DOCUMENTS: 'documents',
    EXPORTS: 'exports'
  };

  /**
   * Vérifier la disponibilité du service de stockage
   */
  static async isAvailable() {
    try {
      const { data, error } = await supabase.storage.listBuckets();
      return !error;
    } catch (error) {
      console.error('Storage service unavailable:', error);
      return false;
    }
  }

  /**
   * Initialiser les buckets nécessaires
   */
  static async initializeBuckets() {
    try {
      const results = [];
      
      for (const [key, bucketName] of Object.entries(this.buckets)) {
        const result = await this.createBucketIfNotExists(bucketName);
        results.push({ bucket: key, name: bucketName, ...result });
      }

      return {
        success: true,
        results,
        message: 'Buckets initialized successfully'
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Créer un bucket s'il n'existe pas
   */
  static async createBucketIfNotExists(bucketName, options = {}) {
    try {
      // Vérifier si le bucket existe
      const { data: buckets } = await supabase.storage.listBuckets();
      const bucketExists = buckets?.some(bucket => bucket.name === bucketName);

      if (bucketExists) {
        return {
          success: true,
          existed: true,
          message: `Bucket ${bucketName} already exists`
        };
      }

      // Créer le bucket
      const { data, error } = await supabase.storage.createBucket(bucketName, {
        public: options.public || false,
        ...options
      });

      if (error) throw error;

      return {
        success: true,
        existed: false,
        bucket: data,
        message: `Bucket ${bucketName} created successfully`
      };
    } catch (error) {
      console.error(`Error creating bucket ${bucketName}:`, error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // =====================================================
  // GESTION DES FICHIERS
  // =====================================================

  /**
   * Uploader un fichier
   */
  static async uploadFile(bucketName, filePath, file, options = {}) {
    try {
      const {
        upsert = false,
        contentType = null,
        metadata = {}
      } = options;

      const uploadOptions = {
        upsert,
        metadata
      };

      if (contentType) {
        uploadOptions.contentType = contentType;
      }

      const { data, error } = await supabase.storage
        .from(bucketName)
        .upload(filePath, file, uploadOptions);

      if (error) throw error;

      // Obtenir l'URL publique si le bucket est public
      const publicUrl = this.getPublicUrl(bucketName, data.path);

      return {
        success: true,
        data: {
          ...data,
          publicUrl
        },
        message: 'File uploaded successfully'
      };
    } catch (error) {
      console.error('Error uploading file:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Télécharger un fichier
   */
  static async downloadFile(bucketName, filePath) {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .download(filePath);

      if (error) throw error;

      return {
        success: true,
        data,
        blob: data
      };
    } catch (error) {
      console.error('Error downloading file:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer un fichier
   */
  static async deleteFile(bucketName, filePath) {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .remove([filePath]);

      if (error) throw error;

      return {
        success: true,
        data,
        message: 'File deleted successfully'
      };
    } catch (error) {
      console.error('Error deleting file:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer plusieurs fichiers
   */
  static async deleteFiles(bucketName, filePaths) {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .remove(filePaths);

      if (error) throw error;

      return {
        success: true,
        data,
        deletedCount: data.length,
        message: `${data.length} files deleted successfully`
      };
    } catch (error) {
      console.error('Error deleting files:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Lister les fichiers d'un dossier
   */
  static async listFiles(bucketName, folderPath = '', options = {}) {
    try {
      const {
        limit = 100,
        offset = 0,
        sortBy = 'name'
      } = options;

      const { data, error } = await supabase.storage
        .from(bucketName)
        .list(folderPath, {
          limit,
          offset,
          sortBy: { column: sortBy, order: 'asc' }
        });

      if (error) throw error;

      // Enrichir avec les URLs publiques si nécessaire
      const enrichedData = data.map(file => ({
        ...file,
        publicUrl: this.getPublicUrl(bucketName, `${folderPath}/${file.name}`)
      }));

      return {
        success: true,
        data: enrichedData,
        count: data.length
      };
    } catch (error) {
      console.error('Error listing files:', error);
      return {
        success: false,
        error: error.message,
        data: []
      };
    }
  }

  /**
   * Obtenir l'URL publique d'un fichier
   */
  static getPublicUrl(bucketName, filePath) {
    const { data } = supabase.storage
      .from(bucketName)
      .getPublicUrl(filePath);

    return data.publicUrl;
  }

  /**
   * Créer une URL signée pour accès temporaire
   */
  static async createSignedUrl(bucketName, filePath, expiresIn = 3600) {
    try {
      const { data, error } = await supabase.storage
        .from(bucketName)
        .createSignedUrl(filePath, expiresIn);

      if (error) throw error;

      return {
        success: true,
        signedUrl: data.signedUrl,
        expiresAt: new Date(Date.now() + expiresIn * 1000)
      };
    } catch (error) {
      console.error('Error creating signed URL:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // =====================================================
  // MÉTHODES SPÉCIALISÉES
  // =====================================================

  /**
   * Uploader un avatar utilisateur
   */
  static async uploadAvatar(userId, file) {
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${userId}.${fileExt}`;
      const filePath = `users/${fileName}`;

      const result = await this.uploadFile(
        this.buckets.AVATARS,
        filePath,
        file,
        {
          upsert: true,
          contentType: file.type
        }
      );

      if (result.success) {
        // Mettre à jour le profil utilisateur
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ avatar_url: result.data.publicUrl })
          .eq('id', userId);

        if (updateError) {
          console.warn('Could not update profile avatar URL:', updateError);
        }
      }

      return result;
    } catch (error) {
      console.error('Error uploading avatar:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Générer et stocker un QR code
   */
  static async storeQRCode(workspaceId, qrCodeBlob) {
    try {
      const filePath = `workspaces/${workspaceId}.png`;

      const result = await this.uploadFile(
        this.buckets.QR_CODES,
        filePath,
        qrCodeBlob,
        {
          upsert: true,
          contentType: 'image/png'
        }
      );

      if (result.success) {
        // Mettre à jour l'espace de travail avec l'URL du QR code
        const { error: updateError } = await supabase
          .from('workspaces')
          .update({ qr_code_url: result.data.publicUrl })
          .eq('id', workspaceId);

        if (updateError) {
          console.warn('Could not update workspace QR code URL:', updateError);
        }
      }

      return result;
    } catch (error) {
      console.error('Error storing QR code:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Stocker un document/export
   */
  static async storeDocument(fileName, fileBlob, metadata = {}) {
    try {
      const timestamp = new Date().toISOString().split('T')[0];
      const filePath = `exports/${timestamp}/${fileName}`;

      return await this.uploadFile(
        this.buckets.DOCUMENTS,
        filePath,
        fileBlob,
        {
          upsert: false,
          metadata: {
            ...metadata,
            uploadedAt: new Date().toISOString()
          }
        }
      );
    } catch (error) {
      console.error('Error storing document:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Nettoyer les fichiers expirés
   */
  static async cleanupExpiredFiles(bucketName, folderPath = '', maxAge = 30 * 24 * 60 * 60 * 1000) {
    try {
      const { data: files } = await this.listFiles(bucketName, folderPath);
      
      if (!files) return { success: true, deletedCount: 0 };

      const now = Date.now();
      const expiredFiles = files.filter(file => {
        const fileAge = now - new Date(file.created_at).getTime();
        return fileAge > maxAge;
      });

      if (expiredFiles.length === 0) {
        return {
          success: true,
          deletedCount: 0,
          message: 'No expired files found'
        };
      }

      const filePaths = expiredFiles.map(file => 
        folderPath ? `${folderPath}/${file.name}` : file.name
      );

      const result = await this.deleteFiles(bucketName, filePaths);

      return {
        ...result,
        expiredFiles: expiredFiles.length
      };
    } catch (error) {
      console.error('Error cleaning up expired files:', error);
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
   * Obtenir les informations d'un fichier
   */
  static async getFileInfo(bucketName, filePath) {
    try {
      // Supabase ne fournit pas directement les métadonnées
      // On peut les obtenir via une requête HEAD
      const response = await fetch(this.getPublicUrl(bucketName, filePath), {
        method: 'HEAD'
      });

      if (!response.ok) {
        throw new Error(`File not found: ${response.status}`);
      }

      return {
        success: true,
        info: {
          size: parseInt(response.headers.get('content-length') || '0'),
          type: response.headers.get('content-type'),
          lastModified: response.headers.get('last-modified'),
          etag: response.headers.get('etag')
        }
      };
    } catch (error) {
      console.error('Error getting file info:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Valider un fichier avant upload
   */
  static validateFile(file, options = {}) {
    const {
      maxSize = 10 * 1024 * 1024, // 10MB par défaut
      allowedTypes = [],
      maxDimensions = null // { width: 1920, height: 1080 }
    } = options;

    const errors = [];

    // Vérifier la taille
    if (file.size > maxSize) {
      errors.push(`File too large: ${(file.size / 1024 / 1024).toFixed(2)}MB > ${(maxSize / 1024 / 1024).toFixed(2)}MB`);
    }

    // Vérifier le type
    if (allowedTypes.length > 0 && !allowedTypes.includes(file.type)) {
      errors.push(`File type not allowed: ${file.type}`);
    }

    // Pour les images, vérifier les dimensions (nécessite une promesse)
    if (maxDimensions && file.type.startsWith('image/')) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          if (img.width > maxDimensions.width || img.height > maxDimensions.height) {
            errors.push(`Image dimensions too large: ${img.width}x${img.height} > ${maxDimensions.width}x${maxDimensions.height}`);
          }
          resolve({
            valid: errors.length === 0,
            errors,
            dimensions: { width: img.width, height: img.height }
          });
        };
        img.onerror = () => {
          errors.push('Invalid image file');
          resolve({ valid: false, errors });
        };
        img.src = URL.createObjectURL(file);
      });
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Obtenir les statistiques de stockage
   */
  static async getStorageStats() {
    try {
      const stats = {};

      for (const [key, bucketName] of Object.entries(this.buckets)) {
        try {
          const { data: files } = await this.listFiles(bucketName, '', { limit: 1000 });
          
          stats[key] = {
            bucket: bucketName,
            fileCount: files ? files.length : 0,
            totalSize: files ? files.reduce((sum, file) => sum + (file.metadata?.size || 0), 0) : 0
          };
        } catch (error) {
          stats[key] = {
            bucket: bucketName,
            error: error.message
          };
        }
      }

      return {
        success: true,
        stats
      };
    } catch (error) {
      return {
        success: false,
        error: error.message
      };
    }
  }
}

export default StorageService;
