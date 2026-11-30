import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: false },
    })
  : null;

const TABLE = 'portfolio_feedback';

export async function submitFeedback({ name, role, rating, message }) {
  if (!supabase) return { error: new Error('NOT_CONFIGURED') };
  const payload = {
    name: name.trim().slice(0, 60),
    role: (role || '').trim().slice(0, 60),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    message: message.trim().slice(0, 500),
  };
  // Write-only insert (no .select()) so public anon users cannot read other visitors' feedback
  const { error } = await supabase.from(TABLE).insert([payload]);
  return { error };
}
