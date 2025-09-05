import React from 'react';
import Icon from '../../../components/AppIcon';

const MetricCard = ({ 
  title = '',
  value = '',
  change = null,
  changeType = 'neutral', // 'positive', 'negative', 'neutral'
  icon = 'BarChart3',
  trend = null,
  loading = false,
  className = ""
}) => {
  const getChangeColor = () => {
    switch (changeType) {
      case 'positive':
        return 'text-success';
      case 'negative':
        return 'text-error';
      default:
        return 'text-muted-foreground';
    }
  };

  const getChangeIcon = () => {
    switch (changeType) {
      case 'positive':
        return 'TrendingUp';
      case 'negative':
        return 'TrendingDown';
      default:
        return 'Minus';
    }
  };

  if (loading) {
    return (
      <div className={`bg-card border border-border rounded-lg p-6 shadow-soft animate-pulse ${className}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="w-8 h-8 bg-muted rounded-lg" />
          <div className="w-16 h-4 bg-muted rounded" />
        </div>
        <div className="w-24 h-8 bg-muted rounded mb-2" />
        <div className="w-32 h-4 bg-muted rounded" />
      </div>
    );
  }

  return (
    <div className={`bg-card border border-border rounded-lg p-6 shadow-soft transition-micro hover-lift ${className}`}>
      <div className="flex items-center justify-between mb-4">
        <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
          <Icon name={icon} size={24} className="text-primary" />
        </div>
        {trend && (
          <div className="text-right">
            <div className="w-16 h-8 bg-muted rounded flex items-center justify-center">
              <Icon name="TrendingUp" size={16} className="text-success" />
            </div>
          </div>
        )}
      </div>
      
      <div className="space-y-2">
        <h3 className="text-2xl font-bold text-foreground">{value}</h3>
        <p className="text-sm text-muted-foreground">{title}</p>
        
        {change && (
          <div className={`flex items-center space-x-1 text-sm ${getChangeColor()}`}>
            <Icon name={getChangeIcon()} size={14} />
            <span>{change}</span>
            <span className="text-muted-foreground">vs période précédente</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default MetricCard;