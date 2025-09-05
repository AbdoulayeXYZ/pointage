import React from 'react';
import Icon from '../../../components/AppIcon';

const WelcomeSection = ({ className = "" }) => {
  return (
    <div className={`text-center space-y-4 ${className}`}>
      {/* Welcome Icon */}
      <div className="flex justify-center">
        <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center">
          <Icon name="Users" size={32} className="text-primary" />
        </div>
      </div>

      {/* Welcome Text */}
      <div className="space-y-2">
        <h2 className="text-2xl font-bold text-foreground">
          Bienvenue sur Art'Beau-Pointage
        </h2>
        <p className="text-muted-foreground max-w-md mx-auto">
          Connectez-vous avec vos identifiants professionnels pour accéder à votre espace de suivi du temps de travail.
        </p>
      </div>

      {/* Features List */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8">
        <div className="flex flex-col items-center space-y-2 p-4 bg-muted/30 rounded-lg">
          <div className="w-10 h-10 bg-success/10 rounded-full flex items-center justify-center">
            <Icon name="QrCode" size={20} className="text-success" />
          </div>
          <p className="text-sm font-medium text-foreground">Pointage QR</p>
          <p className="text-xs text-muted-foreground text-center">
            Scannez les codes QR pour pointer dans les espaces de travail
          </p>
        </div>

        <div className="flex flex-col items-center space-y-2 p-4 bg-muted/30 rounded-lg">
          <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center">
            <Icon name="BarChart3" size={20} className="text-accent" />
          </div>
          <p className="text-sm font-medium text-foreground">Suivi temps</p>
          <p className="text-xs text-muted-foreground text-center">
            Visualisez vos heures et historiques de travail
          </p>
        </div>

        <div className="flex flex-col items-center space-y-2 p-4 bg-muted/30 rounded-lg">
          <div className="w-10 h-10 bg-warning/10 rounded-full flex items-center justify-center">
            <Icon name="Building" size={20} className="text-warning" />
          </div>
          <p className="text-sm font-medium text-foreground">Multi-espaces</p>
          <p className="text-xs text-muted-foreground text-center">
            Gérez votre temps sur plusieurs espaces de travail
          </p>
        </div>
      </div>
    </div>
  );
};

export default WelcomeSection;