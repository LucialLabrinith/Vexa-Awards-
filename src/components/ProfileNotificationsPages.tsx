import React, { useState } from 'react';
import {
  ShieldCheck,
  Bell,
  Sun,
  Moon,
  LogOut,
  RotateCcw,
  Crown,
  Sparkles,
  CheckCheck,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import { COUNTRY_FLAGS, getLevelInfo } from '../types/vexa';

export const ProfilePage: React.FC = () => {
  const {
    user,
    artists,
    wallet,
    communities,
    missions,
    letters,
    voteHistory,
    updateProfile,
    verifyMember,
    toggleSubscription,
    openCheckout,
  } = useVexa();
  const { treeContributions, ownedPremiumIds, challengeEntries } = useChristmas();
  const [bioDraft, setBioDraft] = useState(user?.bio || '');
  const [usernameDraft, setUsernameDraft] = useState(user?.username || '');
  const [favArtistDraft, setFavArtistDraft] = useState(user?.favoriteArtistId || '');

  const levelInfo = getLevelInfo(wallet.xp);
  const myJoined = communities.filter((c) => c.joined).length;
  const myMissions = missions.filter((m) => m.claimed).length;
  const myLetters = letters.filter((l) => l.isOwn).length;
  const myTrees = treeContributions.filter((t) => t.isOwn).length;
  const myChallenge = challengeEntries.filter((c) => c.isOwn).length;

  return (
    <div className="space-y-8 vexa-page-enter">
      <section className="vexa-panel-gold rounded-2xl p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div className="h-20 w-20 rounded-full border-2 border-[#D9B978] vexa-holo-crest flex items-center justify-center font-display text-3xl font-semibold text-[#EFD69F] shrink-0">
            {(user?.displayName || 'V')[0].toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#D9B978] font-medium">
                Level {levelInfo.level} · {levelInfo.title}
              </span>
              {user?.verified && (
                <span className="text-[#B98AE8] inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Member
                </span>
              )}
            </div>
            <h1 className="mt-1 font-display text-4xl font-semibold">{user?.displayName}</h1>
            <p className="text-xs vexa-text-muted">
              {user?.username ? `@${user.username} · ` : ''}
              {user?.country} · Member since {user?.memberSince}
              {user?.isMinor ? ' · Youth safeguards enabled' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!user?.verified && (
            <button
              type="button"
              onClick={verifyMember}
              className="h-10 rounded-lg bg-[#B98AE8] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
            >
              Verify Account (Free Demo)
            </button>
          )}
          <button
            type="button"
            onClick={() => (user?.isSubscriber ? toggleSubscription() : openCheckout('vip'))}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
          >
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {user?.isSubscriber ? 'Manage VIP Membership' : 'Upgrade to VIP ($10 / ₹850)'}
            </span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Hearts', val: wallet.hearts },
          { label: 'Votes Cast', val: voteHistory.length },
          { label: 'Communities', val: myJoined },
          { label: 'Missions', val: myMissions },
          { label: 'Letters', val: myLetters },
          { label: 'Tree Gifts', val: myTrees },
        ].map((kpi) => (
          <div key={kpi.label} className="vexa-panel rounded-xl p-4">
            <p className="text-[11px] vexa-text-muted">{kpi.label}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">{kpi.val}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="vexa-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Identity, Bio &amp; Privacy</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium vexa-text-muted mb-1">
                Username (@handle)
              </label>
              <input
                type="text"
                value={usernameDraft}
                onChange={(e) => setUsernameDraft(e.target.value.replace(/^@+/, ''))}
                placeholder="choose_a_username"
                className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium vexa-text-muted mb-1">
                Favourite Artist / Couple
              </label>
              <select
                value={favArtistDraft}
                onChange={(e) => setFavArtistDraft(e.target.value)}
                className="h-9 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs focus:border-[#D9B978] focus:outline-none"
              >
                <option value="">Choose your artist…</option>
                {artists.map((a) => (
                  <option key={a.id} value={a.id}>
                    {COUNTRY_FLAGS[a.country]} {a.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <textarea
            rows={3}
            value={bioDraft}
            onChange={(e) => setBioDraft(e.target.value)}
            placeholder="Share your favourite artists, dramas, or genres…"
            className="w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] p-3 text-sm"
          />
          <button
            type="button"
            onClick={() =>
              updateProfile({
                bio: bioDraft,
                username: usernameDraft,
                favoriteArtistId: favArtistDraft,
              })
            }
            className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
          >
            Save Profile
          </button>
          <div className="pt-3 border-t border-[var(--vexa-border)] space-y-2.5 text-xs">
            {(
              [
                { key: 'showBadgesPublic', label: 'Show badges publicly' },
                { key: 'showLettersPublic', label: 'Allow my named letters in artist galleries' },
                { key: 'showActivityPublic', label: 'Show my community participation publicly' },
              ] as const
            ).map((opt) => (
              <label key={opt.key} className="flex items-center justify-between cursor-pointer">
                <span>{opt.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(user?.[opt.key])}
                  onChange={(e) => updateProfile({ [opt.key]: e.target.checked })}
                  className="accent-[#D9B978]"
                />
              </label>
            ))}
          </div>
        </section>

        <section className="vexa-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-2xl font-semibold">Badges &amp; Christmas History</h2>
          <div className="flex flex-wrap gap-2 text-xs">
            {(user?.badges || ['Founding Visitor']).map((b) => (
              <span
                key={b}
                className="rounded-lg border border-[#D9B978]/45 bg-[#D9B978]/12 px-3 py-1.5 font-medium text-[#D9B978]"
              >
                {b}
              </span>
            ))}
          </div>
          <div className="border-t border-[var(--vexa-border)] pt-4 space-y-1.5 text-xs vexa-text-muted">
            <p><strong className="text-[var(--vexa-text)]">Holiday Ornaments Owned:</strong> {ownedPremiumIds.length} premium demo items</p>
            <p><strong className="text-[var(--vexa-text)]">Challenge Entries Submitted:</strong> {myChallenge}</p>
            <p><strong className="text-[var(--vexa-text)]">Subscription Status:</strong> {user?.isSubscriber ? 'Active VEXA VIP Member' : 'Standard Free Account'}</p>
            <p className="text-[11px] pt-1">
              Basic identity verification is always free. VEXA VIP Membership billing runs exclusively through Razorpay.
            </p>
          </div>
        </section>
      </div>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const { notifications, markAllNotificationsRead, markNotificationRead } = useVexa();
  return (
    <div className="space-y-6 vexa-page-enter">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B98AE8] inline-flex items-center gap-1.5">
            <Bell className="h-3.5 w-3.5" />
            <span>Notifications Centre</span>
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold">Updates &amp; Alerts</h1>
        </div>
        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--vexa-border)] px-3.5 text-xs font-medium cursor-pointer"
        >
          <CheckCheck className="h-3.5 w-3.5" />
          <span>Mark all read</span>
        </button>
      </header>
      <div className="vexa-panel rounded-2xl divide-y divide-[var(--vexa-border)]">
        {notifications.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => markNotificationRead(n.id)}
            className={`w-full p-5 text-left transition-colors cursor-pointer ${
              n.read ? 'opacity-75' : 'bg-[#B98AE8]/6'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold">{n.title}</p>
              <span className="text-[11px] vexa-text-muted">{n.createdAt}</span>
            </div>
            <p className="mt-1 text-xs vexa-text-muted">{n.body}</p>
          </button>
        ))}
      </div>
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { theme, toggleTheme, setShowOnboarding, user, toggleAdminRole, logout, setRoute } = useVexa();
  const { christmasEnabled, toggleChristmas, snowEnabled, toggleSnow } = useChristmas();

  return (
    <div className="space-y-6 max-w-3xl vexa-page-enter">
      <header>
        <p className="text-xs font-medium text-[#D9B978]">Preferences</p>
        <h1 className="mt-1 font-display text-4xl font-semibold">Settings &amp; VEXA Guide</h1>
      </header>

      <div className="vexa-panel rounded-2xl divide-y divide-[var(--vexa-border)]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Appearance Theme</p>
            <p className="text-xs vexa-text-muted">Switch between Obsidian Plum dark mode and Pearl Mist light mode.</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-[var(--vexa-border)] px-4 text-xs font-semibold cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-[#D9B978]" /> : <Moon className="h-4 w-4 text-[#7C4CB4]" />}
            <span>{theme === 'dark' ? 'Light Theme' : 'Dark Theme'}</span>
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Winter Premiere Seasonal Skin</p>
            <p className="text-xs vexa-text-muted">Layer the limited-edition Christmas Gala theme over VEXA’s permanent brand kit.</p>
          </div>
          <button
            type="button"
            onClick={toggleChristmas}
            className={`inline-flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold cursor-pointer ${
              christmasEnabled ? 'bg-[#174C3A] text-[#EFD69F] border border-[#D9B978]/50' : 'border border-[var(--vexa-border)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{christmasEnabled ? 'Enabled' : 'Disabled'}</span>
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Gentle Snowfall Particles</p>
            <p className="text-xs vexa-text-muted">Lightweight CSS snowfall (automatically respects reduced motion).</p>
          </div>
          <button
            type="button"
            onClick={toggleSnow}
            className="h-9 rounded-lg border border-[var(--vexa-border)] px-4 text-xs font-medium cursor-pointer"
          >
            {snowEnabled ? 'On' : 'Off'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">VEXA Guide (Onboarding Tutorial)</p>
            <p className="text-xs vexa-text-muted">Replay the 7-step guided tour across Awards, Rewards, Voting, Communities &amp; Letters.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowOnboarding(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Replay Guide</span>
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Administrator Preview Mode</p>
            <p className="text-xs vexa-text-muted">
              Switch local preview role to test Letter Moderation, Photo Review, Seasonal Controls &amp; Brand Kit. (Production requires server-side RBAC.)
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              toggleAdminRole();
              if (user?.role !== 'admin') setRoute('admin');
            }}
            className="h-10 rounded-lg border border-[#B98AE8]/50 px-4 text-xs font-semibold text-[#B98AE8] cursor-pointer whitespace-nowrap"
          >
            {user?.role === 'admin' ? 'Exit Admin' : 'Enable Admin'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold">Return to Golden Gate</p>
            <p className="text-xs vexa-text-muted">Sign out of your current local preview session.</p>
          </div>
          <button
            type="button"
            onClick={logout}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-[#E88DAF]/45 px-4 text-xs font-semibold text-[#E88DAF] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
