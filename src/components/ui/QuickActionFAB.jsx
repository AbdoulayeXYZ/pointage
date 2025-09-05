import React, { useState } from 'react';
import Icon from '../AppIcon';
import Button from './Button';

const QuickActionFAB = ({ 
  user = null,
  currentPath = '',
  onAction = () => {},
  className = ""
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const getQuickActions = () => {
    if (!user) return [];

    const actions = [];

    // Employee actions
    if (user?.role === 'employee') {
      // Always available actions
      actions?.push({
        key: 'qr-scan',
        label: 'Scanner QR',
        icon: 'QrCode',
        color: 'bg-primary text-primary-foreground',
        action: () => onAction('navigate', '/qr-code-scanner')
      });

      // Context-specific actions
      if (currentPath !== '/work-session-management') {
        actions?.push({
          key: 'session-management',
          label: 'Gérer session',
          icon: 'Timer',
          color: 'bg-accent text-accent-foreground',
          action: () => onAction('navigate', '/work-session-management')
        });
      }

      // Emergency action
      actions?.push({
        key: 'emergency',
        label: 'Urgence',
        icon: 'AlertTriangle',
        color: 'bg-error text-error-foreground',
        action: () => onAction('emergency')
      });
    }

    // Supervisor actions
    if (user?.role === 'supervisor') {
      // Quick approval action
      actions?.push({
        key: 'quick-approve',
        label: 'Approbations',
        icon: 'CheckCircle',
        color: 'bg-success text-success-foreground',
        action: () => onAction('navigate', '/time-corrections-approvals'),
        badge: 3 // Could be dynamic
      });

      // Workspace management
      if (currentPath !== '/workspace-management') {
        actions?.push({
          key: 'workspace',
          label: 'Espaces',
          icon: 'Building',
          color: 'bg-secondary text-secondary-foreground',
          action: () => onAction('navigate', '/workspace-management')
        });
      }

      // Quick report
      actions?.push({
        key: 'quick-report',
        label: 'Rapport rapide',
        icon: 'BarChart3',
        color: 'bg-accent text-accent-foreground',
        action: () => onAction('quick-report')
      });
    }

    // Admin actions
    if (user?.role === 'admin') {
      // System status
      actions?.push({
        key: 'system-status',
        label: 'État système',
        icon: 'Activity',
        color: 'bg-primary text-primary-foreground',
        action: () => onAction('system-status')
      });

      // Quick user management
      actions?.push({
        key: 'user-management',
        label: 'Utilisateurs',
        icon: 'Users',
        color: 'bg-secondary text-secondary-foreground',
        action: () => onAction('navigate', '/enterprise-administration')
      });

      // Bulk approvals
      actions?.push({
        key: 'bulk-approve',
        label: 'Approbation groupée',
        icon: 'CheckSquare',
        color: 'bg-success text-success-foreground',
        action: () => onAction('bulk-approve'),
        badge: 5
      });
    }

    return actions?.slice(0, 4); // Limit to 4 actions for better UX
  };

  const quickActions = getQuickActions();

  const handleMainButtonClick = () => {
    if (quickActions?.length === 1) {
      // If only one action, execute it directly
      quickActions?.[0]?.action();
    } else {
      // Otherwise, toggle the expanded state
      setIsExpanded(!isExpanded);
    }
  };

  const handleActionClick = (action) => {
    action?.action();
    setIsExpanded(false);
  };

  if (!user || quickActions?.length === 0) return null;

  return (
    <div className={`fixed bottom-6 right-6 z-200 ${className}`}>
      {/* Expanded Actions */}
      {isExpanded && quickActions?.length > 1 && (
        <div className="absolute bottom-16 right-0 space-y-3 animate-slide-in">
          {quickActions?.map((action, index) => (
            <div
              key={action?.key}
              className="flex items-center space-x-3"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Action Label */}
              <div className="bg-popover border border-border rounded-lg px-3 py-2 shadow-soft-md">
                <span className="text-sm font-medium text-popover-foreground whitespace-nowrap">
                  {action?.label}
                </span>
              </div>
              
              {/* Action Button */}
              <button
                onClick={() => handleActionClick(action)}
                className={`relative w-12 h-12 rounded-full shadow-soft-lg transition-all duration-200 hover:scale-110 hover:shadow-soft-xl ${action?.color}`}
              >
                <Icon name={action?.icon} size={20} />
                {action?.badge && (
                  <span className="absolute -top-1 -right-1 h-5 w-5 bg-error text-error-foreground text-xs rounded-full flex items-center justify-center pulse-gentle">
                    {action?.badge > 9 ? '9+' : action?.badge}
                  </span>
                )}
              </button>
            </div>
          ))}
        </div>
      )}
      {/* Main FAB Button */}
      <button
        onClick={handleMainButtonClick}
        className={`w-14 h-14 rounded-full shadow-soft-lg transition-all duration-200 hover:scale-110 hover:shadow-soft-xl ${
          quickActions?.length === 1 
            ? quickActions?.[0]?.color 
            : isExpanded 
              ? 'bg-muted text-muted-foreground rotate-45' 
              : 'bg-primary text-primary-foreground'
        }`}
      >
        {quickActions?.length === 1 ? (
          <>
            <Icon name={quickActions?.[0]?.icon} size={24} />
            {quickActions?.[0]?.badge && (
              <span className="absolute -top-1 -right-1 h-5 w-5 bg-error text-error-foreground text-xs rounded-full flex items-center justify-center pulse-gentle">
                {quickActions?.[0]?.badge > 9 ? '9+' : quickActions?.[0]?.badge}
              </span>
            )}
          </>
        ) : (
          <Icon name={isExpanded ? "X" : "Plus"} size={24} />
        )}
      </button>
      {/* Backdrop for mobile */}
      {isExpanded && (
        <div 
          className="fixed inset-0 bg-black/20 backdrop-blur-sm -z-10 lg:hidden"
          onClick={() => setIsExpanded(false)}
        />
      )}
    </div>
  );
};

export default QuickActionFAB;