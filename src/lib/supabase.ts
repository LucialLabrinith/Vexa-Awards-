import { createClient, type User as SupabaseUser } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export interface SupabaseProfileRow {
  id: string;
  email: string;
  display_name: string;
  username?: string | null;
  avatar_url?: string | null;
  country: string;
  date_of_birth?: string | null;
  is_minor: boolean;
  role: 'member' | 'admin';
  tickets?: number;
  free_tickets?: number;
  purchased_tickets?: number;
  hearts: number;
  puffs: number;
  xp: number;
  welcome_grant_claimed: boolean;
  is_subscriber?: boolean;
  is_vip?: boolean;
}

export async function signInWithSupabaseGoogle() {
  if (!supabase) {
    throw new Error('Supabase environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured.');
  }
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
}

export async function signUpWithSupabaseEmail(
  email: string,
  password: string,
  metadata: { displayName: string; country: string; dateOfBirth: string; isMinor: boolean }
) {
  if (!supabase) {
    throw new Error('Supabase environment variables are not configured.');
  }
  return supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: window.location.origin,
      data: {
        display_name: metadata.displayName.trim(),
        country: metadata.country,
        date_of_birth: metadata.dateOfBirth,
        is_minor: metadata.isMinor,
      },
    },
  });
}

export async function signInWithSupabaseEmail(email: string, password: string) {
  if (!supabase) {
    throw new Error('Supabase environment variables are not configured.');
  }
  return supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
}

export async function ensureSupabaseProfile(
  supaUser: SupabaseUser,
  meta?: { displayName?: string; country?: string; dateOfBirth?: string; isMinor?: boolean }
): Promise<{ profile: SupabaseProfileRow; isNew: boolean }> {
  if (!supabase) {
    throw new Error('Supabase client is not initialized.');
  }

  const { data: existing, error: fetchError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', supaUser.id)
    .maybeSingle();

  if (fetchError) throw fetchError;

  if (existing) {
    return {
      profile: existing as SupabaseProfileRow,
      isNew: false,
    };
  }

  const userMeta = supaUser.user_metadata || {};
  const newRow = {
    id: supaUser.id,
    email: supaUser.email || '',
    display_name:
      meta?.displayName ||
      (userMeta.full_name as string) ||
      (userMeta.name as string) ||
      (userMeta.display_name as string) ||
      (supaUser.email || 'member').split('@')[0],
    avatar_url: (userMeta.avatar_url as string) || null,
    country: meta?.country || (userMeta.country as string) || 'Thailand',
    date_of_birth: meta?.dateOfBirth || (userMeta.date_of_birth as string) || null,
    is_minor: Boolean(meta?.isMinor ?? userMeta.is_minor ?? false),
    role: 'member' as const,
    free_tickets: 10,
    hearts: 10,
    puffs: 3,
    xp: 0,
    welcome_grant_claimed: true,
    is_subscriber: false,
  };

  const { data: inserted, error: insertError } = await supabase
    .from('profiles')
    .insert(newRow)
    .select('*')
    .single();

  if (insertError) throw insertError;

  return {
    profile: inserted as SupabaseProfileRow,
    isNew: true,
  };
}

export async function fetchSupabaseProfile(userId: string): Promise<SupabaseProfileRow | null> {
  if (!supabase || !userId || userId === 'guest-local') return null;

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return (data as SupabaseProfileRow) || null;
}

export function subscribeToSupabaseProfile(
  userId: string,
  onUpdate: (row: SupabaseProfileRow) => void
): () => void {
  if (!supabase || !userId || userId === 'guest-local') {
    return () => {};
  }

  const client = supabase;
  const channel = client
    .channel(`profile-wallet-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'profiles',
        filter: `id=eq.${userId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onUpdate(payload.new as SupabaseProfileRow);
        }
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
