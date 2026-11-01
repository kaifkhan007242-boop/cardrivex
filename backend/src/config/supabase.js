import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseKey && 
  supabaseUrl.trim() !== '' && 
  !supabaseUrl.includes('your_supabase') &&
  supabaseKey.trim() !== '' &&
  !supabaseKey.includes('your_supabase')
);

let supabase = null;

if (isSupabaseConfigured) {
  try {
    supabase = createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });
    console.log('[Supabase] Initialized client with service role.');
  } catch (err) {
    console.error('[Supabase] Initialization error:', err.message);
  }
} else {
  console.warn('[Supabase] Credentials not configured or using placeholders. Mock / fallback data provider active.');
}

export default supabase;

