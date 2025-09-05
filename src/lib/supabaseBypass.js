// Temporary bypass for Supabase authentication during development
// This will help bypass RLS issues until they're properly configured

import { supabase } from './supabase';

// Temporary admin credentials for bypassing RLS
const TEMP_ADMIN_EMAIL = 'admin@artbeau.test';
const TEMP_ADMIN_PASSWORD = 'tempPassword123!';

export const createTempAdmin = async () => {
  try {
    // First, try to sign up the temp admin
    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: TEMP_ADMIN_EMAIL,
      password: TEMP_ADMIN_PASSWORD,
    });

    if (signUpError && !signUpError.message.includes('already registered')) {
      console.error('Error creating temp admin:', signUpError);
      return null;
    }

    // Then sign in
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: TEMP_ADMIN_EMAIL,
      password: TEMP_ADMIN_PASSWORD,
    });

    if (signInError) {
      console.error('Error signing in temp admin:', signInError);
      return null;
    }

    console.log('Temp admin session created:', signInData);
    return signInData;

  } catch (error) {
    console.error('Error with temp admin setup:', error);
    return null;
  }
};

export const bypassAuthentication = async () => {
  try {
    // Check if already authenticated
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      console.log('Already authenticated with session:', session.user.email);
      return session;
    }

    // If not authenticated, try to create/sign in with temp admin
    console.log('No active session, creating temp admin session...');
    return await createTempAdmin();

  } catch (error) {
    console.error('Authentication bypass error:', error);
    return null;
  }
};

// Call this on app initialization during development
export const initAuthBypass = async () => {
  if (process.env.NODE_ENV === 'development') {
    console.log('Development mode: Attempting authentication bypass...');
    const session = await bypassAuthentication();
    if (session) {
      console.log('✅ Authentication bypass successful');
    } else {
      console.warn('⚠️ Authentication bypass failed');
    }
  }
};
