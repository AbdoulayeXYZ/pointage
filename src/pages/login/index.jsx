import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LoginHeader from './components/LoginHeader';
import WelcomeSection from './components/WelcomeSection';
import LoginForm from './components/LoginForm';

const LoginPage = () => {
  const navigate = useNavigate();
  const [currentLanguage, setCurrentLanguage] = useState('fr');
  const [isLoading, setIsLoading] = useState(false);

  // Check if user is already logged in
  useEffect(() => {
    const user = localStorage.getItem('user');
    const token = localStorage.getItem('authToken');
    
    if (user && token) {
      const userData = JSON.parse(user);
      // Redirect based on user role
      if (userData?.role === 'employee') {
        navigate('/employee-dashboard');
      } else if (userData?.role === 'supervisor') {
        navigate('/supervisor-dashboard');
      } else if (userData?.role === 'admin') {
        navigate('/enterprise-administration');
      }
    }

    // Load saved language preference
    const savedLanguage = localStorage.getItem('selectedLanguage');
    if (savedLanguage) {
      setCurrentLanguage(savedLanguage);
    }
  }, [navigate]);

  const handleLanguageChange = (languageCode) => {
    setCurrentLanguage(languageCode);
    localStorage.setItem('selectedLanguage', languageCode);
  };

  const handleLogin = async (userData) => {
    setIsLoading(true);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    // Store user data and token
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem('authToken', 'mock-jwt-token-' + Date.now());
    localStorage.setItem('loginTime', new Date()?.toISOString());
    
    setIsLoading(false);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <LoginHeader 
        currentLanguage={currentLanguage}
        onLanguageChange={handleLanguageChange}
      />
      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <div className="w-full max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            {/* Welcome Section - Hidden on mobile, visible on desktop */}
            <div className="hidden lg:block">
              <WelcomeSection />
            </div>

            {/* Login Form Section */}
            <div className="w-full">
              <div className="bg-card border border-border rounded-2xl shadow-soft-lg p-8 sm:p-10">
                {/* Mobile Welcome - Visible only on mobile */}
                <div className="lg:hidden mb-8">
                  <div className="text-center space-y-4">
                    <div className="flex justify-center">
                      <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                        <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                          <span className="text-white font-bold text-lg">AB</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-foreground">
                        Connexion
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        Accédez à votre espace de pointage
                      </p>
                    </div>
                  </div>
                </div>

                {/* Desktop Title */}
                <div className="hidden lg:block text-center mb-8">
                  <h2 className="text-2xl font-bold text-foreground mb-2">
                    Connexion à votre compte
                  </h2>
                  <p className="text-muted-foreground">
                    Utilisez vos identifiants professionnels pour vous connecter
                  </p>
                </div>

                {/* Login Form */}
                <LoginForm 
                  onLogin={handleLogin}
                  isLoading={isLoading}
                />

                {/* Footer Info */}
                <div className="mt-8 pt-6 border-t border-border">
                  <div className="text-center space-y-2">
                    <p className="text-xs text-muted-foreground">
                      Besoin d'aide ? Contactez votre administrateur système
                    </p>
                    <div className="flex items-center justify-center space-x-4 text-xs text-muted-foreground">
                      <span>© {new Date()?.getFullYear()} Art'Beau</span>
                      <span>•</span>
                      <span>Conforme RGPD</span>
                      <span>•</span>
                      <span>Sécurisé</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default LoginPage;