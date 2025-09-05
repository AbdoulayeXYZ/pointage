import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import Icon from '../../components/AppIcon';

const SetupPage = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Données de l'entreprise
  const [companyData, setCompanyData] = useState({
    name: '',
    address: {
      street: '',
      city: '',
      postalCode: '',
      country: 'SN'
    },
    settings: {
      timezone: 'Africa/Dakar',
      currency: 'XOF',
      language: 'fr',
      work_hours: 8
    }
  });

  // Données de l'administrateur
  const [adminData, setAdminData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: ''
  });

  const validateCompanyStep = () => {
    const newErrors = {};
    
    if (!companyData.name) {
      newErrors.companyName = 'Le nom de l\'entreprise est requis';
    }
    
    if (!companyData.address.city) {
      newErrors.city = 'La ville est requise';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateAdminStep = () => {
    const newErrors = {};
    
    if (!adminData.firstName) {
      newErrors.firstName = 'Le prénom est requis';
    }
    
    if (!adminData.lastName) {
      newErrors.lastName = 'Le nom est requis';
    }
    
    if (!adminData.email) {
      newErrors.email = 'L\'adresse email est requise';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminData.email)) {
      newErrors.email = 'Format d\'email invalide';
    }
    
    if (!adminData.password) {
      newErrors.password = 'Le mot de passe est requis';
    } else if (adminData.password.length < 8) {
      newErrors.password = 'Le mot de passe doit contenir au moins 8 caractères';
    }
    
    if (adminData.password !== adminData.confirmPassword) {
      newErrors.confirmPassword = 'Les mots de passe ne correspondent pas';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleCompanyChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.');
      setCompanyData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else {
      setCompanyData(prev => ({ ...prev, [field]: value }));
    }
    
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleAdminChange = (field, value) => {
    setAdminData(prev => ({ ...prev, [field]: value }));
    
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleNextStep = () => {
    if (step === 1 && validateCompanyStep()) {
      setStep(2);
    }
  };

  const handlePreviousStep = () => {
    if (step === 2) {
      setStep(1);
    }
  };

  const handleSubmit = async () => {
    if (!validateAdminStep()) return;

    setLoading(true);
    
    try {
      // 1. Créer l'entreprise
      const companySlug = companyData.name
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '');

      const { data: company, error: companyError } = await supabase
        .from('companies')
        .insert([{
          name: companyData.name,
          slug: companySlug,
          settings: {
            ...companyData.settings,
            address: companyData.address
          },
          subscription_plan: 'premium',
          max_users: 100
        }])
        .select()
        .single();

      if (companyError) throw companyError;

      // 2. Créer le département administration
      const { data: department, error: deptError } = await supabase
        .from('departments')
        .insert([{
          company_id: company.id,
          name: 'Administration',
          description: 'Direction générale et administration',
          color: '#1E40AF'
        }])
        .select()
        .single();

      if (deptError) throw deptError;

      // 3. Créer le compte administrateur
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: adminData.email,
        password: adminData.password,
        options: {
          data: {
            first_name: adminData.firstName,
            last_name: adminData.lastName
          }
        }
      });

      if (authError) throw authError;

      // 4. Créer le profil administrateur
      const { error: profileError } = await supabase
        .from('profiles')
        .insert([{
          id: authData.user.id,
          company_id: company.id,
          department_id: department.id,
          employee_id: 'ADM001',
          first_name: adminData.firstName,
          last_name: adminData.lastName,
          email: adminData.email,
          phone: adminData.phone,
          role: 'admin',
          is_active: true,
          hire_date: new Date().toISOString().split('T')[0],
          settings: {
            timezone: 'Africa/Dakar',
            language: 'fr',
            currency: 'XOF'
          }
        }]);

      if (profileError) throw profileError;

      // 5. Connexion automatique
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: adminData.email,
        password: adminData.password
      });

      if (signInError) throw signInError;

      // 6. Redirection vers le dashboard admin
      navigate('/enterprise-administration');

    } catch (error) {
      console.error('Erreur lors de la configuration:', error);
      setErrors({ 
        general: 'Erreur lors de la configuration. Veuillez réessayer.' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border px-6 py-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-lg">🏢</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-foreground">Configuration initiale</h1>
            <p className="text-sm text-muted-foreground">
              Étape {step} sur 2 - Configurez votre entreprise et créez votre compte administrateur
            </p>
          </div>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="px-6 py-4">
        <div className="w-full bg-muted rounded-full h-2">
          <div 
            className="bg-primary h-2 rounded-full transition-all duration-300"
            style={{ width: `${(step / 2) * 100}%` }}
          />
        </div>
      </div>

      {/* Main Content */}
      <main className="px-6 py-8">
        <div className="max-w-2xl mx-auto">
          {step === 1 ? (
            /* Étape 1 : Informations entreprise */
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Informations de l'entreprise</h2>
                <p className="text-muted-foreground">
                  Commençons par configurer les informations de base de votre entreprise.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="md:col-span-2">
                  <Input
                    label="Nom de l'entreprise"
                    placeholder="Art'Beau Dakar"
                    value={companyData.name}
                    onChange={(e) => handleCompanyChange('name', e.target.value)}
                    error={errors.companyName}
                    required
                  />
                </div>

                <Input
                  label="Adresse"
                  placeholder="123 Avenue de la République"
                  value={companyData.address.street}
                  onChange={(e) => handleCompanyChange('address.street', e.target.value)}
                />

                <Input
                  label="Ville"
                  placeholder="Dakar"
                  value={companyData.address.city}
                  onChange={(e) => handleCompanyChange('address.city', e.target.value)}
                  error={errors.city}
                  required
                />

                <Input
                  label="Code postal"
                  placeholder="12345"
                  value={companyData.address.postalCode}
                  onChange={(e) => handleCompanyChange('address.postalCode', e.target.value)}
                />

                <Select
                  label="Pays"
                  value={companyData.address.country}
                  onChange={(value) => handleCompanyChange('address.country', value)}
                  options={[
                    { value: 'SN', label: 'Sénégal' },
                    { value: 'FR', label: 'France' },
                    { value: 'ML', label: 'Mali' },
                    { value: 'BF', label: 'Burkina Faso' }
                  ]}
                />
              </div>

              <div className="flex justify-end">
                <Button 
                  onClick={handleNextStep}
                  size="lg"
                >
                  Étape suivante →
                </Button>
              </div>
            </div>
          ) : (
            /* Étape 2 : Compte administrateur */
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Compte administrateur</h2>
                <p className="text-muted-foreground">
                  Créez votre compte administrateur pour gérer l'entreprise.
                </p>
              </div>

              {errors.general && (
                <div className="p-4 bg-error/10 border border-error/20 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <span className="text-error flex-shrink-0 mt-0.5">⚠️</span>
                    <p className="text-sm text-error">{errors.general}</p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  label="Prénom"
                  placeholder="Abdoulaye"
                  value={adminData.firstName}
                  onChange={(e) => handleAdminChange('firstName', e.target.value)}
                  error={errors.firstName}
                  required
                />

                <Input
                  label="Nom"
                  placeholder="XYZ"
                  value={adminData.lastName}
                  onChange={(e) => handleAdminChange('lastName', e.target.value)}
                  error={errors.lastName}
                  required
                />

                <div className="md:col-span-2">
                  <Input
                    label="Adresse email"
                    type="email"
                    placeholder="admin@votreentreprise.sn"
                    value={adminData.email}
                    onChange={(e) => handleAdminChange('email', e.target.value)}
                    error={errors.email}
                    required
                  />
                </div>

                <Input
                  label="Téléphone"
                  placeholder="+221 77 123 45 67"
                  value={adminData.phone}
                  onChange={(e) => handleAdminChange('phone', e.target.value)}
                />

                <div></div>

                <Input
                  label="Mot de passe"
                  type="password"
                  placeholder="••••••••"
                  value={adminData.password}
                  onChange={(e) => handleAdminChange('password', e.target.value)}
                  error={errors.password}
                  required
                />

                <Input
                  label="Confirmer le mot de passe"
                  type="password"
                  placeholder="••••••••"
                  value={adminData.confirmPassword}
                  onChange={(e) => handleAdminChange('confirmPassword', e.target.value)}
                  error={errors.confirmPassword}
                  required
                />
              </div>

              <div className="flex justify-between">
                <Button 
                  onClick={handlePreviousStep}
                  variant="outline"
                >
                  ← Retour
                </Button>
                
                <Button 
                  onClick={handleSubmit}
                  loading={loading}
                  disabled={loading}
                  size="lg"
                >
                  Finaliser la configuration ✓
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default SetupPage;
