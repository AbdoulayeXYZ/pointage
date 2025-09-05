// =====================================================
// SERVICE GESTION DES UTILISATEURS & AUTHENTIFICATION
// Interface avec Supabase pour la gestion des utilisateurs
// =====================================================

import { supabase } from '../lib/supabase';

export class UserService {
  /**
   * Authentification avec email/mot de passe
   */
  static async signIn(email, password) {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      // Récupérer le profil complet
      const profile = await this.getCurrentProfile();

      return {
        success: true,
        user: data.user,
        session: data.session,
        profile: profile.profile
      };
    } catch (error) {
      console.error('Error signing in:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Déconnexion
   */
  static async signOut() {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;

      return {
        success: true,
        message: 'Déconnexion réussie'
      };
    } catch (error) {
      console.error('Error signing out:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir le profil de l'utilisateur connecté
   */
  static async getCurrentProfile() {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('profiles')
        .select(`
          *,
          company:companies(
            id, name, slug, logo_url, settings,
            subscription_plan, subscription_status
          ),
          department:departments(
            id, name, description, color
          )
        `)
        .eq('id', user.user.id)
        .single();

      if (error) throw error;

      return {
        success: true,
        profile: data
      };
    } catch (error) {
      console.error('Error getting current profile:', error);
      return {
        success: false,
        error: error.message,
        profile: null
      };
    }
  }

  /**
   * Mettre à jour le profil utilisateur
   */
  static async updateProfile(updates) {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error('User not authenticated');

      // Filtrer les champs autorisés pour un utilisateur normal
      const allowedFields = [
        'first_name', 'last_name', 'phone', 'avatar_url', 'settings'
      ];
      
      const filteredUpdates = Object.keys(updates)
        .filter(key => allowedFields.includes(key))
        .reduce((obj, key) => {
          obj[key] = updates[key];
          return obj;
        }, {});

      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...filteredUpdates,
          updated_at: new Date().toISOString()
        })
        .eq('id', user.user.id)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        profile: data,
        message: 'Profil mis à jour avec succès'
      };
    } catch (error) {
      console.error('Error updating profile:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Changer le mot de passe
   */
  static async changePassword(newPassword) {
    try {
      const { data, error } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (error) throw error;

      return {
        success: true,
        message: 'Mot de passe changé avec succès'
      };
    } catch (error) {
      console.error('Error changing password:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Demander une réinitialisation de mot de passe
   */
  static async requestPasswordReset(email) {
    try {
      const { data, error } = await supabase.auth.resetPasswordForEmail(email);

      if (error) throw error;

      return {
        success: true,
        message: 'Email de réinitialisation envoyé'
      };
    } catch (error) {
      console.error('Error requesting password reset:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir tous les utilisateurs de l'entreprise (superviseurs/admins)
   */
  static async getCompanyUsers({ 
    departmentId = null, 
    role = null, 
    isActive = null,
    search = '',
    limit = 50,
    offset = 0 
  } = {}) {
    try {
      let query = supabase
        .from('profiles')
        .select(`
          *,
          department:departments(
            id, name, color
          )
        `)
        .order('last_name', { ascending: true });

      if (departmentId) query = query.eq('department_id', departmentId);
      if (role) query = query.eq('role', role);
      if (isActive !== null) query = query.eq('is_active', isActive);
      
      if (search) {
        query = query.or(`first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%`);
      }

      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        users: data,
        hasMore: data.length === limit
      };
    } catch (error) {
      console.error('Error getting company users:', error);
      return {
        success: false,
        error: error.message,
        users: [],
        hasMore: false
      };
    }
  }

  /**
   * Créer un nouvel utilisateur (admins seulement)
   */
  static async createUser({
    email,
    password,
    firstName,
    lastName,
    role = 'employee',
    departmentId = null,
    employeeId = null,
    phone = null,
    hireDate = null
  }) {
    try {
      // Créer le compte dans Auth
      const { data: authData, error: authError } = await supabase.auth.admin.createUser({
        email,
        password,
        email_confirm: true
      });

      if (authError) throw authError;

      // Obtenir l'ID de l'entreprise actuelle
      const currentProfile = await this.getCurrentProfile();
      if (!currentProfile.success) throw new Error('Cannot get current company');

      // Créer le profil
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .insert({
          id: authData.user.id,
          company_id: currentProfile.profile.company_id,
          department_id: departmentId,
          employee_id: employeeId,
          first_name: firstName,
          last_name: lastName,
          email,
          role,
          phone,
          hire_date: hireDate
        })
        .select(`
          *,
          department:departments(
            id, name, color
          )
        `)
        .single();

      if (profileError) throw profileError;

      return {
        success: true,
        user: profile,
        message: 'Utilisateur créé avec succès'
      };
    } catch (error) {
      console.error('Error creating user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mettre à jour un utilisateur (admins seulement)
   */
  static async updateUser(userId, updates) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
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
        user: data,
        message: 'Utilisateur mis à jour avec succès'
      };
    } catch (error) {
      console.error('Error updating user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Désactiver/Réactiver un utilisateur
   */
  static async toggleUserStatus(userId, isActive) {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          is_active: isActive,
          updated_at: new Date().toISOString()
        })
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      return {
        success: true,
        user: data,
        message: `Utilisateur ${isActive ? 'réactivé' : 'désactivé'} avec succès`
      };
    } catch (error) {
      console.error('Error toggling user status:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Supprimer un utilisateur
   */
  static async deleteUser(userId) {
    try {
      // Supprimer le profil (cascade sur auth via RLS)
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (profileError) throw profileError;

      // Supprimer de Auth
      const { error: authError } = await supabase.auth.admin.deleteUser(userId);
      if (authError) console.warn('Warning: Could not delete from auth:', authError);

      return {
        success: true,
        message: 'Utilisateur supprimé avec succès'
      };
    } catch (error) {
      console.error('Error deleting user:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Import en masse d'utilisateurs
   */
  static async bulkImportUsers(users) {
    try {
      const results = {
        success: [],
        errors: []
      };

      for (const userData of users) {
        const result = await this.createUser(userData);
        
        if (result.success) {
          results.success.push({
            email: userData.email,
            user: result.user
          });
        } else {
          results.errors.push({
            email: userData.email,
            error: result.error
          });
        }
      }

      return {
        success: true,
        results,
        message: `Import terminé: ${results.success.length} succès, ${results.errors.length} erreurs`
      };
    } catch (error) {
      console.error('Error bulk importing users:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir les statistiques des utilisateurs
   */
  static async getUserStats() {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('role, is_active, department_id');

      if (error) throw error;

      const stats = {
        total: data.length,
        active: data.filter(u => u.is_active).length,
        inactive: data.filter(u => !u.is_active).length,
        byRole: {
          employee: data.filter(u => u.role === 'employee').length,
          supervisor: data.filter(u => u.role === 'supervisor').length,
          admin: data.filter(u => u.role === 'admin').length
        },
        byDepartment: {}
      };

      // Grouper par département
      data.forEach(user => {
        if (user.department_id) {
          stats.byDepartment[user.department_id] = 
            (stats.byDepartment[user.department_id] || 0) + 1;
        }
      });

      return {
        success: true,
        stats
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Obtenir l'historique de connexions
   */
  static async getLoginHistory(userId = null, limit = 50) {
    try {
      let query = supabase
        .from('audit_logs')
        .select('*')
        .eq('action', 'user_login')
        .order('created_at', { ascending: false })
        .limit(limit);

      if (userId) {
        query = query.eq('user_id', userId);
      }

      const { data, error } = await query;
      if (error) throw error;

      return {
        success: true,
        history: data
      };
    } catch (error) {
      console.error('Error getting login history:', error);
      return {
        success: false,
        error: error.message,
        history: []
      };
    }
  }

  /**
   * Écouter les changements d'état de l'authentification
   */
  static onAuthStateChange(callback) {
    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (event === 'SIGNED_IN' && session) {
          // Mettre à jour last_login_at
          await supabase
            .from('profiles')
            .update({ last_login_at: new Date().toISOString() })
            .eq('id', session.user.id);
        }
        
        callback(event, session);
      }
    );

    return subscription;
  }

  /**
   * Se désabonner des changements d'authentification
   */
  static unsubscribeAuthChanges(subscription) {
    if (subscription?.subscription) {
      subscription.subscription.unsubscribe();
    }
  }
}

export default UserService;
