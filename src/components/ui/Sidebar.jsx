import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Icon from '../AppIcon';
import Button from './Button';

const Sidebar = ({ 
  user = null, 
  isCollapsed = false, 
  onToggleCollapse = () => {},
  className = ""
}) => {
  const location = useLocation();
  const [expandedSections, setExpandedSections] = useState({});

  const toggleSection = (sectionKey) => {
    if (isCollapsed) return;
    setExpandedSections(prev => ({
      ...prev,
      [sectionKey]: !prev?.[sectionKey]
    }));
  };

  const getNavigationItems = () => {
    if (!user) return [];

    const baseItems = [
      {
        key: 'dashboard',
        label: 'Tableau de bord',
        icon: 'LayoutDashboard',
        path: user?.role === 'employee' ? '/employee-dashboard' : '/supervisor-dashboard',
        badge: null
      }
    ];

    if (user?.role === 'employee') {
      return [
        ...baseItems,
        {
          key: 'time-tracking',
          label: 'Suivi du temps',
          icon: 'Clock',
          children: [
            { label: 'Scanner QR', path: '/qr-code-scanner', icon: 'QrCode' },
            { label: 'Gestion des sessions', path: '/work-session-management', icon: 'Timer' },
            { label: 'Historique', path: '/time-history-analytics', icon: 'History' }
          ]
        }
      ];
    }

    if (user?.role === 'supervisor') {
      return [
        ...baseItems,
        {
          key: 'time-management',
          label: 'Gestion du temps',
          icon: 'Clock',
          children: [
            { label: 'Corrections & Approbations', path: '/time-corrections-approvals', icon: 'CheckCircle', badge: 3 },
            { label: 'Historique équipe', path: '/time-history-analytics', icon: 'History' }
          ]
        },
        {
          key: 'workspace',
          label: 'Espaces de travail',
          icon: 'Building',
          path: '/workspace-management'
        },
        {
          key: 'reports',
          label: 'Rapports',
          icon: 'BarChart3',
          path: '/reporting-analytics'
        }
      ];
    }

    if (user?.role === 'admin') {
      return [
        ...baseItems,
        {
          key: 'time-management',
          label: 'Gestion du temps',
          icon: 'Clock',
          children: [
            { label: 'Corrections & Approbations', path: '/time-corrections-approvals', icon: 'CheckCircle', badge: 5 },
            { label: 'Historique global', path: '/time-history-analytics', icon: 'History' }
          ]
        },
        {
          key: 'workspace',
          label: 'Espaces de travail',
          icon: 'Building',
          path: '/workspace-management'
        },
        {
          key: 'reports',
          label: 'Rapports & Analytics',
          icon: 'BarChart3',
          path: '/reporting-analytics'
        },
        {
          key: 'administration',
          label: 'Administration',
          icon: 'Settings',
          children: [
            { label: 'Gestion entreprise', path: '/enterprise-administration', icon: 'Building2', badge: 2 },
            { label: 'Départements', path: '/department-management', icon: 'Building' }
          ]
        }
      ];
    }

    return baseItems;
  };

  const navigationItems = getNavigationItems();

  const isActivePath = (path) => {
    return location?.pathname === path;
  };

  const isActiveSection = (item) => {
    if (item?.path) return isActivePath(item?.path);
    if (item?.children) {
      return item?.children?.some(child => isActivePath(child?.path));
    }
    return false;
  };

  const renderNavigationItem = (item) => {
    const hasChildren = item?.children && item?.children?.length > 0;
    const isExpanded = expandedSections?.[item?.key];
    const isActive = isActiveSection(item);

    if (hasChildren) {
      return (
        <div key={item?.key} className="space-y-1">
          <button
            onClick={() => toggleSection(item?.key)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-micro hover-lift group ${
              isActive
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <div className="flex items-center space-x-3">
              <Icon name={item?.icon} size={18} />
              {!isCollapsed && (
                <>
                  <span>{item?.label}</span>
                  {item?.badge && (
                    <span className="ml-auto bg-error text-error-foreground text-xs px-2 py-0.5 rounded-full pulse-gentle">
                      {item?.badge}
                    </span>
                  )}
                </>
              )}
            </div>
            {!isCollapsed && (
              <Icon 
                name="ChevronDown" 
                size={16} 
                className={`transition-transform ${isExpanded ? 'rotate-180' : ''}`}
              />
            )}
          </button>
          {!isCollapsed && isExpanded && (
            <div className="ml-6 space-y-1 animate-slide-in">
              {item?.children?.map((child) => (
                <Link
                  key={child?.path}
                  to={child?.path}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-micro hover-lift ${
                    isActivePath(child?.path)
                      ? 'bg-accent text-accent-foreground font-medium'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    <Icon name={child?.icon} size={16} />
                    <span>{child?.label}</span>
                  </div>
                  {child?.badge && (
                    <span className="bg-error text-error-foreground text-xs px-2 py-0.5 rounded-full pulse-gentle">
                      {child?.badge}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </div>
      );
    }

    return (
      <Link
        key={item?.key}
        to={item?.path}
        className={`flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium transition-micro hover-lift group ${
          isActive
            ? 'bg-primary text-primary-foreground'
            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
        }`}
      >
        <div className="flex items-center space-x-3">
          <Icon name={item?.icon} size={18} />
          {!isCollapsed && <span>{item?.label}</span>}
        </div>
        {!isCollapsed && item?.badge && (
          <span className="bg-error text-error-foreground text-xs px-2 py-0.5 rounded-full pulse-gentle">
            {item?.badge}
          </span>
        )}
      </Link>
    );
  };

  if (!user) return null;

  return (
    <aside 
      className={`fixed left-0 top-16 bottom-0 z-60 bg-card border-r border-border shadow-soft transition-all duration-300 ${
        isCollapsed ? 'w-16' : 'w-64'
      } ${className}`}
    >
      <div className="flex flex-col h-full">
        {/* Sidebar Header */}
        <div className="flex items-center justify-between p-4 border-b border-border">
          {!isCollapsed && (
            <div className="flex items-center space-x-3">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <Icon name="Clock" size={16} color="white" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">Art'Beau</p>
                <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
              </div>
            </div>
          )}
          
          <Button
            variant="ghost"
            size="icon"
            onClick={onToggleCollapse}
            className="h-8 w-8"
          >
            <Icon name={isCollapsed ? "ChevronRight" : "ChevronLeft"} size={16} />
          </Button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          {navigationItems?.map(renderNavigationItem)}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-border">
          {!isCollapsed ? (
            <div className="flex items-center space-x-3 p-2 rounded-lg bg-muted">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-primary-foreground">
                  {user?.name?.charAt(0) || 'U'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {user?.name || 'Utilisateur'}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex justify-center">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-sm font-medium text-primary-foreground">
                  {user?.name?.charAt(0) || 'U'}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;