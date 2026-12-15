// ====================================================================
// SERBIS - SUPABASE CLIENT INITIALIZATION
// ====================================================================
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Check if credentials are placeholders or not configured yet
export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project-ref') &&
  !supabaseAnonKey.includes('your-anon-key-here') &&
  supabaseUrl.startsWith('https://')
);

// Fallback dummy URL and Key to avoid hard crash on initial render if .env is untouched
const validUrl = isSupabaseConfigured
  ? supabaseUrl
  : 'https://placeholder-serbis.supabase.co';

const validAnonKey = isSupabaseConfigured
  ? supabaseAnonKey
  : 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.e30.placeholder';

export const supabase = createClient(validUrl, validAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/**
 * Utility to test active connectivity to Supabase
 */
export async function testSupabaseConnection() {
  if (!isSupabaseConfigured) {
    return { ok: false, error: 'Kredensial Supabase belum diatur di file .env' };
  }
  try {
    const { error } = await supabase.from('services').select('count', { count: 'exact', head: true });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true, error: null };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

