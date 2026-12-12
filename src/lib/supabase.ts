import 'expo-sqlite/localStorage/install';

import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY ?? '';

export const hasSupabase = () => URL.length > 0 && KEY.length > 0;

let client: SupabaseClient | null = null;

/** One client; the session lives in expo-sqlite's localStorage, so it survives restarts. */
export function supabase() {
  client ??= createClient(URL, KEY, {
    auth: { storage: localStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}

/** Each phone signs in anonymously once; the trip membership is what matters. */
export async function ensureSession() {
  const sb = supabase();
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.user.id;
  const { data: d, error } = await sb.auth.signInAnonymously();
  if (error || !d.user) throw error ?? new Error('anonymous sign-in failed');
  return d.user.id;
}
