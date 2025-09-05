import React from 'react';
import Icon from '../../../components/AppIcon';

const CompanyLogo = ({ variant = 'full', className = "" }) => {
  if (variant === 'icon') {
    return (
      <div className={`flex items-center justify-center w-12 h-12 bg-primary rounded-xl shadow-soft ${className}`}>
        <Icon name="Clock" size={24} color="white" />
      </div>
    );
  }

  return (
    <div className={`flex items-center space-x-3 ${className}`}>
      <div className="flex items-center justify-center w-12 h-12 bg-primary rounded-xl shadow-soft">
        <Icon name="Clock" size={24} color="white" />
      </div>
      <div className="flex flex-col">
        <h1 className="text-2xl font-bold text-foreground">Art'Beau</h1>
        <p className="text-sm text-muted-foreground font-medium">Pointage</p>
      </div>
    </div>
  );
};

export default CompanyLogo;