import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Icon from '../AppIcon';
import Button from './Button';

const Header = ({ notifications = [], onNotificationClick = () => {} }) => {
  const { user, profile, signOut } = useAuth();
  const navigate = useNavigate();
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();
  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  const unreadCount = notifications?.filter(n => !n?.read)?.length;

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef?.current && !notificationRef?.current?.contains(event?.target)) {
        setIsNotificationOpen(false);
      }
      if (profileRef?.current && !profileRef?.current?.contains(event?.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Primary navigation items based on user role
  const getPrimaryNavItems = () => {
    if (!user) return [];

    const baseItems = [
      { label: 'Tableau de bord', path: '/employee-dashboard', icon: 'LayoutDashboard' },
      { label: 'Suivi du temps', path: '/qr-code-scanner', icon: 'Clock' },
    ];

    if (user?.role === 'supervisor' || user?.role === 'admin') {
      return [
        { label: 'Tableau de bord', path: '/supervisor-dashboard', icon: 'LayoutDashboard' },
        { label: 'Suivi du temps', path: '/time-corrections-approvals', icon: 'Clock' },
        { label: 'Espaces de travail', path: '/workspace-management', icon: 'Building' },
        { label: 'Rapports', path: '/reporting-analytics', icon: 'BarChart3' },
      ];
    }

    if (user?.role === 'admin') {
      baseItems?.push({ label: 'Administration', path: '/enterprise-administration', icon: 'Settings' });
    }

    return baseItems?.slice(0, 4); // Limit to 4 primary items
  };

  const getSecondaryNavItems = () => {
    if (!user) return [];

    const items = [];
    
    if (user?.role === 'employee') {
      items?.push(
        { label: 'Gestion des sessions', path: '/work-session-management', icon: 'Timer' },
        { label: 'Historique', path: '/time-history-analytics', icon: 'History' }
      );
    }

    if (user?.role === 'admin') {
      items?.push({ label: 'Administration', path: '/enterprise-administration', icon: 'Settings' });
    }

    return items;
  };

  const primaryNavItems = getPrimaryNavItems();
  const secondaryNavItems = getSecondaryNavItems();

  const isActivePath = (path) => {
    return location?.pathname === path;
  };

  const handleNotificationClick = (notification) => {
    onNotificationClick(notification);
    setIsNotificationOpen(false);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-100 bg-card border-b border-border shadow-soft">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        {/* Logo */}
        <Link to={user ? (user?.role === 'employee' ? '/employee-dashboard' : '/supervisor-dashboard') : '/login'} 
              className="flex items-center space-x-2 transition-micro hover-lift">
          <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-lg">
            <Icon name="Clock" size={20} color="white" />
          </div>
          <span className="text-lg font-semibold text-foreground hidden sm:block">Art'Beau-Pointage</span>
        </Link>

        {/* Desktop Navigation */}
        {user && (
          <nav className="hidden lg:flex items-center space-x-1">
            {primaryNavItems?.map((item) => (
              <Link
                key={item?.path}
                to={item?.path}
                className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-micro hover-lift ${
                  isActivePath(item?.path)
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <Icon name={item?.icon} size={16} />
                <span>{item?.label}</span>
              </Link>
            ))}
            
            {/* More Menu for Secondary Items */}
            {secondaryNavItems?.length > 0 && (
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  iconName="MoreHorizontal"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Plus
                </Button>
                
                {isMobileMenuOpen && (
                  <div className="absolute top-full right-0 mt-1 w-48 bg-popover border border-border rounded-md shadow-soft-lg z-200 animate-fade-in">
                    <div className="py-1">
                      {secondaryNavItems?.map((item) => (
                        <Link
                          key={item?.path}
                          to={item?.path}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className={`flex items-center space-x-2 px-3 py-2 text-sm transition-micro hover:bg-muted ${
                            isActivePath(item?.path)
                              ? 'text-primary font-medium' :'text-popover-foreground'
                          }`}
                        >
                          <Icon name={item?.icon} size={16} />
                          <span>{item?.label}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </nav>
        )}

        {/* Right Side Actions */}
        <div className="flex items-center space-x-2">
          {user && (
            <>
              {/* Notifications */}
              <div className="relative" ref={notificationRef}>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsNotificationOpen(!isNotificationOpen)}
                  className="relative"
                >
                  <Icon name="Bell" size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 bg-error text-error-foreground text-xs rounded-full flex items-center justify-center pulse-gentle">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </Button>

                {isNotificationOpen && (
                  <div className="absolute top-full right-0 mt-1 w-80 bg-popover border border-border rounded-md shadow-soft-lg z-300 animate-fade-in">
                    <div className="p-3 border-b border-border">
                      <h3 className="font-medium text-popover-foreground">Notifications</h3>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                      {notifications?.length === 0 ? (
                        <div className="p-4 text-center text-muted-foreground">
                          <Icon name="Bell" size={24} className="mx-auto mb-2 opacity-50" />
                          <p>Aucune notification</p>
                        </div>
                      ) : (
                        notifications?.slice(0, 5)?.map((notification) => (
                          <div
                            key={notification?.id}
                            onClick={() => handleNotificationClick(notification)}
                            className={`p-3 border-b border-border cursor-pointer transition-micro hover:bg-muted ${
                              !notification?.read ? 'bg-muted/50' : ''
                            }`}
                          >
                            <div className="flex items-start space-x-3">
                              <div className={`w-2 h-2 rounded-full mt-2 ${!notification?.read ? 'bg-primary' : 'bg-transparent'}`} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-popover-foreground truncate">
                                  {notification?.title}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {notification?.message}
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                  {notification?.time}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                    {notifications?.length > 5 && (
                      <div className="p-3 border-t border-border">
                        <Button variant="ghost" size="sm" fullWidth>
                          Voir toutes les notifications
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Profile */}
              <div className="relative" ref={profileRef}>
                <Button
                  variant="ghost"
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center space-x-2 px-2"
                >
                  <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                    <span className="text-sm font-medium text-primary-foreground">
                      {user?.name?.charAt(0) || 'U'}
                    </span>
                  </div>
                  <span className="hidden sm:block text-sm font-medium text-foreground">
                    {user?.name || 'Utilisateur'}
                  </span>
                  <Icon name="ChevronDown" size={16} className="text-muted-foreground" />
                </Button>

                {isProfileOpen && (
                  <div className="absolute top-full right-0 mt-1 w-56 bg-popover border border-border rounded-md shadow-soft-lg z-300 animate-fade-in">
                    <div className="p-3 border-b border-border">
                      <p className="font-medium text-popover-foreground">{user?.name || 'Utilisateur'}</p>
                      <p className="text-sm text-muted-foreground">{user?.email}</p>
                      <p className="text-xs text-muted-foreground capitalize">{user?.role}</p>
                    </div>
                    <div className="py-1">
                      <button className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-popover-foreground hover:bg-muted transition-micro">
                        <Icon name="User" size={16} />
                        <span>Profil</span>
                      </button>
                      <button className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-popover-foreground hover:bg-muted transition-micro">
                        <Icon name="Settings" size={16} />
                        <span>Paramètres</span>
                      </button>
                      <button className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-popover-foreground hover:bg-muted transition-micro">
                        <Icon name="HelpCircle" size={16} />
                        <span>Aide</span>
                      </button>
                      <div className="border-t border-border my-1" />
                      <button className="flex items-center space-x-2 w-full px-3 py-2 text-sm text-destructive hover:bg-muted transition-micro">
                        <Icon name="LogOut" size={16} />
                        <span>Déconnexion</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* Mobile Menu Toggle */}
          {user && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden"
            >
              <Icon name={isMobileMenuOpen ? "X" : "Menu"} size={20} />
            </Button>
          )}
        </div>
      </div>
      {/* Mobile Navigation */}
      {user && isMobileMenuOpen && (
        <div className="lg:hidden border-t border-border bg-card animate-slide-in">
          <nav className="px-4 py-2 space-y-1">
            {[...primaryNavItems, ...secondaryNavItems]?.map((item) => (
              <Link
                key={item?.path}
                to={item?.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={`flex items-center space-x-3 px-3 py-2 rounded-md text-sm font-medium transition-micro ${
                  isActivePath(item?.path)
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                }`}
              >
                <Icon name={item?.icon} size={18} />
                <span>{item?.label}</span>
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;