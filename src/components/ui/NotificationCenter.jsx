import React, { useState, useRef, useEffect } from 'react';
import Icon from '../AppIcon';
import Button from './Button';

const NotificationCenter = ({ 
  notifications = [],
  onNotificationClick = () => {},
  onMarkAsRead = () => {},
  onMarkAllAsRead = () => {},
  onClearAll = () => {},
  className = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'unread', 'read'
  const dropdownRef = useRef(null);

  const unreadCount = notifications?.filter(n => !n?.read)?.length;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef?.current && !dropdownRef?.current?.contains(event?.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'approval':
        return { icon: 'CheckCircle', color: 'text-success' };
      case 'warning':
        return { icon: 'AlertTriangle', color: 'text-warning' };
      case 'error':
        return { icon: 'XCircle', color: 'text-error' };
      case 'info':
        return { icon: 'Info', color: 'text-primary' };
      case 'time':
        return { icon: 'Clock', color: 'text-accent' };
      case 'user':
        return { icon: 'User', color: 'text-secondary' };
      default:
        return { icon: 'Bell', color: 'text-muted-foreground' };
    }
  };

  const getFilteredNotifications = () => {
    switch (filter) {
      case 'unread':
        return notifications?.filter(n => !n?.read);
      case 'read':
        return notifications?.filter(n => n?.read);
      default:
        return notifications;
    }
  };

  const filteredNotifications = getFilteredNotifications();

  const handleNotificationClick = (notification) => {
    if (!notification?.read) {
      onMarkAsRead(notification?.id);
    }
    onNotificationClick(notification);
  };

  const formatTime = (timestamp) => {
    const now = new Date();
    const notificationTime = new Date(timestamp);
    const diffInMinutes = Math.floor((now - notificationTime) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'À l\'instant';
    if (diffInMinutes < 60) return `Il y a ${diffInMinutes}min`;
    if (diffInMinutes < 1440) return `Il y a ${Math.floor(diffInMinutes / 60)}h`;
    return `Il y a ${Math.floor(diffInMinutes / 1440)}j`;
  };

  return (
    <div className={`relative ${className}`} ref={dropdownRef}>
      {/* Notification Bell */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="relative transition-micro hover-lift"
      >
        <Icon name="Bell" size={20} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 h-5 w-5 bg-error text-error-foreground text-xs rounded-full flex items-center justify-center pulse-gentle">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </Button>
      {/* Notification Dropdown */}
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-96 bg-popover border border-border rounded-lg shadow-soft-lg z-300 animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border">
            <div className="flex items-center space-x-2">
              <h3 className="font-semibold text-popover-foreground">Notifications</h3>
              {unreadCount > 0 && (
                <span className="bg-primary text-primary-foreground text-xs px-2 py-1 rounded-full">
                  {unreadCount}
                </span>
              )}
            </div>
            
            <div className="flex items-center space-x-1">
              {unreadCount > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onMarkAllAsRead}
                  className="text-xs"
                >
                  Tout marquer lu
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsOpen(false)}
                className="h-8 w-8"
              >
                <Icon name="X" size={16} />
              </Button>
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="flex border-b border-border">
            {[
              { key: 'all', label: 'Toutes', count: notifications?.length },
              { key: 'unread', label: 'Non lues', count: unreadCount },
              { key: 'read', label: 'Lues', count: notifications?.length - unreadCount }
            ]?.map((tab) => (
              <button
                key={tab?.key}
                onClick={() => setFilter(tab?.key)}
                className={`flex-1 px-4 py-2 text-sm font-medium transition-micro ${
                  filter === tab?.key
                    ? 'text-primary border-b-2 border-primary bg-primary/5' :'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                {tab?.label} ({tab?.count})
              </button>
            ))}
          </div>

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {filteredNotifications?.length === 0 ? (
              <div className="p-8 text-center">
                <Icon name="Bell" size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground">
                  {filter === 'unread' ? 'Aucune notification non lue' : 
                   filter === 'read' ? 'Aucune notification lue' : 
                   'Aucune notification'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filteredNotifications?.map((notification) => {
                  const iconConfig = getNotificationIcon(notification?.type);
                  
                  return (
                    <div
                      key={notification?.id}
                      onClick={() => handleNotificationClick(notification)}
                      className={`p-4 cursor-pointer transition-micro hover:bg-muted ${
                        !notification?.read ? 'bg-primary/5 border-l-4 border-l-primary' : ''
                      }`}
                    >
                      <div className="flex items-start space-x-3">
                        {/* Icon */}
                        <div className={`w-8 h-8 rounded-full bg-muted flex items-center justify-center flex-shrink-0 ${
                          !notification?.read ? 'bg-primary/10' : ''
                        }`}>
                          <Icon name={iconConfig?.icon} size={16} className={iconConfig?.color} />
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between">
                            <h4 className={`text-sm font-medium ${
                              !notification?.read ? 'text-foreground' : 'text-muted-foreground'
                            }`}>
                              {notification?.title}
                            </h4>
                            <div className="flex items-center space-x-2 ml-2">
                              <span className="text-xs text-muted-foreground whitespace-nowrap">
                                {formatTime(notification?.timestamp)}
                              </span>
                              {!notification?.read && (
                                <div className="w-2 h-2 bg-primary rounded-full" />
                              )}
                            </div>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                            {notification?.message}
                          </p>

                          {/* Action Buttons for Approval Notifications */}
                          {notification?.type === 'approval' && notification?.actions && (
                            <div className="flex items-center space-x-2 mt-3">
                              {notification?.actions?.map((action, index) => (
                                <Button
                                  key={index}
                                  variant={action?.type === 'approve' ? 'default' : 'outline'}
                                  size="sm"
                                  onClick={(e) => {
                                    e?.stopPropagation();
                                    action?.onClick(notification);
                                  }}
                                  className="text-xs"
                                >
                                  {action?.label}
                                </Button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications?.length > 0 && (
            <div className="p-3 border-t border-border bg-muted/30">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClearAll}
                  className="text-xs text-muted-foreground hover:text-destructive"
                >
                  <Icon name="Trash2" size={14} className="mr-1" />
                  Effacer tout
                </Button>
                
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-xs"
                >
                  Voir toutes les notifications
                  <Icon name="ExternalLink" size={14} className="ml-1" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;