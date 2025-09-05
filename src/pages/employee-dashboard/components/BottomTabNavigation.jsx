import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Icon from '../../../components/AppIcon';

const BottomTabNavigation = ({ 
  user = null,
  className = ""
}) => {
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = [
    {
      id: 'dashboard',
      label: 'Tableau de bord',
      icon: 'LayoutDashboard',
      path: '/employee-dashboard',
      badge: null
    },
    {
      id: 'qr-scanner',
      label: 'Scanner QR',
      icon: 'QrCode',
      path: '/qr-code-scanner',
      badge: null
    },
    {
      id: 'history',
      label: 'Historique',
      icon: 'History',
      path: '/time-history-analytics',
      badge: null
    },
    {
      id: 'profile',
      label: 'Profil',
      icon: 'User',
      path: '/profile',
      badge: null
    }
  ];

  const isActiveTab = (path) => {
    return location?.pathname === path;
  };

  const handleTabClick = (tab) => {
    if (tab?.path === '/profile') {
      // Handle profile action - could open a modal or navigate to profile page
      console.log('Profile clicked');
      return;
    }
    navigate(tab?.path);
  };

  if (!user) return null;

  return (
    <div className={`fixed bottom-0 left-0 right-0 z-100 lg:hidden ${className}`}>
      <div className="bg-card border-t border-border shadow-soft-lg">
        <div className="grid grid-cols-4 h-16">
          {tabs?.map((tab) => {
            const isActive = isActiveTab(tab?.path);
            
            return (
              <button
                key={tab?.id}
                onClick={() => handleTabClick(tab)}
                className={`relative flex flex-col items-center justify-center space-y-1 transition-micro hover-lift ${
                  isActive 
                    ? 'text-primary' :'text-muted-foreground hover:text-foreground'
                }`}
              >
                {/* Icon */}
                <div className="relative">
                  <Icon 
                    name={tab?.icon} 
                    size={20} 
                    className={isActive ? 'text-primary' : 'text-muted-foreground'} 
                  />
                  {tab?.badge && (
                    <span className="absolute -top-2 -right-2 h-4 w-4 bg-error text-error-foreground text-xs rounded-full flex items-center justify-center pulse-gentle">
                      {tab?.badge > 9 ? '9+' : tab?.badge}
                    </span>
                  )}
                </div>
                {/* Label */}
                <span className={`text-xs font-medium ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`}>
                  {tab?.label}
                </span>
                {/* Active Indicator */}
                {isActive && (
                  <div className="absolute top-0 left-1/2 transform -translate-x-1/2 w-8 h-1 bg-primary rounded-b-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BottomTabNavigation;