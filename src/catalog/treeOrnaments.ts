export const HOLIDAY_REVEAL_DATE_ISO = '2026-12-31T23:59:59Z';

export type OrnamentTypeId =
  // 14 FREE Basic Ornaments
  | 'red_bauble'
  | 'gold_star'
  | 'mint_candy_cane'
  | 'mini_gift_box'
  | 'snowman_charm'
  | 'gingerbread_cookie'
  | 'silver_bell'
  | 'cozy_stocking'
  | 'snowflake_crystal'
  | 'pine_cone'
  | 'ribbon_bow'
  | 'angel_wing'
  | 'cozy_mitten'
  | 'paper_wish_lantern'
  // 6 Premium Luxury Items
  | 'diamond_crown_box'
  | 'shooting_star'
  | 'vexa_trophy'
  | 'neon_lightstick'
  | 'royal_velvet_chest'
  | 'fireworks_halo_topper';

export interface OrnamentCatalogItem {
  id: OrnamentTypeId;
  name: string;
  emoji: string;
  defaultColor: string;
  isPremium: boolean;
  isTopper?: boolean;
  unlockCostPuffs?: number;
  unlockCostHearts?: number;
  shortDesc: string;
}

export interface TreeOrnamentRecord {
  id: string;
  artist_id: string;
  sender_id: string;
  sender_name: string;
  ornament_type: OrnamentTypeId;
  is_premium: boolean;
  color_hex: string;
  letter_text: string;
  angle_deg: number;
  height_pct: number;
  is_unlocked: boolean;
  created_at: string;
}

export const FREE_ORNAMENTS: OrnamentCatalogItem[] = [
  { id: 'red_bauble', name: 'Ruby Gala Bauble', emoji: '🔴', defaultColor: '#C5304A', isPremium: false, shortDesc: 'Classic glossy holiday orb with champagne gold cap.' },
  { id: 'gold_star', name: 'Champagne Gold Star', emoji: '⭐', defaultColor: '#D9B978', isPremium: false, shortDesc: 'Five-point sculpted star shimmering in warm gold.' },
  { id: 'mint_candy_cane', name: 'Peppermint Cane', emoji: '🍬', defaultColor: '#E14B63', isPremium: false, shortDesc: 'Striped winter candy cane looped for any branch.' },
  { id: 'mini_gift_box', name: 'Ribbon Gift Box', emoji: '🎁', defaultColor: '#9D3448', isPremium: false, shortDesc: 'Wrapped keepsake cube tied with gold ribbon.' },
  { id: 'snowman_charm', name: 'Top-Hat Snowman', emoji: '⛄', defaultColor: '#B98AE8', isPremium: false, shortDesc: 'Cozy snowman charm with scarf and carrot nose.' },
  { id: 'gingerbread_cookie', name: 'Gingerbread Charm', emoji: '🍪', defaultColor: '#C87D4B', isPremium: false, shortDesc: 'Iced spiced cookie ornament with pearl buttons.' },
  { id: 'silver_bell', name: 'Winter Silver Bell', emoji: '🔔', defaultColor: '#D9B978', isPremium: false, shortDesc: 'Polished chiming bell with satin bow loop.' },
  { id: 'cozy_stocking', name: 'Holiday Stocking', emoji: '🧦', defaultColor: '#B8334A', isPremium: false, shortDesc: 'Plush velvet stocking trimmed in soft snow.' },
  { id: 'snowflake_crystal', name: 'Crystal Snowflake', emoji: '❄️', defaultColor: '#9BD7F7', isPremium: false, shortDesc: 'Faceted ice star catching winter moonlight.' },
  { id: 'pine_cone', name: 'Frosted Pine Cone', emoji: '🌲', defaultColor: '#7A5438', isPremium: false, shortDesc: 'Evergreen cone dusted with fresh winter snow.' },
  { id: 'ribbon_bow', name: 'Satin Gala Bow', emoji: '🎀', defaultColor: '#E88DAF', isPremium: false, shortDesc: 'Double-looped silk bow with knotted gold center.' },
  { id: 'angel_wing', name: 'Pearl Angel Wing', emoji: '🪽', defaultColor: '#EFE7DC', isPremium: false, shortDesc: 'Layered feather charm crowned with a tiny halo.' },
  { id: 'cozy_mitten', name: 'Velvet Mitten', emoji: '🧤', defaultColor: '#B98AE8', isPremium: false, shortDesc: 'Warm winter mitten with plush ivory cuff.' },
  { id: 'paper_wish_lantern', name: 'Paper Wish Lantern', emoji: '🏮', defaultColor: '#F3B664', isPremium: false, shortDesc: 'Glowing floating lantern carrying your silent wish.' },
];

