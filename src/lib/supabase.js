import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase = isSupabaseConfigured
  ? createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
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
  const { error } = await supabase.from(TABLE).insert([payload]);
  return { error };
}

// ---- Owner-Only Admin Inbox Helpers (protected by Supabase Auth + RLS)
export async function getAdminSession() {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data?.session ?? null;
}

export async function adminSignIn(email, password) {
  if (!supabase) return { data: null, error: new Error('NOT_CONFIGURED') };
  return supabase.auth.signInWithPassword({ email: email.trim(), password });
}

export async function adminSignOut() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchAdminFeedback(limit = 100) {
  if (!supabase) return { data: [], error: new Error('NOT_CONFIGURED') };
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, name, role, rating, message, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  return { data: data || [], error };
}

export async function deleteAdminFeedback(id) {
  if (!supabase) return { error: new Error('NOT_CONFIGURED') };
  const { error } = await supabase.from(TABLE).delete().eq('id', id);
  return { error };
}
