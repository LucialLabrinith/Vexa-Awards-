import { isSupabaseConfigured, supabase } from './supabase';
import type { TreeOrnamentRecord } from '../catalog/treeOrnaments';

const LOCAL_STORAGE_KEY = 'vexa_tree_ornaments_v1';

function readLocalAll(): TreeOrnamentRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TreeOrnamentRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAll(items: TreeOrnamentRecord[]) {
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Computes an open golden-angle spiral coordinate (angle_deg, height_pct) on the tree cone
 * so ornaments orbit realistically around the tree without overlapping each other.
 */
export function computeOpenSpiralSlot(
  existing: TreeOrnamentRecord[],
  isTopper = false
): { angle_deg: number; height_pct: number } {
  if (isTopper) {
    return { angle_deg: 0, height_pct: 96 };
  }
  const idx = existing.filter((o) => o.height_pct < 93).length;
  const goldenAngle = 137.508;
  const angle_deg = (idx * goldenAngle + 22) % 360;
  // Distribute smoothly across heights 16% to 84% spiraling upward & repeating cleanly
  const normalized = (idx * 0.23 + 0.08) % 1;
  const height_pct = Math.round((16 + normalized * 68) * 10) / 10;
  return { angle_deg: Math.round(angle_deg * 10) / 10, height_pct };
}

/**
 * Strict per-artist fetch: ONLY returns ornaments where artist_id === artistId.
 */
export async function fetchTreeOrnamentsForArtist(
  artistId: string
): Promise<TreeOrnamentRecord[]> {
  if (!artistId) return [];

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('tree_ornaments')
        .select('*')
        .eq('artist_id', artistId)
        .order('created_at', { ascending: true });

      if (!error && Array.isArray(data)) {
        // Also merge any unsynced local items for this exact artist
        const localOnly = readLocalAll().filter(
          (l) => l.artist_id === artistId && !data.some((d) => d.id === l.id)
        );
        return [...(data as TreeOrnamentRecord[]), ...localOnly];
      }
    } catch {
      // Fall through cleanly to localStorage
    }
  }

  return readLocalAll().filter((item) => item.artist_id === artistId);
}

export async function saveTreeOrnament(
  record: TreeOrnamentRecord
): Promise<TreeOrnamentRecord> {
  // Always persist locally strictly scoped by artist_id for instant UX & offline fallback
  const existing = readLocalAll();
  writeLocalAll([...existing.filter((x) => x.id !== record.id), record]);

  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('tree_ornaments')
        .insert({
          id: record.id,
          artist_id: record.artist_id,
          sender_id: record.sender_id,
          sender_name: record.sender_name,
          ornament_type: record.ornament_type,
          is_premium: record.is_premium,
          color_hex: record.color_hex,
          letter_text: record.letter_text,
          angle_deg: record.angle_deg,
          height_pct: record.height_pct,
          is_unlocked: record.is_unlocked,
          created_at: record.created_at,
        })
        .select('*')
        .single();

      if (!error && data) {
        return data as TreeOrnamentRecord;
      }
    } catch {
      // Keep localStorage copy safely
    }
  }

  return record;
}

export async function setArtistTreeUnlocked(
  artistId: string,
  unlocked: boolean
): Promise<void> {
  const existing = readLocalAll().map((item) =>
    item.artist_id === artistId ? { ...item, is_unlocked: unlocked } : item
  );
  writeLocalAll(existing);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('tree_ornaments')
        .update({ is_unlocked: unlocked })
        .eq('artist_id', artistId);
    } catch {
      // Ignore if RLS blocks non-admin remote update
    }
  }
}

export async function fetchAllTreeOrnaments(): Promise<TreeOrnamentRecord[]> {
  const local = readLocalAll();
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from('tree_ornaments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (!error && Array.isArray(data)) {
        const localOnly = local.filter((l) => !data.some((d) => d.id === l.id));
        return [...(data as TreeOrnamentRecord[]), ...localOnly];
      }
    } catch {
      // Fall back to local cache
    }
  }
  return local.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function deleteTreeOrnament(ornamentId: string): Promise<boolean> {
  const next = readLocalAll().filter((item) => item.id !== ornamentId);
  writeLocalAll(next);

  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase
        .from('tree_ornaments')
        .delete()
        .eq('id', ornamentId);
      if (error) return false;
    } catch {
      return false;
    }
  }
  return true;
}

export async function setGlobalTreesUnlocked(unlocked: boolean): Promise<void> {
  const next = readLocalAll().map((item) => ({ ...item, is_unlocked: unlocked }));
  writeLocalAll(next);

  if (isSupabaseConfigured && supabase) {
    try {
      await supabase
        .from('tree_ornaments')
        .update({ is_unlocked: unlocked })
        .neq('id', '00000000-0000-0000-0000-000000000000');
    } catch {
      // Ignore if RLS blocks non-admin update
    }
  }
}

export function subscribeToArtistTreeOrnaments(
  artistId: string,
  onInsert: (row: TreeOrnamentRecord) => void,
  onUpdate: (row: TreeOrnamentRecord) => void
): () => void {
  if (!isSupabaseConfigured || !supabase || !artistId) {
    return () => {};
  }

  const client = supabase;
  const channel = client
    .channel(`tree-ornaments-${artistId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'tree_ornaments',
        filter: `artist_id=eq.${artistId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onInsert(payload.new as TreeOrnamentRecord);
        }
      }
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'tree_ornaments',
        filter: `artist_id=eq.${artistId}`,
      },
      (payload) => {
        if (payload.new && typeof payload.new === 'object') {
          onUpdate(payload.new as TreeOrnamentRecord);
        }
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}
