import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const AppInitializer = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isChecking, setIsChecking] = useState(true);
  const [hasCompany, setHasCompany] = useState(false);

  useEffect(() => {
    // Nettoyer les paramètres d'erreur OTP de l'URL
    const url = new URL(window.location);
    if (url.hash.includes('error=access_denied') || url.hash.includes('otp_expired')) {
      window.history.replaceState({}, document.title, url.pathname + url.search);
    }
    
    checkSetupStatus();
  }, []);

  const checkSetupStatus = async () => {
    try {
      // Vérifier s'il existe au moins une entreprise
      const { data: companies, error } = await supabase
        .from('companies')
        .select('id')
        .limit(1);

      if (error) {
        console.error('Erreur lors de la vérification des entreprises:', error);
        setIsChecking(false);
        return;
      }

      const hasExistingCompany = companies && companies.length > 0;
      setHasCompany(hasExistingCompany);

      // Si aucune entreprise n'existe et qu'on n'est pas déjà sur la page setup
      if (!hasExistingCompany && location.pathname !== '/setup') {
        navigate('/setup', { replace: true });
      }
      // Si une entreprise existe et qu'on est sur la page setup, rediriger vers login
      else if (hasExistingCompany && location.pathname === '/setup') {
        navigate('/login', { replace: true });
      }

    } catch (error) {
      console.error('Erreur lors de l\'initialisation:', error);
    } finally {
      setIsChecking(false);
    }
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <LoadingSpinner size="lg" />
          <div>
            <h2 className="text-lg font-semibold text-foreground">Initialisation...</h2>
            <p className="text-sm text-muted-foreground">Vérification de la configuration</p>
          </div>
        </div>
      </div>
    );
  }

  return children;
};

export default AppInitializer;
