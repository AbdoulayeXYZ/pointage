import React from 'react';
import CompanyLogo from './CompanyLogo';
import LanguageSelector from './LanguageSelector';

const LoginHeader = ({ currentLanguage = 'fr', onLanguageChange = () => {} }) => {
  return (
    <header className="w-full bg-card border-b border-border shadow-soft">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Company Logo */}
          <CompanyLogo variant="full" />
          
          {/* Language Selector */}
          <LanguageSelector 
            currentLanguage={currentLanguage}
            onLanguageChange={onLanguageChange}
          />
        </div>
      </div>
    </header>
  );
};

export default LoginHeader;