import { supabase } from './lib/supabase.js';

// Test de connexion Supabase
const testSupabaseConnection = async () => {
  console.log('🧪 Test de connexion Supabase...');
  
  try {
    // Test 1: Connexion de base
    console.log('1. Test connexion de base...');
    const { data: testData, error: testError } = await supabase
      .from('companies')
      .select('id, name, slug')
      .limit(1);
    
    if (testError) {
      console.error('❌ Erreur connexion:', testError);
      return;
    }
    
    console.log('✅ Connexion OK, entreprises:', testData);
    
    // Test 2: Test d'authentification
    console.log('2. Test authentification avec admin@artbeau.sn...');
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: 'admin@artbeau.sn',
      password: 'Admin123!'
    });
    
    if (authError) {
      console.error('❌ Erreur auth:', authError);
      return;
    }
    
    console.log('✅ Authentification OK:', authData.user.email);
    
    // Test 3: Récupération du profil
    console.log('3. Test récupération profil...');
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select(`
        *,
        company:companies(id, name, slug),
        department:departments(id, name, color)
      `)
      .eq('id', authData.user.id)
      .single();
    
    if (profileError) {
      console.error('❌ Erreur profil:', profileError);
      return;
    }
    
    console.log('✅ Profil récupéré:', profileData);
    
    // Déconnexion
    await supabase.auth.signOut();
    console.log('🎉 Tous les tests passent !');
    
  } catch (error) {
    console.error('❌ Erreur globale:', error);
  }
};

// Exporter la fonction pour l'utiliser
window.testSupabaseConnection = testSupabaseConnection;

// Auto-exécution si appelé directement
if (import.meta.url === `${window.location.origin}/src/test-supabase.js`) {
  testSupabaseConnection();
}
