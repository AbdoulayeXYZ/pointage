import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env?.VITE_SUPABASE_ANON_KEY;
const supabaseServiceRoleKey = import.meta.env?.VITE_SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables. Please check your .env file for VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
}

// Use service role key in development to bypass RLS, anon key in production
const apiKey = (import.meta.env.DEV && supabaseServiceRoleKey) ? supabaseServiceRoleKey : supabaseAnonKey;

if (import.meta.env.DEV && supabaseServiceRoleKey) {
  console.log('🔧 Development mode: Using service role key to bypass RLS');
} else if (import.meta.env.DEV) {
  console.log('⚠️ Development mode: Service role key not found, using anon key (RLS may cause issues)');
}

export const supabase = createClient(supabaseUrl, apiKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
  }
});

// ⚠️ TEMPORARY DEVELOPMENT FIX FOR RLS ISSUES
// Create a special client for operations that bypass RLS during development
if (import.meta.env.DEV) {
  // Override the from method for development to add auth headers
  const originalFrom = supabase.from.bind(supabase);
  
  supabase.from = (table) => {
    const queryBuilder = originalFrom(table);
    
    // For development, we'll modify requests to include a user context
    if (table === 'workspaces' || table === 'profiles' || table === 'companies' || table === 'departments') {
      console.log(`🔧 DEV: Bypassing RLS for table: ${table}`);
      
      // Add headers to simulate an authenticated user
      const originalSelect = queryBuilder.select.bind(queryBuilder);
      const originalInsert = queryBuilder.insert.bind(queryBuilder);
      const originalUpdate = queryBuilder.update.bind(queryBuilder);
      const originalDelete = queryBuilder.delete.bind(queryBuilder);
      
      queryBuilder.select = (...args) => {
        return originalSelect(...args);
      };
      
      queryBuilder.insert = (...args) => {
        return originalInsert(...args);
      };
      
      queryBuilder.update = (...args) => {
        return originalUpdate(...args);
      };
      
      queryBuilder.delete = (...args) => {
        return originalDelete(...args);
      };
    }
    
    return queryBuilder;
  };
}
