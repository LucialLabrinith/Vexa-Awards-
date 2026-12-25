import React, { useState } from 'react';
import { Users, Plus, Send, ShoppingBag, ShieldCheck, Calendar, Trees } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { COUNTRY_FLAGS } from '../types/vexa';
import { VexaCommunityEmblem } from './VexaLogo';
import { ArtistTree3D } from './ArtistTree3D';

export const CommunitiesPage: React.FC = () => {
  const {
    communities,
    packages,
    artists,
    user,
    toggleJoinCommunity,
    createCommunity,
    postCommunityMessage,
    openCheckout,
    openTreeForArtist,
    verifyMember,
  } = useVexa();

  const [tab, setTab] = useState<'hub' | 'store'>('hub');
  const [communityView, setCommunityView] = useState<'feed' | 'tree'>('feed');
  const [selectedId, setSelectedId] = useState<string>(communities[0]?.id || '');
  const [draftPost, setDraftPost] = useState('');
  const [showCreate, setShowCreate] = useState(false);

  const [newName, setNewName] = useState('');
  const [newArtistId, setNewArtistId] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newAccent, setNewAccent] = useState<'gold' | 'orchid' | 'rose'>('rose');

  const active = communities.find((c) => c.id === selectedId) || communities[0];

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newDesc.trim() || !newArtistId) return;
    if (createCommunity({ name: newName, artistId: newArtistId, description: newDesc, accent: newAccent })) {
      setNewName('');
      setNewArtistId('');
      setNewDesc('');
      setShowCreate(false);
    }
  };

  return (
    <div className="space-y-8 vexa-page-enter">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-start gap-4">
          <VexaCommunityEmblem className="hidden sm:block h-12 w-12 shrink-0" />
          <div>
            <p className="text-xs font-medium text-[#E88DAF]">The Community</p>
            <h1 className="mt-1 font-display text-4xl font-semibold">Fandom Sanctuaries</h1>
            <p className="mt-1 text-xs vexa-text-muted">
              Only verified members can create communities. Creator verification does not imply celebrity endorsement.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)]">
            <button
              type="button"
              onClick={() => setTab('hub')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'hub' ? 'bg-[#E88DAF] text-[#17121F]' : 'vexa-text-muted'
              }`}
            >
              Communities
            </button>
            <button
              type="button"
              onClick={() => setTab('store')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'store' ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-text-muted'
              }`}
            >
              Community Store
            </button>
          </div>
          {tab === 'hub' && (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-3.5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create</span>
            </button>
          )}
        </div>
      </header>

      {tab === 'store' ? (
        <section className="space-y-5">
          <div className="vexa-panel rounded-xl p-4 text-xs vexa-text-muted flex items-center gap-2">
            <ShoppingBag className="h-4 w-4 text-[#D9B978] shrink-0" aria-hidden="true" />
            <span>
              Transparent group packages show exact recipient caps and reward rules before any contribution. Group Boost and Billboard Pledges run exclusively through Razorpay (minimum ₹425 / $5).
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {packages.map((pkg) => {
              const pct = pkg.goalUsd > 0 ? Math.min(100, Math.round((pkg.raisedUsd / pkg.goalUsd) * 100)) : 0;
              return (
                <article key={pkg.id} className="vexa-panel-gold rounded-2xl p-6 flex flex-col justify-between gap-5">
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#D9B978] font-medium">${pkg.priceUsd} package</span>
                      <span className="vexa-text-muted">Max {pkg.maxRecipients} recipients</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-semibold">{pkg.title}</h2>
                    <p className="mt-1.5 text-xs vexa-text-muted">{pkg.description}</p>

                    <div className="mt-4 space-y-1.5 text-[11px] vexa-text-muted border-t border-[var(--vexa-border)] pt-3">
                      <p><strong className="text-[var(--vexa-text)]">Reward:</strong> {pkg.rewardType}</p>
                      <p><strong className="text-[var(--vexa-text)]">Distribution:</strong> {pkg.distributionRule}</p>
                      <p><strong className="text-[var(--vexa-text)]">Eligibility:</strong> {pkg.eligibility}</p>
                      <p><strong className="text-[var(--vexa-text)]">Expires:</strong> {pkg.expirationLabel}</p>
                    </div>

                    <div className="mt-4">
                      <div className="flex justify-between text-[11px] font-mono tabular-nums mb-1">
                        <span>${pkg.raisedUsd} raised</span>
                        <span>${pkg.goalUsd} goal · {pkg.contributors} fans</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[var(--vexa-surface)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#D9B978] to-[#E88DAF]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCheckout('billboard_boost')}
                    className="h-10 w-full rounded-lg bg-[#D9B978] text-[#17121F] text-xs font-semibold hover:bg-[#EFD69F] cursor-pointer"
                  >
                    Pledge via Razorpay (₹425+ / $5+)
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* List */}
          <div className="lg:col-span-5 space-y-3">
            {communities.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`w-full text-left rounded-2xl p-5 border transition-colors cursor-pointer ${
                  active?.id === c.id
                    ? 'vexa-panel-gold'
                    : 'vexa-panel hover:border-[#E88DAF]/45'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-2xl font-semibold truncate">{c.name}</h2>
                    <p className="text-xs vexa-text-muted mt-0.5">
                      {COUNTRY_FLAGS[c.country]} {c.artistName} · {c.memberCount.toLocaleString()} members
                    </p>
                  </div>
                  {c.joined && (
                    <span className="text-[11px] font-semibold text-[#E88DAF] shrink-0">Joined</span>
                  )}
                </div>
                <p className="mt-2 text-xs vexa-text-muted line-clamp-2">{c.description}</p>
              </button>
            ))}
          </div>

          {/* Detail Feed */}
          {active && (
            <div className="lg:col-span-7 vexa-panel rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--vexa-border)] pb-4">
                <div>
                  <h2 className="font-display text-3xl font-semibold">{active.name}</h2>
                  <p className="mt-1 text-xs vexa-text-muted flex flex-wrap items-center gap-2">
                    <Users className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{active.memberCount.toLocaleString()} members</span>
                    <span>·</span>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#D9B978]" aria-hidden="true" />
                    <span>Founded by {active.creatorName} (fan-run)</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleJoinCommunity(active.id)}
                  className={`h-10 rounded-lg px-5 text-xs font-semibold cursor-pointer ${
                    active.joined
                      ? 'border border-[var(--vexa-border)] hover:border-[#E88DAF]'
                      : 'bg-[#E88DAF] text-[#17121F] hover:opacity-90'
                  }`}
                >
                  {active.joined ? 'Leave Community' : 'Join Community'}
                </button>
              </div>

              {/* Feed vs Artist 3D Wishing Tree switcher */}
              <div className="flex flex-wrap items-center gap-2 border-b border-[var(--vexa-border)] pb-3">
                <button
                  type="button"
                  onClick={() => setCommunityView('feed')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                    communityView === 'feed'
                      ? 'bg-[#E88DAF] text-[#17121F]'
                      : 'border border-[var(--vexa-border)] vexa-text-muted hover:text-[var(--vexa-text)]'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Community Feed</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCommunityView('tree')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
                    communityView === 'tree'
                      ? 'bg-[#D9B978] text-[#17121F]'
                      : 'border border-[var(--vexa-border)] vexa-text-muted hover:text-[var(--vexa-text)]'
                  }`}
                >
                  <Trees className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{active.artistName}&apos;s 3D Tree</span>
                </button>
                <button
                  type="button"
                  onClick={() => openTreeForArtist(active.artistId)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#16A34A]/65 bg-[#174C3A]/85 px-3.5 text-xs font-semibold text-[#EFD69F] hover:bg-[#1D5E46] hover:border-[#4ADE80] cursor-pointer"
                >
                  <span aria-hidden="true">🎄</span>
                  <span>Decorate Full-Screen 3D Tree</span>
                </button>
              </div>

              {communityView === 'tree' ? (() => {
                const targetArtist = artists.find((a) => a.id === active.artistId);
                return targetArtist ? (
                  <ArtistTree3D artist={targetArtist} compact />
                ) : (
                  <p className="text-xs vexa-text-muted py-6">
                    Select an artist linked to this community to open their 3D Wishing Tree.
                  </p>
                );
              })() : (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl bg-[var(--vexa-surface)] p-3.5">
                  <p className="text-[#D9B978] font-medium">Pinned Announcement</p>
                  <p className="mt-1 vexa-text-muted">{active.announcement}</p>
                </div>
                <div className="rounded-xl bg-[var(--vexa-surface)] p-3.5">
                  <p className="text-[#B98AE8] font-medium flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upcoming Event</span>
                  </p>
                  <p className="mt-1 vexa-text-muted">{active.upcomingEvent}</p>
                </div>
              </div>

              {/* Post Composer */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!draftPost.trim()) return;
                  postCommunityMessage(active.id, draftPost);
                  setDraftPost('');
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={draftPost}
                  onChange={(e) => setDraftPost(e.target.value)}
                  placeholder={`Share something kind with ${active.name}…`}
                  className="h-10 flex-1 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3.5 text-xs focus:border-[#E88DAF] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#E88DAF] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Post</span>
                </button>
              </form>

              <div className="divide-y divide-[var(--vexa-border)]">
                {active.posts.map((p) => (
                  <div key={p.id} className="py-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{p.author}</span>
                      <span className="vexa-text-muted">{p.createdAt}</span>
                    </div>
                    <p className="mt-1.5 text-sm vexa-text-muted leading-relaxed">{p.content}</p>
                  </div>
                ))}
              </div>
              </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Create Community Modal */}
      {showCreate && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0914]/82 backdrop-blur-md"
          onClick={() => setShowCreate(false)}
        >
          <form
            onSubmit={handleCreate}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl vexa-panel-gold p-7 space-y-4 shadow-2xl"
          >
            <h2 className="font-display text-3xl font-semibold">Create Fan Community</h2>
            {!user?.verified && (
              <div className="text-xs text-[#E88DAF] rounded-lg bg-[#E88DAF]/10 p-3 flex items-center justify-between gap-2">
                <span>Verify your account to launch a community.</span>
                <button
                  type="button"
                  onClick={verifyMember}
                  className="shrink-0 h-7 rounded-md bg-[#E88DAF] px-2.5 text-[11px] font-semibold text-[#17121F] cursor-pointer"
                >
                  Verify Free
                </button>
              </div>
            )}
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Community name"
              className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
            />
            <select
              required
              value={newArtistId}
              onChange={(e) => setNewArtistId(e.target.value)}
              className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
            >
              <option value="">Choose a nominee…</option>
              {artists.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} ({a.country})
                </option>
              ))}
            </select>
            <textarea
              required
              rows={3}
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Community mission & kindness guidelines…"
              className="w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-3 text-sm"
            />
            <div className="flex gap-2">
              {(['gold', 'orchid', 'rose'] as const).map((acc) => (
                <button
                  key={acc}
                  type="button"
                  onClick={() => setNewAccent(acc)}
                  className={`flex-1 h-9 rounded-lg text-xs font-medium capitalize border cursor-pointer ${
                    newAccent === acc
                      ? 'border-[#D9B978] bg-[#D9B978]/15'
                      : 'border-[var(--vexa-border)]'
                  }`}
                >
                  {acc}
                </button>
              ))}
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="flex-1 h-10 rounded-lg border border-[var(--vexa-border)] text-xs font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 h-10 rounded-lg bg-[#D9B978] text-[#17121F] text-xs font-semibold cursor-pointer"
              >
                Create Community
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
