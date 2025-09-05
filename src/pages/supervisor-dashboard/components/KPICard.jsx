import React from 'react';
import Icon from '../../../components/AppIcon';

const KPICard = ({ 
  title = '',
  value = 0,
  unit = '',
  trend = null, // { value: number, isPositive: boolean }
  icon = 'BarChart3',
  color = 'primary',
  onClick = null,
  className = ""
}) => {
  const getColorClasses = () => {
    switch (color) {
      case 'success':
        return 'bg-success/10 text-success border-success/20';
      case 'warning':
        return 'bg-warning/10 text-warning border-warning/20';
      case 'error':
        return 'bg-error/10 text-error border-error/20';
      case 'accent':
        return 'bg-accent/10 text-accent border-accent/20';
      default:
        return 'bg-primary/10 text-primary border-primary/20';
    }
  };

  const formatValue = (val) => {
    if (typeof val === 'number' && val >= 1000) {
      return (val / 1000)?.toFixed(1) + 'k';
    }
    return val?.toString();
  };

  return (
    <div 
      className={`bg-card border border-border rounded-lg p-6 shadow-soft transition-micro hover-lift ${
        onClick ? 'cursor-pointer' : ''
      } ${className}`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${getColorClasses()}`}>
          <Icon name={icon} size={24} />
        </div>
        {trend && (
          <div className={`flex items-center space-x-1 text-sm ${
            trend?.isPositive ? 'text-success' : 'text-error'
          }`}>
            <Icon 
              name={trend?.isPositive ? 'TrendingUp' : 'TrendingDown'} 
              size={16} 
            />
            <span>{Math.abs(trend?.value)}%</span>
          </div>
        )}
      </div>
      <div className="space-y-1">
        <div className="flex items-baseline space-x-2">
          <span className="text-2xl font-bold text-foreground">
            {formatValue(value)}
          </span>
          {unit && (
            <span className="text-sm text-muted-foreground">{unit}</span>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{title}</p>
      </div>
    </div>
  );
};

export default KPICard;