import { useAuth } from '../contexts/AuthContext';

export const useUser = () => {
  const { user, profile, loading } = useAuth();
  
  // Transformer les données du profil pour correspondre au format attendu
  const currentUser = profile ? {
    id: profile.id,
    name: `${profile.first_name} ${profile.last_name}`,
    email: profile.email,
    role: profile.role,
    department: profile.department?.name || 'N/A',
    avatar: profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.first_name + ' ' + profile.last_name)}&background=random`
  } : null;

  return {
    user: currentUser,
    loading,
    isAuthenticated: !!user
  };
};
