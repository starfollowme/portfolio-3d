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

export async function fetchFeedback(limit = 30) {
  if (!supabase) return { data: [], error: new Error('NOT_CONFIGURED') };
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, name, role, rating, message, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  return { data: data || [], error };
}

export async function submitFeedback({ name, role, rating, message }) {
  if (!supabase) return { data: null, error: new Error('NOT_CONFIGURED') };
  const payload = {
    name: name.trim().slice(0, 60),
    role: (role || '').trim().slice(0, 60),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    message: message.trim().slice(0, 500),
  };
  const { data, error } = await supabase
    .from(TABLE)
    .insert([payload])
    .select('id, name, role, rating, message, created_at')
    .single();
  return { data, error };
}
