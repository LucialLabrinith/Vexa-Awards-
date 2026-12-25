import { createClient, type User as SupabaseUser } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const ADMIN_EMAIL =
  (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.trim().toLowerCase() ||
  'divyaam2008@gmail.com';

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
  is_admin?: boolean;
  tickets?: number;
  free_tickets?: number;
  purchased_tickets?: number;
  hearts: number;
  puffs: number;
  xp: number;
  welcome_grant_claimed: boolean;
  is_subscriber?: boolean;
  is_vip?: boolean;
  streak_days?: number;
  last_checkin?: string | null;
  last_share_date?: string | null;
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

export async function checkUsernameAvailableInSupabase(username: string): Promise<boolean> {
  if (!supabase) return true;
  const clean = username.trim().toLowerCase().replace(/^@+/, '');
  if (!clean) return false;
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .ilike('username', clean)
      .limit(1);
    if (error) return true;
    return !data || data.length === 0;
  } catch {
    return true;
  }
}

export async function lookupEmailByUsernameInSupabase(username: string): Promise<string | null> {
  if (!supabase) return null;
  const clean = username.trim().toLowerCase().replace(/^@+/, '');
  if (!clean) return null;
  try {
    // Prefer SECURITY DEFINER RPC (safe for unauthenticated sign-in lookup)
    const { data: rpcEmail, error: rpcErr } = await supabase.rpc('get_email_by_username', {
      p_username: clean,
    });
    if (!rpcErr && typeof rpcEmail === 'string' && rpcEmail.includes('@')) {
      return rpcEmail.trim().toLowerCase();
    }
    // Fallback direct lookup (works if profiles SELECT policy permits)
    const { data, error } = await supabase
      .from('profiles')
      .select('email')
      .ilike('username', clean)
      .maybeSingle();
    if (!error && data && typeof data.email === 'string' && data.email.includes('@')) {
      return data.email.trim().toLowerCase();
    }
  } catch {
    // Return null so caller falls back gracefully
  }
  return null;
}

export async function signUpWithSupabaseEmail(
  email: string,
  password: string,
  metadata: { displayName: string; username: string; country: string; dateOfBirth: string; isMinor: boolean }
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
        username: metadata.username.trim().toLowerCase().replace(/^@+/, ''),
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
  meta?: { displayName?: string; username?: string; country?: string; dateOfBirth?: string; isMinor?: boolean }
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
    const row = existing as SupabaseProfileRow;
    const isOwner = Boolean(row.email && row.email.toLowerCase() === ADMIN_EMAIL);
    return {
      profile: isOwner ? { ...row, is_admin: true, role: 'admin' } : row,
      isNew: false,
    };
  }

  const userMeta = supaUser.user_metadata || {};
  const email = (supaUser.email || '').trim().toLowerCase();
  const isOwner = email === ADMIN_EMAIL;
  const cleanUsername = (
    meta?.username ||
    (userMeta.username as string) ||
    ''
  )
    .trim()
    .toLowerCase()
    .replace(/^@+/, '');

  const newRow = {
    id: supaUser.id,
    email: supaUser.email || '',
    username: cleanUsername || null,
    display_name:
      meta?.displayName ||
      (userMeta.full_name as string) ||
      (userMeta.name as string) ||
      (userMeta.display_name as string) ||
      cleanUsername ||
      (supaUser.email || 'member').split('@')[0],
    avatar_url: (userMeta.avatar_url as string) || null,
    country: meta?.country || (userMeta.country as string) || 'Thailand',
    date_of_birth: meta?.dateOfBirth || (userMeta.date_of_birth as string) || null,
    is_minor: Boolean(meta?.isMinor ?? userMeta.is_minor ?? false),
    role: isOwner ? ('admin' as const) : ('member' as const),
    is_admin: isOwner,
    free_tickets: 10,
    hearts: 15,
    puffs: 3,
    xp: 0,
    welcome_grant_claimed: true,
    is_subscriber: false,
    is_vip: false,
    streak_days: 0,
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

export async function updateSupabaseProfileFields(
  userId: string,
  patch: Partial<
    Pick<
      SupabaseProfileRow,
      | 'display_name'
      | 'username'
      | 'country'
      | 'hearts'
      | 'free_tickets'
      | 'purchased_tickets'
      | 'puffs'
      | 'xp'
      | 'is_vip'
      | 'is_admin'
      | 'role'
      | 'streak_days'
      | 'last_checkin'
      | 'last_share_date'
    >
  >
): Promise<boolean> {
  if (!supabase || !userId || userId === 'guest-local') return false;
  try {
    const { error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId);
    return !error;
  } catch {
    return false;
  }
}

export async function fetchAllSupabaseProfiles(query = ''): Promise<SupabaseProfileRow[]> {
  if (!supabase) return [];
  try {
    let q = supabase.from('profiles').select('*').order('xp', { ascending: false }).limit(100);
    const trimmed = query.trim();
    if (trimmed) {
      const safe = trimmed.replace(/[%,()]/g, '');
      if (safe) {
        q = q.or(`username.ilike.%${safe}%,email.ilike.%${safe}%,display_name.ilike.%${safe}%`);
      }
    }
    const { data, error } = await q;
    if (error || !Array.isArray(data)) return [];
    return data as SupabaseProfileRow[];
  } catch {
    return [];
  }
}

export async function saveSupabaseSetting(key: string, value: unknown): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('vexa_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' });
    return !error;
  } catch {
    return false;
  }
}

export async function fetchSupabaseSetting<T = unknown>(key: string): Promise<T | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('vexa_settings')
      .select('value')
      .eq('key', key)
      .maybeSingle();
    if (error || !data) return null;
    return data.value as T;
  } catch {
    return null;
  }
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