export const PREMIUM_ORNAMENTS: OrnamentCatalogItem[] = [
  { id: 'diamond_crown_box', name: 'Diamond Crown Box', emoji: '💎', defaultColor: '#6D439E', isPremium: true, unlockCostPuffs: 2, unlockCostHearts: 18, shortDesc: 'Velvet jewel box topped with a glowing diamond crown.' },
  { id: 'shooting_star', name: 'Comet Shooting Star', emoji: '🌠', defaultColor: '#EFD69F', isPremium: true, unlockCostPuffs: 1, unlockCostHearts: 15, shortDesc: 'Luminous gold star trailing shimmering comet dust.' },
  { id: 'vexa_trophy', name: 'Mini VEXA Trophy', emoji: '🏆', defaultColor: '#D9B978', isPremium: true, unlockCostPuffs: 2, unlockCostHearts: 20, shortDesc: 'Sculpted awards chalice accented with orchid crystal.' },
  { id: 'neon_lightstick', name: 'Fandom Lightstick', emoji: '🪄', defaultColor: '#B98AE8', isPremium: true, unlockCostPuffs: 1, unlockCostHearts: 15, shortDesc: 'Glowing concert orb ringed in champagne gold.' },
  { id: 'royal_velvet_chest', name: 'Royal Velvet Chest', emoji: '👑', defaultColor: '#7A1E3A', isPremium: true, unlockCostPuffs: 2, unlockCostHearts: 20, shortDesc: 'Gilded arched keepsake trunk in royal velvet.' },
  { id: 'fireworks_halo_topper', name: 'Fireworks Halo Topper', emoji: '🎆', defaultColor: '#EFD69F', isPremium: true, isTopper: true, unlockCostPuffs: 3, unlockCostHearts: 25, shortDesc: 'Spinning golden ring halo crowned with radiant sparks.' },
];

export const ORNAMENT_MAP: Record<OrnamentTypeId, OrnamentCatalogItem> = Object.fromEntries(
  [...FREE_ORNAMENTS, ...PREMIUM_ORNAMENTS].map((item) => [item.id, item])
) as Record<OrnamentTypeId, OrnamentCatalogItem>;

export const WRAP_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#C5304A', label: 'Velvet Crimson' },
  { hex: '#D9B978', label: 'Champagne Gold' },
  { hex: '#B98AE8', label: 'Electric Orchid' },
  { hex: '#E88DAF', label: 'Rose Quartz' },
  { hex: '#1F6E54', label: 'Evergreen Gala' },
  { hex: '#7CC7F2', label: 'Winter Frost' },
  { hex: '#F1EAF3', label: 'Pearl Mist' },
  { hex: '#7A1E3A', label: 'Royal Wine' },
];

export const PROFILES_ADMIN_SQL = `-- VEXA 100: Profiles, Unique Username Lookup, Streaks & Admin Controls
alter table public.profiles
  add column if not exists username text,
  add column if not exists is_admin boolean not null default false,
  add column if not exists role text not null default 'member',
  add column if not exists tickets integer not null default 0,
  add column if not exists hearts integer not null default 0,
  add column if not exists puffs integer not null default 0,
  add column if not exists xp integer not null default 0,
  add column if not exists streak_days integer not null default 0,
  add column if not exists last_checkin_date text,
  add column if not exists share_streak_days integer not null default 0,
  add column if not exists last_share_date text;

create unique index if not exists profiles_username_lower_uidx
  on public.profiles (lower(username))
  where username is not null;

-- Secure username -> email lookup for Username + Password Sign In
create or replace function public.lookup_email_by_username(p_username text)
returns text
language sql
security definer
set search_path = public
as $$
  select email
  from public.profiles
  where lower(username) = lower(trim(p_username))
  limit 1;
$$;

grant execute on function public.lookup_email_by_username(text) to anon, authenticated;

-- Global season / admin toggles
create table if not exists public.vexa_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.vexa_settings enable row level security;

drop policy if exists "vexa_settings_read_all" on public.vexa_settings;
create policy "vexa_settings_read_all"
  on public.vexa_settings for select
  using (true);

drop policy if exists "vexa_settings_admin_write" on public.vexa_settings;
create policy "vexa_settings_admin_write"
  on public.vexa_settings for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and (p.is_admin = true or lower(p.email) = 'divyaam2008@gmail.com')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and (p.is_admin = true or lower(p.email) = 'divyaam2008@gmail.com')
    )
  );`;

export const TREE_ORNAMENTS_SQL = `-- VEXA 100: Artist-Isolated 3D Wishing Tree Ornaments
create table if not exists public.tree_ornaments (
  id uuid primary key default gen_random_uuid(),
  artist_id text not null,
  sender_id text not null,
  sender_name text not null,
  ornament_type text not null,
  is_premium boolean not null default false,
  color_hex text not null default '#D9B978',
  letter_text text not null,
  angle_deg double precision not null default 0,
  height_pct double precision not null default 50,
  is_unlocked boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists tree_ornaments_artist_idx
  on public.tree_ornaments (artist_id, created_at asc);

alter table public.tree_ornaments enable row level security;

drop policy if exists "tree_ornaments_public_read" on public.tree_ornaments;
create policy "tree_ornaments_public_read"
  on public.tree_ornaments for select
  using (true);

drop policy if exists "tree_ornaments_auth_insert" on public.tree_ornaments;
create policy "tree_ornaments_auth_insert"
  on public.tree_ornaments for insert
  with check (auth.uid() is not null);

drop policy if exists "tree_ornaments_admin_update" on public.tree_ornaments;
create policy "tree_ornaments_admin_update"
  on public.tree_ornaments for update
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and (p.is_admin = true or lower(p.email) = 'divyaam2008@gmail.com')
    )
  );

drop policy if exists "tree_ornaments_admin_delete" on public.tree_ornaments;
create policy "tree_ornaments_admin_delete"
  on public.tree_ornaments for delete
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and (p.is_admin = true or lower(p.email) = 'divyaam2008@gmail.com')
    )
  );

alter publication supabase_realtime add table public.tree_ornaments;`;
