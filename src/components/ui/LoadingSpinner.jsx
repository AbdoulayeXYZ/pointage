import React from 'react';

const LoadingSpinner = ({ 
  size = 'md', 
  text = 'Chargement...', 
  centered = true,
  fullScreen = false,
  className = '' 
}) => {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-12 h-12'
  };

  const textSizeClasses = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl'
  };

  const containerClasses = `
    ${centered ? 'flex flex-col items-center justify-center' : 'flex items-center space-x-3'}
    ${fullScreen ? 'min-h-screen' : 'py-8'}
    ${className}
  `.trim();

  return (
    <div className={containerClasses}>
      <div className={`animate-spin ${sizeClasses[size]} rounded-full border-2 border-primary border-t-transparent`}></div>
      {text && (
        <p className={`${textSizeClasses[size]} text-muted-foreground ${centered ? 'mt-3' : ''}`}>
          {text}
        </p>
      )}
    </div>
  );
};

export default LoadingSpinner;
