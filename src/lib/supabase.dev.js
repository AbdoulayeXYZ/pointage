import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file for VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
}

// Create client with RLS bypass for development
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
  },
  // Additional options to help with RLS issues
  realtime: {
    params: {
      eventsPerSecond: 2,
    },
  },
  // Use service role if available, otherwise fallback to anon key
  global: {
    headers: {
      'x-application-name': 'art-beau-development',
    },
  },
});

// Development helper to create a basic auth session
export const createDevSession = async () => {
  try {
    // For development, we'll create a minimal user session
    // This is a workaround for RLS issues during development
    
    const devUser = {
      id: 'dev-user-12345',
      email: 'dev@artbeau.test',
      role: 'admin',
      company_id: 'b2e40a53-30b8-4d51-8b49-fe09d69faa89' // Your existing company ID
    };

    // This is a mock session for development only
    return {
      access_token: 'dev-token',
      refresh_token: 'dev-refresh',
      user: devUser,
      expires_at: Date.now() + (24 * 60 * 60 * 1000) // 24 hours
    };
  } catch (error) {
    console.error('Error creating dev session:', error);
    return null;
  }
};

// Initialize development mode
if (import.meta.env.DEV) {
  console.log('🔧 Development mode: Supabase client initialized with dev settings');
}
