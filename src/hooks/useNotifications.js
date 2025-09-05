import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export const useNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const { profile } = useAuth();

  const fetchNotifications = async () => {
    if (!profile?.id) return;
    
    try {
      setLoading(true);
      
      // Récupérer les notifications pour l'utilisateur
      const { data: notificationsData, error: notificationsError } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(20);

      if (notificationsError) throw notificationsError;

      // Transformer les données pour le format attendu
      const transformedNotifications = (notificationsData || []).map(notif => ({
        id: notif.id,
        type: notif.type,
        title: notif.title,
        message: notif.message,
        timestamp: notif.created_at,
        read: notif.read,
        metadata: notif.metadata || {},
        actions: generateNotificationActions(notif)
      }));

      setNotifications(transformedNotifications);
    } catch (err) {
      console.error('Error fetching notifications:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const generateNotificationActions = (notification) => {
    const actions = [];
    
    if (notification.type === 'overtime_approval_request') {
      actions.push(
        {
          label: 'Approuver',
          type: 'approve',
          onClick: (notif) => handleApprovalAction('approve', notif)
        },
        {
          label: 'Refuser',
          type: 'reject',
          onClick: (notif) => handleApprovalAction('reject', notif)
        }
      );
    }
    
    return actions;
  };

  const handleApprovalAction = async (action, notification) => {
    try {
      // Logique pour gérer l'approbation/refus
      console.log(`${action} notification:`, notification);
      
      // Marquer la notification comme lue
      await markAsRead(notification.id);
      
      // Refetch pour mettre à jour la liste
      fetchNotifications();
    } catch (err) {
      console.error('Error handling approval action:', err);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('id', notificationId);

      if (error) throw error;
      
      // Mettre à jour localement
      setNotifications(prev => 
        prev.map(notif => 
          notif.id === notificationId 
            ? { ...notif, read: true }
            : notif
        )
      );
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .update({ read: true })
        .eq('user_id', profile.id)
        .eq('read', false);

      if (error) throw error;
      
      // Mettre à jour localement
      setNotifications(prev => 
        prev.map(notif => ({ ...notif, read: true }))
      );
    } catch (err) {
      console.error('Error marking all notifications as read:', err);
    }
  };

  // Clear all notifications
  const clearAll = async () => {
    try {
      const { error } = await supabase
        .from('notifications')
        .delete()
        .eq('user_id', profile.id);

      if (error) throw error;
      
      // Clear locally
      setNotifications([]);
    } catch (err) {
      console.error('Error clearing all notifications:', err);
    }
  };

  // Function to show notifications (for other hooks to use)
  const showNotification = (notification) => {
    // For now, just log it. In a real app, you might want to show a toast or add to the notifications list
    console.log('Notification:', notification);
    
    // You could also add it to the local state if you want to show it immediately
    // setNotifications(prev => [{
    //   id: Date.now(),
    //   type: notification.type || 'info',
    //   title: notification.title,
    //   message: notification.message,
    //   timestamp: new Date().toISOString(),
    //   read: false
    // }, ...prev]);
  };

  useEffect(() => {
    fetchNotifications();
  }, [profile?.id]);

  return {
    notifications,
    loading,
    error,
    refetch: fetchNotifications,
    markAsRead,
    markAllAsRead,
    clearAll,
    showNotification
  };
};
