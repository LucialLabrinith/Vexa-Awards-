import React, { useEffect, useMemo, useState } from 'react';
import {
  Shield,
  Check,
  X,
  Sparkles,
  Palette,
  Crown,
  Users,
  Trees,
  Calendar,
  Megaphone,
  Search,
  Trash2,
  Star,
  Lock,
  Unlock,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import { VexaAwardsEmblem, VexaCommunityEmblem, VexaLogo } from './VexaLogo';
import {
  COUNTRY_FLAGS,
  getArtistEntryType,
  type Artist,
  type VexaCountry,
} from '../types/vexa';
import {
  fetchAllSupabaseProfiles,
  isSupabaseConfigured,
  updateSupabaseProfileFields,
  type SupabaseProfileRow,
} from '../lib/supabase';
import {
  deleteTreeOrnament,
  fetchAllTreeOrnaments,
  setArtistTreeUnlocked,
} from '../lib/treeOrnamentsStore';
import type { TreeOrnamentRecord } from '../catalog/treeOrnaments';
import { readLocalAccounts, writeLocalAccounts, type LocalRegisteredAccount } from '../utils/localAuth';

type AdminTab = 'artists' | 'season' | 'communities' | 'trees' | 'users' | 'moderation';

const COUNTRIES: VexaCountry[] = [
  'Thailand',
  'South Korea',
  'China',
  'Taiwan',
  'Japan',
  'Philippines',
  'Indonesia',
];

export const AdminPage: React.FC = () => {
  const {
    isSuperAdmin,
    user,
    artists,
    adminUpdateArtist,
    adminDeleteArtist,
    communities,
    packages,
    adminUpdatePackage,
    adminDeleteCommunityPost,
    seasonConfig,
    updateSeasonConfig,
    adminToggleGlobalLettersUnlocked,
    adminApplyWalletDelta,
    letters,
    letterReports,
    letterModerationLogs,
    letterRevealDate,
    isLettersRevealed,
    setLetterRevealDate,
    letterBonusAwardedArtistId,
    awardMostLettersWinner,
    moderateLetter,
    resolveLetterReport,
    photoSubmissions,
    reviewPhotoSubmission,
    paymentConfig,
    updateAdminPaymentConfig,
    adminLogs,
    addCategory,
    grantPromoVotesToSpecialWinner,
    pushToast,
  } = useVexa();
  const {
    christmasEnabled,
    toggleChristmas,
    treeContributions,
    moderateTreeContribution,
  } = useChristmas();

  const [activeTab, setActiveTab] = useState<AdminTab>('artists');

  // Artists manager state
  const [artistQuery, setArtistQuery] = useState('');
  const [artistTypeFilter, setArtistTypeFilter] = useState<'all' | 'solo' | 'group' | 'couple' | 'fan'>('all');
  const [editingArtistId, setEditingArtistId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<Artist>>({});

  // Season / Events state
  const [seasonEndInput, setSeasonEndInput] = useState(
    (seasonConfig.seasonEndDate || '2027-01-24T23:59:59Z').slice(0, 16)
  );
  const [catTitle, setCatTitle] = useState('');
  const [revealInput, setRevealInput] = useState(letterRevealDate.slice(0, 16));
  const [modReason, setModReason] = useState<Record<string, string>>({});

  // Billboard drives state
  const [pkgDrafts, setPkgDrafts] = useState<Record<string, { goalUsd: string; raisedUsd: string }>>({});

  // 3D Tree Ornaments state
  const [ornaments, setOrnaments] = useState<TreeOrnamentRecord[]>([]);
  const [ornLoading, setOrnLoading] = useState(false);
  const [treeUnlockArtistId, setTreeUnlockArtistId] = useState(artists[0]?.id || '');

  // Users manager state
  const [userQuery, setUserQuery] = useState('');
  const [remoteProfiles, setRemoteProfiles] = useState<SupabaseProfileRow[]>([]);
  const [localAccounts, setLocalAccounts] = useState<LocalRegisteredAccount[]>([]);
  const [walletDeltas, setWalletDeltas] = useState<Record<string, { tickets: string; hearts: string; puffs: string }>>({});

  useEffect(() => {
    if (!isSuperAdmin) return;
    if (activeTab === 'trees') {
      setOrnLoading(true);
      void fetchAllTreeOrnaments().then((rows) => {
        setOrnaments(rows);
        setOrnLoading(false);
      });
    }
    if (activeTab === 'users') {
      setLocalAccounts(readLocalAccounts());
      if (isSupabaseConfigured) {
        void fetchAllSupabaseProfiles(userQuery).then(setRemoteProfiles);
      }
    }
  }, [activeTab, isSuperAdmin, userQuery]);

  const filteredArtists = useMemo(() => {
    const q = artistQuery.trim().toLowerCase();
    return artists.filter((a) => {
      const t = getArtistEntryType(a);
      if (artistTypeFilter === 'fan' && !a.isFanAdded) return false;
      if (artistTypeFilter !== 'all' && artistTypeFilter !== 'fan' && t !== artistTypeFilter) return false;
      if (q && !a.name.toLowerCase().includes(q) && !a.country.toLowerCase().includes(q) && !a.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [artists, artistQuery, artistTypeFilter]);

  if (!isSuperAdmin) {
    return (
      <div className="vexa-panel rounded-2xl p-10 text-center max-w-lg mx-auto space-y-4">
        <Shield className="mx-auto h-9 w-9 text-[#E88DAF]" />
        <h1 className="font-display text-3xl font-semibold">Owner Access Only</h1>
        <p className="text-xs vexa-text-muted leading-relaxed">
          The Super-Admin Command Center is strictly restricted to the platform owner email or accounts marked <code>is_admin = true</code> in Supabase.
        </p>
      </div>
    );
  }

  const startEditArtist = (a: Artist) => {
    setEditingArtistId(a.id);
    setEditDraft({
      name: a.name,
      country: a.country,
      category: a.category,
      entry_type: getArtistEntryType(a),
      image_url: a.image_url,
      free_votes: a.free_votes,
      paid_votes: a.paid_votes,
      puffs_count: a.puffs_count,
      isFeatured: Boolean(a.isFeatured),
      isApproved: a.isApproved !== false,
    });
  };

  const saveEditArtist = () => {
    if (!editingArtistId) return;
    adminUpdateArtist(editingArtistId, editDraft);
    setEditingArtistId(null);
    setEditDraft({});
  };

  const handleAdjustRemoteUser = async (
    row: SupabaseProfileRow,
    patch: Partial<SupabaseProfileRow>
  ) => {
    const ok = await updateSupabaseProfileFields(row.id, patch);
    if (ok) {
      setRemoteProfiles((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, ...patch } : r))
      );
      pushToast(`Updated @${row.username || row.email}.`, 'gold');
    } else {
      pushToast('Could not update profile in Supabase (check RLS admin policy).', 'rose');
    }
  };

  const handleAdjustLocalUser = (
    acct: LocalRegisteredAccount,
    patch: Partial<LocalRegisteredAccount>
  ) => {
    const next = readLocalAccounts().map((a) =>
      a.id === acct.id ? { ...a, ...patch } : a
    );
    writeLocalAccounts(next);
    setLocalAccounts(next);
    if (user?.id === acct.id) {
      adminApplyWalletDelta({
        hearts: (patch.hearts ?? acct.hearts) - acct.hearts,
        freeTickets: (patch.freeTickets ?? acct.freeTickets) - acct.freeTickets,
        puffs: (patch.puffs ?? acct.puffs) - acct.puffs,
      });
    } else {
      pushToast(`Updated local account @${acct.username}.`, 'gold');
    }
  };

  return (
    <div className="space-y-7 vexa-page-enter">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#D9B978] inline-flex items-center gap-1.5">
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Owner Verified · Super-Admin Command Center</span>
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold">VEXA 100 Control Room</h1>
          <p className="mt-1 text-xs vexa-text-muted">
            Signed in as <strong>{user?.email}</strong> · Live platform controls persisted to {isSupabaseConfigured ? 'Supabase & local cache' : 'local preview storage'}.
          </p>
        </div>
        <button
          type="button"
          onClick={toggleChristmas}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#174C3A] border border-[#D9B978]/50 px-4 text-xs font-semibold text-[#EFD69F] cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>Winter Premiere: {christmasEnabled ? 'ON' : 'OFF'}</span>
        </button>
      </header>

      {/* Tab Navigation */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl border border-[#D9B978]/35 bg-[#1B1326]/90">
        {(
          [
            { id: 'artists', label: `Artists, Groups & Couples (${artists.length})`, icon: Star },
            { id: 'season', label: 'Season & 1v1 Clash', icon: Calendar },
            { id: 'communities', label: 'Communities & Billboards', icon: Megaphone },
            { id: 'trees', label: '3D Tree Letters & Reveal', icon: Trees },
            { id: 'users', label: 'Users & Wallets', icon: Users },
            { id: 'moderation', label: 'Queue & Audit Logs', icon: Shield },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[#D9B978] text-[#17121F]'
                  : 'text-[#C7B7D4] hover:bg-[#30203C] hover:text-white'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* 1. ARTISTS, GROUPS & COUPLES MANAGER */}
      {activeTab === 'artists' && (
        <section className="vexa-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold">Artists, Groups &amp; Couples Manager</h2>
              <p className="text-xs vexa-text-muted">
                Edit any nominee&apos;s name, country, <code>entry_type</code> (Solo / Group / Couple), photo URL, featured pin, or audited vote counts. Public &ldquo;+ Add Your Artist&rdquo; remains enabled for logged-in fans.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 vexa-text-muted" />
              <input
                type="text"
                value={artistQuery}
                onChange={(e) => setArtistQuery(e.target.value)}
                placeholder="Search name, country, category…"
                className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([
              ['all', 'All'],
              ['solo', 'Solo'],
              ['group', 'Groups'],
              ['couple', 'Couples'],
              ['fan', 'Fan-Nominated'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setArtistTypeFilter(id)}
                className={`h-8 rounded-lg px-3 text-[11px] font-semibold cursor-pointer ${
                  artistTypeFilter === id
                    ? 'bg-[#B98AE8] text-[#17121F]'
                    : 'border border-[var(--vexa-border)] vexa-text-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="divide-y divide-[var(--vexa-border)] max-h-[540px] overflow-y-auto pr-1">
            {filteredArtists.slice(0, 80).map((a) => {
              const isEditing = editingArtistId === a.id;
              const entryType = getArtistEntryType(a);
              return (
                <div key={a.id} className="py-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold flex flex-wrap items-center gap-2">
                        <span>{a.name}</span>
                        <span className="rounded bg-[#30203C] px-2 py-0.5 text-[10px] uppercase tracking-wider text-[#DFC4FA]">
                          {entryType}
                        </span>
                        {a.isFeatured && (
                          <span className="rounded bg-[#D9B978]/20 px-2 py-0.5 text-[10px] font-semibold text-[#EFD69F]">
                            ★ Featured
                          </span>
                        )}
                        {a.isFanAdded && (
                          <span className="rounded bg-[#E88DAF]/20 px-2 py-0.5 text-[10px] font-semibold text-[#FBD3E2]">
                            Fan-Added
                          </span>
                        )}
                      </p>
                      <p className="text-[11px] vexa-text-muted">
                        {COUNTRY_FLAGS[a.country]} {a.country} · {a.category} · Free: {a.free_votes.toLocaleString()} · Paid: {a.paid_votes.toLocaleString()} · Puffs: {a.puffs_count.toLocaleString()}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => adminUpdateArtist(a.id, { isFeatured: !a.isFeatured })}
                        className="h-8 rounded-lg border border-[#D9B978]/45 px-2.5 text-[11px] font-semibold text-[#EFD69F] cursor-pointer"
                      >
                        {a.isFeatured ? 'Unpin' : 'Feature'}
                      </button>
                      <button
                        type="button"
                        onClick={() => (isEditing ? setEditingArtistId(null) : startEditArtist(a))}
                        className="h-8 rounded-lg bg-[#B98AE8]/20 border border-[#B98AE8]/50 px-2.5 text-[11px] font-semibold text-[#DFC4FA] cursor-pointer"
                      >
                        {isEditing ? 'Cancel' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => adminDeleteArtist(a.id)}
                        aria-label={`Delete ${a.name}`}
                        className="h-8 w-8 rounded-lg bg-[#9D3448]/80 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="rounded-xl border border-[#D9B978]/35 bg-[#140E1D] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                      <input
                        type="text"
                        value={editDraft.name || ''}
                        onChange={(e) => setEditDraft((p) => ({ ...p, name: e.target.value }))}
                        placeholder="Name"
                        className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5"
                      />
                      <select
                        value={editDraft.entry_type || 'solo'}
                        onChange={(e) =>
                          setEditDraft((p) => ({
                            ...p,
                            entry_type: e.target.value as 'solo' | 'group' | 'couple',
                          }))
                        }
                        className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5"
                      >
                        <option value="solo">Solo Artist</option>
                        <option value="group">Music / Idol Group</option>
                        <option value="couple">On-Screen Couple</option>
                      </select>
                      <select
                        value={editDraft.country || 'Thailand'}
                        onChange={(e) =>
                          setEditDraft((p) => ({ ...p, country: e.target.value as VexaCountry }))
                        }
                        className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5"
                      >
                        {COUNTRIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editDraft.category || ''}
                        onChange={(e) => setEditDraft((p) => ({ ...p, category: e.target.value }))}
                        placeholder="Category"
                        className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5"
                      />
                      <input
                        type="url"
                        value={editDraft.image_url || ''}
                        onChange={(e) => setEditDraft((p) => ({ ...p, image_url: e.target.value }))}
                        placeholder="Photo URL (https://...)"
                        className="h-9 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 sm:col-span-2"
                      />
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={editDraft.free_votes ?? 0}
                          onChange={(e) => setEditDraft((p) => ({ ...p, free_votes: Number(e.target.value) || 0 }))}
                          aria-label="Free votes"
                          placeholder="Free votes"
                          className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                        />
                        <input
                          type="number"
                          value={editDraft.paid_votes ?? 0}
                          onChange={(e) => setEditDraft((p) => ({ ...p, paid_votes: Number(e.target.value) || 0 }))}
                          aria-label="Paid votes"
                          placeholder="Paid votes"
                          className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                        />
                      </div>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={editDraft.puffs_count ?? 0}
                          onChange={(e) => setEditDraft((p) => ({ ...p, puffs_count: Number(e.target.value) || 0 }))}
                          aria-label="Puffs count"
                          placeholder="Puffs"
                          className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                        />
                        <button
                          type="button"
                          onClick={saveEditArtist}
                          className="h-9 rounded-lg bg-[#D9B978] px-4 font-semibold text-[#17121F] cursor-pointer shrink-0"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. SEASON, EVENTS & 1v1 CLASH CONTROLLER */}
      {activeTab === 'season' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">24-Hour Million Vote Challenge</h2>
            <p className="text-xs vexa-text-muted">
              Toggle the special-event challenge ON/OFF and trigger the +1,000,000 Bonus Votes award to the daily leader.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => updateSeasonConfig({ millionVoteEnabled: !seasonConfig.millionVoteEnabled })}
                className={`h-10 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                  seasonConfig.millionVoteEnabled
                    ? 'bg-[#174C3A] border border-[#4ADE80]/60 text-[#4ADE80]'
                    : 'bg-[#4B1622] border border-[#E88DAF]/60 text-[#FBD3E2]'
                }`}
              >
                Challenge: {seasonConfig.millionVoteEnabled ? 'ON (LIVE)' : 'OFF (PAUSED)'}
              </button>
              <button
                type="button"
                onClick={grantPromoVotesToSpecialWinner}
                className="h-10 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
              >
                Award +1,000,000 Bonus Votes
              </button>
            </div>
          </div>

          <div className="vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">30-Day Season End Date</h2>
            <input
              type="datetime-local"
              value={seasonEndInput}
              onChange={(e) => setSeasonEndInput(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
            />
            <button
              type="button"
              onClick={() => updateSeasonConfig({ seasonEndDate: new Date(seasonEndInput).toISOString() })}
              className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
            >
              Save Season End Date
            </button>
          </div>

          <div className="vexa-panel rounded-2xl p-6 space-y-4 lg:col-span-2">
            <h2 className="font-display text-2xl font-semibold">Active 1v1 Fandom Clash Pair</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] vexa-text-muted mb-1">Contender A</label>
                <select
                  value={seasonConfig.clashArtistAId}
                  onChange={(e) => updateSeasonConfig({ clashArtistAId: e.target.value })}
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                >
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({getArtistEntryType(a)})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] vexa-text-muted mb-1">Contender B</label>
                <select
                  value={seasonConfig.clashArtistBId}
                  onChange={(e) => updateSeasonConfig({ clashArtistBId: e.target.value })}
                  className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
                >
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>{a.name} ({getArtistEntryType(a)})</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!catTitle.trim()) return;
              addCategory({
                title: catTitle.trim(),
                description: 'Admin-configured 2026 category.',
                campaignStatus: 'Active',
                startDate: 'Dec 24, 2026',
                endDate: 'Jan 24, 2027',
                filter: 'all',
                rules: 'Standard 31-day audited ticket rules apply. Nominees start at 0 votes.',
              });
              setCatTitle('');
            }}
            className="vexa-panel rounded-2xl p-6 space-y-3 lg:col-span-2"
          >
            <h2 className="font-display text-2xl font-semibold">Add Award Category</h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={catTitle}
                onChange={(e) => setCatTitle(e.target.value)}
                placeholder="Category title…"
                className="h-10 flex-1 min-w-[220px] rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
              />
              <button type="submit" className="h-10 rounded-lg bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] cursor-pointer">
                Publish Category
              </button>
            </div>
          </form>
        </section>
      )}

      {/* 3. COMMUNITIES & BILLBOARD DRIVES MANAGER */}
      {activeTab === 'communities' && (
        <section className="space-y-6">
          <div className="vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Billboard Drives Manager</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {packages.map((pkg) => {
                const draft = pkgDrafts[pkg.id] || {
                  goalUsd: String(pkg.goalUsd),
                  raisedUsd: String(pkg.raisedUsd),
                };
                return (
                  <div key={pkg.id} className="rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-4 space-y-3 text-xs">
                    <p className="font-semibold text-sm text-[#EFD69F]">{pkg.title}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] vexa-text-muted mb-0.5">Goal ($)</label>
                        <input
                          type="number"
                          value={draft.goalUsd}
                          onChange={(e) =>
                            setPkgDrafts((p) => ({
                              ...p,
                              [pkg.id]: { ...draft, goalUsd: e.target.value },
                            }))
                          }
                          className="h-8 w-full rounded border border-[var(--vexa-border)] bg-[#140F1D] px-2"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] vexa-text-muted mb-0.5">Raised ($)</label>
                        <input
                          type="number"
                          value={draft.raisedUsd}
                          onChange={(e) =>
                            setPkgDrafts((p) => ({
                              ...p,
                              [pkg.id]: { ...draft, raisedUsd: e.target.value },
                            }))
                          }
                          className="h-8 w-full rounded border border-[var(--vexa-border)] bg-[#140F1D] px-2"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        adminUpdatePackage(pkg.id, {
                          goalUsd: Math.max(1, Number(draft.goalUsd) || pkg.goalUsd),
                          raisedUsd: Math.max(0, Number(draft.raisedUsd) || 0),
                        })
                      }
                      className="h-8 w-full rounded-lg bg-[#D9B978] text-[#17121F] font-semibold cursor-pointer"
                    >
                      Save Drive Totals
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">Community Chat Moderation</h2>
            <div className="space-y-4 max-h-[420px] overflow-y-auto pr-1">
              {communities.slice(0, 12).map((c) => (
                <div key={c.id} className="rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#D9B978]">{c.name} ({c.artistName})</p>
                  {c.posts.length === 0 ? (
                    <p className="text-[11px] vexa-text-muted">No posts in this community.</p>
                  ) : (
                    c.posts.map((post) => (
                      <div key={post.id} className="flex items-start justify-between gap-3 text-xs border-t border-[var(--vexa-border)] pt-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-[#E88DAF]">{post.author} <span className="text-[10px] vexa-text-muted">{post.createdAt}</span></p>
                          <p className="vexa-text-muted break-words">{post.content}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => adminDeleteCommunityPost(c.id, post.id)}
                          aria-label="Delete message"
                          className="h-7 w-7 shrink-0 rounded bg-[#9D3448]/80 text-white flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. 3D TREE LETTERS & REVEAL SWITCH */}
      {activeTab === 'trees' && (
        <section className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="vexa-panel-gold rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-semibold">Global Holiday Letter Reveal</h2>
              <p className="text-xs vexa-text-muted">
                Current state:{' '}
                <strong className={isLettersRevealed ? 'text-[#4ADE80]' : 'text-[#EFD69F]'}>
                  {isLettersRevealed ? 'UNLOCKED' : 'LOCKED UNTIL REVEAL DAY'}
                </strong>
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void adminToggleGlobalLettersUnlocked(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#174C3A] border border-[#4ADE80]/60 px-4 text-xs font-semibold text-[#4ADE80] cursor-pointer"
                >
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Unlock All Trees</span>
                </button>
                <button
                  type="button"
                  onClick={() => void adminToggleGlobalLettersUnlocked(false)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#4B1622] border border-[#E88DAF]/60 px-4 text-xs font-semibold text-[#FBD3E2] cursor-pointer"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Lock All Trees</span>
                </button>
              </div>
              <div className="pt-2 border-t border-[var(--vexa-border)] flex flex-wrap items-center gap-2">
                <select
                  value={treeUnlockArtistId}
                  onChange={(e) => setTreeUnlockArtistId(e.target.value)}
                  className="h-9 flex-1 min-w-[180px] rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs"
                >
                  {artists.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    await setArtistTreeUnlocked(treeUnlockArtistId, true);
                    pushToast('Per-artist 3D tree unlocked.', 'gold');
                  }}
                  className="h-9 rounded-lg border border-[#D9B978]/50 px-3 text-xs font-semibold text-[#EFD69F] cursor-pointer"
                >
                  Unlock Tree
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await setArtistTreeUnlocked(treeUnlockArtistId, false);
                    pushToast('Per-artist 3D tree locked.', 'orchid');
                  }}
                  className="h-9 rounded-lg border border-[var(--vexa-border)] px-3 text-xs cursor-pointer"
                >
                  Lock Tree
                </button>
              </div>
            </div>

            <div className="vexa-panel rounded-2xl p-6 space-y-3">
              <h2 className="font-display text-2xl font-semibold">Reveal Day Timestamp</h2>
              <input
                type="datetime-local"
                value={revealInput}
                onChange={(e) => setRevealInput(e.target.value)}
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const iso = new Date(revealInput).toISOString();
                    setLetterRevealDate(iso);
                    await updateAdminPaymentConfig({ letterRevealDate: iso });
                  }}
                  className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
                >
                  Save Reveal Date
                </button>
                <button
                  type="button"
                  disabled={Boolean(letterBonusAwardedArtistId)}
                  onClick={awardMostLettersWinner}
                  className="h-9 rounded-lg border border-[#B98AE8]/55 px-3 text-xs font-semibold text-[#B98AE8] disabled:opacity-45 cursor-pointer"
                >
                  {letterBonusAwardedArtistId ? '+5,000 Bonus Awarded' : 'Award +5,000 Letters Winner'}
                </button>
              </div>
            </div>
          </div>

          <div className="vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">3D Tree Ornaments &amp; Sealed Letters ({ornaments.length})</h2>
            {ornLoading ? (
              <p className="text-xs vexa-text-muted">Loading ornaments…</p>
            ) : ornaments.length === 0 ? (
              <p className="text-xs vexa-text-muted">No ornaments found yet.</p>
            ) : (
              <div className="divide-y divide-[var(--vexa-border)] max-h-[380px] overflow-y-auto">
                {ornaments.map((o) => {
                  const target = artists.find((a) => a.id === o.artist_id);
                  return (
                    <div key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {target?.name || o.artist_id} · From {o.sender_name}{' '}
                          <span className={o.is_unlocked ? 'text-[#4ADE80]' : 'text-[#D9B978]'}>
                            ({o.is_unlocked ? 'Unlocked' : 'Sealed'})
                          </span>
                        </p>
                        <p className="vexa-text-muted truncate max-w-xl">
                          {o.letter_text}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteTreeOrnament(o.id);
                          setOrnaments((prev) => prev.filter((x) => x.id !== o.id));
                          pushToast('Ornament deleted.', 'orchid');
                        }}
                        className="h-8 rounded-lg bg-[#9D3448] px-3 text-[11px] font-semibold text-white cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. USERS & WALLET CONTROLS */}
      {activeTab === 'users' && (
        <section className="vexa-panel rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold">Users &amp; Wallet Controls</h2>
              <p className="text-xs vexa-text-muted">
                Search by username or email, grant/deduct Tickets, Hearts &amp; Puffs, or toggle <code>is_vip</code> / <code>is_admin</code>.
              </p>
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 vexa-text-muted" />
              <input
                type="text"
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Search @username or email…"
                className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          {isSupabaseConfigured && remoteProfiles.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#D9B978]">
                Supabase Profiles ({remoteProfiles.length})
              </h3>
              <div className="divide-y divide-[var(--vexa-border)]">
                {remoteProfiles.map((row) => {
                  const d = walletDeltas[row.id] || { tickets: '0', hearts: '0', puffs: '0' };
                  return (
                    <div key={row.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold">
                          @{row.username || 'no-handle'} · {row.email}
                          {row.is_admin && <span className="ml-2 text-[#D9B978]">👑 Admin</span>}
                          {(row.is_vip || row.is_subscriber) && <span className="ml-2 text-[#B98AE8]">★ VIP</span>}
                        </p>
                        <p className="vexa-text-muted font-mono">
                          Tickets: {row.free_tickets ?? 0} · Hearts: {row.hearts} · Puffs: {row.puffs}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <input
                          type="number"
                          value={d.tickets}
                          onChange={(e) => setWalletDeltas((p) => ({ ...p, [row.id]: { ...d, tickets: e.target.value } }))}
                          aria-label="Tickets delta"
                          className="h-8 w-16 rounded border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                        />
                        <input
                          type="number"
                          value={d.hearts}
                          onChange={(e) => setWalletDeltas((p) => ({ ...p, [row.id]: { ...d, hearts: e.target.value } }))}
                          aria-label="Hearts delta"
                          className="h-8 w-16 rounded border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                        />
                        <input
                          type="number"
                          value={d.puffs}
                          onChange={(e) => setWalletDeltas((p) => ({ ...p, [row.id]: { ...d, puffs: e.target.value } }))}
                          aria-label="Puffs delta"
                          className="h-8 w-16 rounded border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleAdjustRemoteUser(row, {
                              free_tickets: Math.max(0, (row.free_tickets ?? 0) + (Number(d.tickets) || 0)),
                              hearts: Math.max(0, row.hearts + (Number(d.hearts) || 0)),
                              puffs: Math.max(0, row.puffs + (Number(d.puffs) || 0)),
                            })
                          }
                          className="h-8 rounded-lg bg-[#D9B978] px-2.5 font-semibold text-[#17121F] cursor-pointer"
                        >
                          Apply Δ
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAdjustRemoteUser(row, { is_vip: !(row.is_vip || row.is_subscriber) })}
                          className="h-8 rounded-lg border border-[#B98AE8]/50 px-2 text-[#DFC4FA] cursor-pointer"
                        >
                          Toggle VIP
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAdjustRemoteUser(row, { is_admin: !row.is_admin, role: !row.is_admin ? 'admin' : 'member' })}
                          className="h-8 rounded-lg border border-[#D9B978]/50 px-2 text-[#EFD69F] cursor-pointer"
                        >
                          Toggle Admin
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#B98AE8]">
              Local / Preview Accounts ({localAccounts.length})
            </h3>
            {localAccounts.length === 0 ? (
              <p className="text-xs vexa-text-muted">No locally registered accounts yet.</p>
            ) : (
              <div className="divide-y divide-[var(--vexa-border)]">
                {localAccounts
                  .filter((a) => {
                    const q = userQuery.trim().toLowerCase();
                    if (!q) return true;
                    return a.username.includes(q) || a.email.includes(q);
                  })
                  .map((acct) => {
                    const d = walletDeltas[acct.id] || { tickets: '0', hearts: '0', puffs: '0' };
                    return (
                      <div key={acct.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div>
                          <p className="font-semibold">
                            @{acct.username} · {acct.email}
                            {acct.isAdmin && <span className="ml-2 text-[#D9B978]">👑 Admin</span>}
                            {acct.isVip && <span className="ml-2 text-[#B98AE8]">★ VIP</span>}
                          </p>
                          <p className="vexa-text-muted font-mono">
                            Tickets: {acct.freeTickets} · Hearts: {acct.hearts} · Puffs: {acct.puffs}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <input
                            type="number"
                            value={d.tickets}
                            onChange={(e) => setWalletDeltas((p) => ({ ...p, [acct.id]: { ...d, tickets: e.target.value } }))}
                            aria-label="Tickets delta"
                            className="h-8 w-16 rounded border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                          />
                          <input
                            type="number"
                            value={d.hearts}
                            onChange={(e) => setWalletDeltas((p) => ({ ...p, [acct.id]: { ...d, hearts: e.target.value } }))}
                            aria-label="Hearts delta"
                            className="h-8 w-16 rounded border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                          />
                          <input
                            type="number"
                            value={d.puffs}
                            onChange={(e) => setWalletDeltas((p) => ({ ...p, [acct.id]: { ...d, puffs: e.target.value } }))}
                            aria-label="Puffs delta"
                            className="h-8 w-16 rounded border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleAdjustLocalUser(acct, {
                                freeTickets: Math.max(0, acct.freeTickets + (Number(d.tickets) || 0)),
                                hearts: Math.max(0, acct.hearts + (Number(d.hearts) || 0)),
                                puffs: Math.max(0, acct.puffs + (Number(d.puffs) || 0)),
                              })
                            }
                            className="h-8 rounded-lg bg-[#D9B978] px-2.5 font-semibold text-[#17121F] cursor-pointer"
                          >
                            Apply Δ
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdjustLocalUser(acct, { isVip: !acct.isVip })}
                            className="h-8 rounded-lg border border-[#B98AE8]/50 px-2 text-[#DFC4FA] cursor-pointer"
                          >
                            VIP
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 6. MODERATION QUEUE & AUDIT LOGS */}
      {activeTab === 'moderation' && (
        <div className="space-y-6">
          <section className="vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">
              Portrait Upload Review Queue ({photoSubmissions.filter((s) => s.status === 'pending').length} pending)
            </h2>
            {photoSubmissions.length === 0 ? (
              <p className="text-xs vexa-text-muted">No portrait uploads submitted yet.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {photoSubmissions.map((s) => (
                  <div key={s.id} className="rounded-xl bg-[var(--vexa-surface)] p-3.5 flex items-center gap-4">
                    <img src={s.dataUrl} alt={s.artistName} className="h-16 w-14 rounded-lg object-cover object-top" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold truncate">{s.artistName}</p>
                      <p className="text-[11px] vexa-text-muted">By {s.submittedBy} · {s.status}</p>
                    </div>
                    {s.status === 'pending' && (
                      <div className="flex gap-1.5 shrink-0">
                        <button type="button" onClick={() => reviewPhotoSubmission(s.id, true)} aria-label="Approve" className="h-8 w-8 rounded-lg bg-[#174C3A] text-[#EFD69F] flex items-center justify-center cursor-pointer"><Check className="h-4 w-4" /></button>
                        <button type="button" onClick={() => reviewPhotoSubmission(s.id, false)} aria-label="Reject" className="h-8 w-8 rounded-lg bg-[#9D3448] text-white flex items-center justify-center cursor-pointer"><X className="h-4 w-4" /></button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="vexa-panel rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-semibold">
              Letters Moderation ({letters.filter((l) => l.status === 'Pending moderation' || l.status === 'Submitted').length} pending)
            </h2>
            <div className="divide-y divide-[var(--vexa-border)]">
              {letters.slice(0, 20).map((l) => (
                <div key={l.id} className="py-3.5 space-y-2">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 max-w-xl">
                      <p className="text-sm font-semibold">
                        {isLettersRevealed ? l.title : '🔒 Sealed Fan Letter'} ·{' '}
                        <span className="text-[#D9B978]">To {l.artistName}</span>
                      </p>
                      <p className="text-xs vexa-text-muted">
                        {isLettersRevealed ? l.body : `Sealed until Reveal Day (${new Date(letterRevealDate).toLocaleDateString()}).`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button type="button" onClick={() => moderateLetter(l.id, 'Approved', modReason[l.id] || 'Approved')} className="h-8 rounded-lg bg-[#174C3A] px-2.5 text-[11px] font-semibold text-[#EFD69F] cursor-pointer">Approve</button>
                      <button type="button" onClick={() => moderateLetter(l.id, 'Rejected', modReason[l.id] || 'Needs edits')} className="h-8 rounded-lg bg-[#9D3448] px-2.5 text-[11px] font-semibold text-white cursor-pointer">Reject</button>
                      <button type="button" onClick={() => moderateLetter(l.id, 'Removed', modReason[l.id] || 'Removed')} className="h-8 rounded-lg border border-[var(--vexa-border)] px-2.5 text-[11px] cursor-pointer">Remove</button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={modReason[l.id] || ''}
                    onChange={(e) => setModReason((prev) => ({ ...prev, [l.id]: e.target.value }))}
                    placeholder="Optional moderation note…"
                    className="h-8 w-full max-w-md rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-[11px]"
                  />
                </div>
              ))}
            </div>
            {letterReports.length > 0 && (
              <div className="pt-4 border-t border-[var(--vexa-border)] space-y-2">
                <h3 className="text-sm font-semibold text-[#E88DAF]">Reported Letters</h3>
                {letterReports.map((r) => (
                  <div key={r.id} className="rounded-xl bg-[var(--vexa-surface)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span><strong>{r.letterTitle}</strong> ({r.artistName}) — {r.reason}</span>
                    {r.status === 'Open' && (
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => resolveLetterReport(r.id, 'Reviewed')} className="h-7 rounded bg-[#174C3A] px-2 text-[11px] text-[#EFD69F] cursor-pointer">Reviewed</button>
                        <button type="button" onClick={() => resolveLetterReport(r.id, 'Dismissed')} className="h-7 rounded border border-[var(--vexa-border)] px-2 text-[11px] cursor-pointer">Dismiss</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
            {letterModerationLogs.length > 0 && (
              <div className="pt-4 border-t border-[var(--vexa-border)] space-y-1">
                {letterModerationLogs.slice(0, 10).map((log) => (
                  <p key={log.id} className="text-[11px] vexa-text-muted">
                    <strong>{log.action}</strong> on &ldquo;{log.letterTitle}&rdquo; — {log.reason} ({log.createdAt})
                  </p>
                ))}
              </div>
            )}
          </section>

          <section className="vexa-panel rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-2xl font-semibold">Shared Tree Contributions</h2>
            <div className="divide-y divide-[var(--vexa-border)]">
              {treeContributions.slice(0, 8).map((t) => (
                <div key={t.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold">{t.artistName} · {t.contributorName} <span className="text-[#B98AE8]">({t.status})</span></p>
                    <p className="vexa-text-muted">{t.decorationName}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => moderateTreeContribution(t.id, 'Approved')} className="h-7 rounded bg-[#174C3A] px-2.5 text-[#EFD69F] cursor-pointer">Approve</button>
                    <button type="button" onClick={() => moderateTreeContribution(t.id, 'Removed')} className="h-7 rounded bg-[#9D3448] px-2.5 text-white cursor-pointer">Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="vexa-panel rounded-2xl p-6 space-y-2">
            <h2 className="font-display text-2xl font-semibold">Payment Provider Status</h2>
            <p className="text-xs vexa-text-muted">
              Primary route: <strong>{paymentConfig?.providerDisplayName || 'Razorpay (Unified Checkout)'}</strong> ·{' '}
              <span className={paymentConfig?.configured ? 'text-emerald-400 font-semibold' : 'text-[#D9B978] font-semibold'}>
                {paymentConfig?.configured ? `${paymentConfig.mode.toUpperCase()} Ready` : 'Unconfigured'}
              </span>
            </p>
          </section>

          <section className="vexa-panel rounded-2xl p-6">
            <h2 className="font-display text-2xl font-semibold mb-3">Administrative Audit Log</h2>
            <div className="divide-y divide-[var(--vexa-border)] max-h-[260px] overflow-y-auto">
              {adminLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between text-xs gap-4">
                  <span><strong>{log.action}</strong> — {log.target}</span>
                  <span className="vexa-text-muted shrink-0">{log.actor} · {log.createdAt}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};

export const BrandKitPage: React.FC = () => {
  const coreSwatches = [
    { name: 'Obsidian Plum', hex: '#17121F', role: 'Primary background' },
    { name: 'Royal Aubergine', hex: '#30203C', role: 'Cards & panels' },
    { name: 'Champagne Gold', hex: '#D9B978', role: 'Luxury accents' },
    { name: 'Electric Orchid', hex: '#B98AE8', role: 'Interactive highlights' },
    { name: 'Rose Quartz', hex: '#E88DAF', role: 'Community & social' },
    { name: 'Pearl Mist', hex: '#F1EAF3', role: 'Light text & surfaces' },
  ];

  const christmasSwatches = [
    { name: 'Midnight Plum', hex: '#17121F', role: 'Seasonal base' },
    { name: 'Champagne Gold', hex: '#D9B978', role: 'Gala ornaments' },
    { name: 'Evergreen', hex: '#174C3A', role: 'Shared trees' },
    { name: 'Velvet Red', hex: '#9D3448', role: 'Ribbons & envelopes' },
    { name: 'Winter Ivory', hex: '#E9E3DC', role: 'Snow & stationery' },
    { name: 'VEXA Orchid', hex: '#B98AE8', role: 'Brand bridge' },
  ];

  return (
    <div className="space-y-8 vexa-page-enter">
      <header>
        <p className="text-xs font-medium text-[#D9B978] inline-flex items-center gap-1.5">
          <Palette className="h-3.5 w-3.5" />
          <span>Design System</span>
        </p>
        <h1 className="mt-1 font-display text-4xl font-semibold">Official VEXA Brand Kit</h1>
        <p className="mt-1 text-xs vexa-text-muted">Where fandom becomes legacy. Permanent identity with toggleable seasonal layers.</p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="vexa-panel rounded-2xl p-6 flex flex-col justify-center items-center gap-3">
          <VexaLogo size="lg" showTagline />
          <p className="text-xs vexa-text-muted mt-2">Primary Wordmark</p>
        </div>
        <div className="vexa-panel rounded-2xl p-6 flex flex-col justify-center items-center gap-3">
          <VexaAwardsEmblem className="h-20 w-20" />
          <p className="text-xs vexa-text-muted">Awards Emblem</p>
        </div>
        <div className="vexa-panel rounded-2xl p-6 flex flex-col justify-center items-center gap-3">
          <VexaCommunityEmblem className="h-20 w-20" />
          <p className="text-xs vexa-text-muted">Community Emblem</p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-3xl font-semibold">Core Brand Palette</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {coreSwatches.map((s) => (
            <div key={s.name} className="vexa-panel rounded-xl overflow-hidden">
              <div className="h-20 w-full" style={{ backgroundColor: s.hex }} />
              <div className="p-3">
                <p className="text-xs font-semibold">{s.name}</p>
                <p className="font-mono text-[11px] text-[#D9B978]">{s.hex}</p>
                <p className="text-[10px] vexa-text-muted mt-0.5">{s.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-3xl font-semibold">Winter Premiere Seasonal Layer</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {christmasSwatches.map((s) => (
            <div key={s.name + 'x'} className="vexa-panel rounded-xl overflow-hidden">
              <div className="h-20 w-full" style={{ backgroundColor: s.hex }} />
              <div className="p-3">
                <p className="text-xs font-semibold">{s.name}</p>
                <p className="font-mono text-[11px] text-[#D9B978]">{s.hex}</p>
                <p className="text-[10px] vexa-text-muted mt-0.5">{s.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="vexa-panel rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-3xl font-semibold">Typography Scale</h2>
        <p className="font-display text-5xl font-semibold">Cormorant Garamond — Luxury Headings</p>
        <p className="font-sans text-base vexa-text-muted">Plus Jakarta Sans — Clean modern interface copy &amp; navigation controls.</p>
        <p className="font-mono text-sm text-[#D9B978] tabular-nums">IBM Plex Mono — 1,000,000 · 14 / 14 · 06d 18h 12m</p>
      </section>
    </div>
  );
};
