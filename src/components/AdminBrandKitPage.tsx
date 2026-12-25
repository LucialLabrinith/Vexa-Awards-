import React, { useState } from 'react';
import { Shield, Check, X, Sparkles, Palette } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import { VexaAwardsEmblem, VexaCommunityEmblem, VexaLogo } from './VexaLogo';

export const AdminPage: React.FC = () => {
  const {
    user,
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
    toggleAdminRole,
  } = useVexa();
  const {
    christmasEnabled,
    toggleChristmas,
    treeContributions,
    moderateTreeContribution,
  } = useChristmas();

  const [catTitle, setCatTitle] = useState('');
  const [modReason, setModReason] = useState<Record<string, string>>({});
  const [revealInput, setRevealInput] = useState(letterRevealDate.slice(0, 16));

  if (user?.role !== 'admin') {
    return (
      <div className="vexa-panel rounded-2xl p-10 text-center max-w-lg mx-auto space-y-4">
        <Shield className="mx-auto h-8 w-8 text-[#B98AE8]" />
        <h1 className="font-display text-3xl font-semibold">Administrator Access Required</h1>
        <p className="text-xs vexa-text-muted">
          Ordinary members cannot access moderation, audit logs, or event controls. In this local preview, you may switch to Administrator Preview Mode to test moderation workflows.
        </p>
        <button
          type="button"
          onClick={toggleAdminRole}
          className="h-10 rounded-lg bg-[#B98AE8] px-5 text-xs font-semibold text-[#17121F] cursor-pointer"
        >
          Switch to Admin Preview
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8 vexa-page-enter">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#B98AE8]">Role-Protected Console (Local Preview)</p>
          <h1 className="mt-1 font-display text-4xl font-semibold">Administrator Dashboard</h1>
          <p className="mt-1 text-xs vexa-text-muted">
            Production security requires server-side RBAC, Supabase/database RLS, and verified webhook auth.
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

      {/* Photo Review Queue */}
      <section className="vexa-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-semibold">
          Portrait Upload Review Queue ({photoSubmissions.filter((s) => s.status === 'pending').length} pending)
        </h2>
        {photoSubmissions.length === 0 ? (
          <p className="text-xs vexa-text-muted">No portrait uploads submitted yet. Upload a photo on any card missing a portrait to test approval +3 Hearts.</p>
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

      {/* Letter Reveal Day & Universal Payment Config */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="vexa-panel rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">Letter Reveal Day Lock</h2>
          <p className="text-xs vexa-text-muted">
            Approved public letters stay sealed as swinging envelopes on trees until this exact date &amp; time.
          </p>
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

        <div className="vexa-panel rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">Universal Payment Provider</h2>
          <p className="text-xs vexa-text-muted">
            Primary route: <strong>{paymentConfig?.providerDisplayName || 'Razorpay (Unified Checkout)'}</strong> · Status:{' '}
            <span className={paymentConfig?.configured ? 'text-emerald-400 font-semibold' : 'text-[#D9B978] font-semibold'}>
              {paymentConfig?.configured ? `${paymentConfig.mode.toUpperCase()} Ready` : 'Unconfigured'}
            </span>
          </p>
          <p className="text-[11px] vexa-text-muted">
            {paymentConfig?.notice || 'Configure Razorpay server keys to enable live checkout and verified webhooks.'}
          </p>
          <p className="text-[11px] vexa-text-muted">
            Webhook HMAC-SHA256 verification:{' '}
            <strong className={paymentConfig?.webhookConfigured ? 'text-emerald-400' : 'text-[#E88DAF]'}>
              {paymentConfig?.webhookConfigured ? 'Active' : 'Missing RAZORPAY_WEBHOOK_SECRET'}
            </strong>{' '}
            · Active catalog items: {paymentConfig?.products.length ?? 0}
          </p>
        </div>
      </section>

      {/* Letters Moderation (recipient strictly read-only) */}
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
                    <span className="text-[#D9B978]">To {l.artistName} (read-only)</span>
                  </p>
                  <p className="text-xs vexa-text-muted">
                    {isLettersRevealed
                      ? l.body
                      : `Sealed until Reveal Day (${new Date(letterRevealDate).toLocaleDateString()}).`}
                  </p>
                  <p className="text-[11px] text-[#B98AE8]">
                    Status: {l.status} · Privacy: {l.privacy}
                    {l.spamFlag ? ' · ⚠ Duplicate/Spam flag' : ''}
                    {(l.reportCount ?? 0) > 0 ? ` · ${l.reportCount} report(s)` : ''}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => moderateLetter(l.id, 'Approved', modReason[l.id] || 'Approved for tree display')} className="h-8 rounded-lg bg-[#174C3A] px-2.5 text-[11px] font-semibold text-[#EFD69F] cursor-pointer">Approve</button>
                  <button type="button" onClick={() => moderateLetter(l.id, 'Rejected', modReason[l.id] || 'Needs respectful edits')} className="h-8 rounded-lg bg-[#9D3448] px-2.5 text-[11px] font-semibold text-white cursor-pointer">Reject</button>
                  <button type="button" onClick={() => moderateLetter(l.id, 'Removed', modReason[l.id] || 'Removed by moderator')} className="h-8 rounded-lg border border-[var(--vexa-border)] px-2.5 text-[11px] cursor-pointer">Remove</button>
                </div>
              </div>
              <input
                type="text"
                value={modReason[l.id] || ''}
                onChange={(e) => setModReason((prev) => ({ ...prev, [l.id]: e.target.value }))}
                placeholder="Optional moderation reason (logged in audit history)…"
                className="h-8 w-full max-w-md rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-[11px]"
              />
            </div>
          ))}
        </div>

        {/* User Reports Queue */}
        {letterReports.length > 0 && (
          <div className="pt-4 border-t border-[var(--vexa-border)] space-y-2">
            <h3 className="text-sm font-semibold text-[#E88DAF]">Reported Letters ({letterReports.filter((r) => r.status === 'Open').length} open)</h3>
            {letterReports.map((r) => (
              <div key={r.id} className="rounded-xl bg-[var(--vexa-surface)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span><strong>{r.letterTitle}</strong> ({r.artistName}) — {r.reason} <span className="vexa-text-muted">({r.status})</span></span>
                {r.status === 'Open' && (
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => resolveLetterReport(r.id, 'Reviewed')} className="h-7 rounded bg-[#174C3A] px-2 text-[11px] text-[#EFD69F] cursor-pointer">Mark Reviewed</button>
                    <button type="button" onClick={() => resolveLetterReport(r.id, 'Dismissed')} className="h-7 rounded border border-[var(--vexa-border)] px-2 text-[11px] cursor-pointer">Dismiss</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Moderation Audit History */}
        {letterModerationLogs.length > 0 && (
          <div className="pt-4 border-t border-[var(--vexa-border)] space-y-1.5">
            <h3 className="text-xs font-semibold text-[#D9B978]">Letter Moderation History</h3>
            {letterModerationLogs.slice(0, 10).map((log) => (
              <p key={log.id} className="text-[11px] vexa-text-muted">
                <strong>{log.action}</strong> on &ldquo;{log.letterTitle}&rdquo; ({log.artistName}) — {log.reason} · {log.moderator} at {log.createdAt}
              </p>
            ))}
          </div>
        )}
      </section>

      {/* Shared Tree Message Moderation */}
      <section className="vexa-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-semibold">
          Shared Christmas Tree Messages ({treeContributions.filter((t) => t.status === 'Pending').length} pending)
        </h2>
        <div className="divide-y divide-[var(--vexa-border)]">
          {treeContributions.slice(0, 8).map((t) => (
            <div key={t.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold">{t.artistName} · {t.contributorName} <span className="text-[#B98AE8]">({t.status})</span></p>
                <p className="vexa-text-muted">{t.message || t.decorationName}</p>
              </div>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => moderateTreeContribution(t.id, 'Approved')} className="h-7 rounded bg-[#174C3A] px-2.5 text-[#EFD69F] cursor-pointer">Approve</button>
                <button type="button" onClick={() => moderateTreeContribution(t.id, 'Removed')} className="h-7 rounded bg-[#9D3448] px-2.5 text-white cursor-pointer">Remove</button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Category Creator & Special Event */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
          className="vexa-panel rounded-2xl p-6 space-y-3"
        >
          <h2 className="font-display text-2xl font-semibold">Add Award Category</h2>
          <input
            type="text"
            value={catTitle}
            onChange={(e) => setCatTitle(e.target.value)}
            placeholder="Category title…"
            className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm"
          />
          <button type="submit" className="h-9 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] cursor-pointer">
            Publish Category
          </button>
        </form>

        <div className="vexa-panel rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-2xl font-semibold">Special Event Distribution</h2>
          <p className="text-xs vexa-text-muted">
            Award 1,000,000 audited promotional votes to the current leader of The Million Vote Moment.
          </p>
          <button
            type="button"
            onClick={grantPromoVotesToSpecialWinner}
            className="h-9 rounded-lg border border-[#D9B978]/50 px-4 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer"
          >
            Distribute 1,000,000 Promo Votes
          </button>
        </div>
      </div>

      {/* Audit Logs */}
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

      {/* Logos & Emblems */}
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

      {/* Colour Palettes */}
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

      {/* Typography */}
      <section className="vexa-panel rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-3xl font-semibold">Typography Scale</h2>
        <p className="font-display text-5xl font-semibold">Cormorant Garamond — Luxury Headings</p>
        <p className="font-sans text-base vexa-text-muted">Plus Jakarta Sans — Clean modern interface copy &amp; navigation controls.</p>
        <p className="font-mono text-sm text-[#D9B978] tabular-nums">IBM Plex Mono — 1,000,000 · 14 / 14 · 06d 18h 12m</p>
      </section>
    </div>
  );
};
