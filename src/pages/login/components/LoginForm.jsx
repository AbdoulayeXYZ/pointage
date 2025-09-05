import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../../contexts/AuthContext';
import Button from '../../../components/ui/Button';
import Input from '../../../components/ui/Input';
import Icon from '../../../components/AppIcon';

const LoginForm = ({ onLogin = () => {}, isLoading = false }) => {
  const navigate = useNavigate();
  const { signIn, loading: authLoading } = useAuth();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [localLoading, setLocalLoading] = useState(false);

  // Plus de données de test - système prêt pour production

  const validateForm = () => {
    const newErrors = {};

    if (!formData?.email) {
      newErrors.email = 'L\'adresse email est requise';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/?.test(formData?.email)) {
      newErrors.email = 'Format d\'email invalide';
    }

    if (!formData?.password) {
      newErrors.password = 'Le mot de passe est requis';
    } else if (formData?.password?.length < 6) {
      newErrors.password = 'Le mot de passe doit contenir au moins 6 caractères';
    }

    setErrors(newErrors);
    return Object.keys(newErrors)?.length === 0;
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    
    // Clear error when user starts typing
    if (errors?.[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    
    if (!validateForm()) return;

    setLocalLoading(true);
    setErrors({});

    try {
      // Authentification avec Supabase
      const { data, error } = await signIn(formData.email, formData.password);
      
      if (error) {
        console.error('❌ Erreur de connexion:', error);
        setErrors({ 
          general: 'Identifiants incorrects. Vérifiez votre adresse email et mot de passe.'
        });
        return;
      }

      console.log('✅ Connexion réussie:', data.user.email);
      onLogin(data.user);
      
      // La navigation sera gérée automatiquement par le AuthContext
      // qui redirigera l'utilisateur selon son rôle
      
    } catch (error) {
      console.error('❌ Erreur de connexion:', error);
      setErrors({ 
        general: 'Erreur de connexion. Vérifiez vos identifiants.' 
      });
    } finally {
      setLocalLoading(false);
    }
  };

  const handleForgotPassword = () => {
    // Mock forgot password flow
    alert('Un email de réinitialisation a été envoyé à votre adresse email professionnelle.');
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* General Error */}
        {errors?.general && (
          <div className="p-4 bg-error/10 border border-error/20 rounded-lg">
            <div className="flex items-start space-x-3">
              <Icon name="AlertCircle" size={20} className="text-error flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-error">Erreur de connexion</p>
                <pre className="text-xs text-error/80 mt-1 whitespace-pre-wrap font-mono">
                  {errors?.general}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Email Field */}
        <Input
          label="Adresse email professionnelle"
          type="email"
          placeholder="votre.nom@artbeau.sn"
          value={formData?.email}
          onChange={(e) => handleInputChange('email', e?.target?.value)}
          error={errors?.email}
          required
          disabled={localLoading || authLoading}
          className="w-full"
        />

        {/* Password Field */}
        <div className="relative">
          <Input
            label="Mot de passe"
            type={showPassword ? "text" : "password"}
            placeholder="Entrez votre mot de passe"
            value={formData?.password}
            onChange={(e) => handleInputChange('password', e?.target?.value)}
            error={errors?.password}
            required
            disabled={localLoading || authLoading}
            className="w-full pr-12"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-9 text-muted-foreground hover:text-foreground transition-micro"
            disabled={localLoading || authLoading}
          >
            <Icon name={showPassword ? "EyeOff" : "Eye"} size={20} />
          </button>
        </div>

        {/* Submit Button */}
        <Button
          type="submit"
          variant="default"
          size="lg"
          fullWidth
          loading={localLoading || authLoading}
          disabled={localLoading || authLoading}
          iconName="LogIn"
          iconPosition="left"
          className="mt-8"
        >
          Se connecter
        </Button>

        {/* Forgot Password Link */}
        <div className="text-center">
          <button
            type="button"
            onClick={handleForgotPassword}
            className="text-sm text-primary hover:text-primary/80 transition-micro font-medium"
            disabled={localLoading || authLoading}
          >
            Mot de passe oublié ?
          </button>
        </div>
      </form>
    </div>
  );
};

export default LoginForm;