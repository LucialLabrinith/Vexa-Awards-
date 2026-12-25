import React, { useState } from 'react';
import {
  Home,
  Compass,
  Award,
  Ticket,
  Gift,
  Wallet,
  Users,
  Mail,
  Gamepad2,
  Trophy,
  User,
  Bell,
  Settings,
  Shield,
  Palette,
  Menu,
  X,
  Heart,
  Sun,
  Moon,
  Trees,
  ShoppingBag,
  PanelLeftClose,
  PanelLeftOpen,
  Database,
  Plus,
  Crown,
  LogIn,
} from 'lucide-react';
import { VexaProvider, useVexa } from './context/VexaContext';
import { ChristmasProvider, useChristmas } from './context/ChristmasContext';
import { VexaLogo } from './components/VexaLogo';
import { WelcomeGatePage } from './components/WelcomeGatePage';
import { AuthModal } from './components/AuthModal';
import { OnboardingModal } from './components/OnboardingModal';
import { DashboardPage } from './components/DashboardPage';
import { DiscoveryPage } from './components/DiscoveryPage';
import { AwardsPage } from './components/AwardsPage';
import { VotingPage } from './components/VotingPage';
import { MissionsPage, WalletPage } from './components/MissionsWalletPages';
import { CommunitiesPage } from './components/CommunitiesPage';
import { LettersPage } from './components/LettersPage';
import { ArcadePage } from './components/ArcadePage';
import { WinterPremierePage } from './components/WinterPremierePage';
import { ArtistTreePage } from './components/ArtistTreePage';
import { AddArtistModal } from './components/AddArtistModal';
import { MyPurchasesPage } from './components/MyPurchasesPage';
import { UniversalCheckoutModal } from './components/UniversalCheckoutModal';
import { AdminSqlModal } from './components/AdminSqlModal';
import { LeaderboardsPage } from './components/LeaderboardsPage';
import {
  NotificationsPage,
  ProfilePage,
  SettingsPage,
} from './components/ProfileNotificationsPages';
import { AdminPage, BrandKitPage } from './components/AdminBrandKitPage';
import { NomineeModal } from './components/NomineeModal';
import type { PageRoute } from './types/vexa';

const NAV_ITEMS: Array<{ id: PageRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'discover', label: 'Nominees', icon: Compass },
  { id: 'awards', label: 'Awards', icon: Award },
  { id: 'vote', label: 'Vote', icon: Ticket },
  { id: 'leaderboards', label: 'Arenas & Rankings', icon: Trophy },
  { id: 'winter', label: 'Winter Premiere', icon: Trees },
  { id: 'purchases', label: 'My VEXA Purchases', icon: ShoppingBag },
  { id: 'missions', label: 'Daily Missions', icon: Gift },
  { id: 'wallet', label: 'Rewards Wallet', icon: Wallet },
  { id: 'communities', label: 'Communities', icon: Users },
  { id: 'letters', label: 'Letters Under Tree', icon: Mail },
  { id: 'arcade', label: 'VEXA Arcade', icon: Gamepad2 },
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'settings', label: 'Settings', icon: Settings },
  { id: 'admin', label: 'Super Admin', icon: Shield },
  { id: 'brand-kit', label: 'Brand Kit', icon: Palette },
];

const SnowOverlay: React.FC = () => {
  const { christmasEnabled, snowEnabled } = useChristmas();
  if (!christmasEnabled || !snowEnabled) return null;
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {Array.from({ length: 14 }, (_, i) => (
        <span
          key={i}
          className="vexa-snowflake absolute top-0 text-[10px] text-[#EFD69F]/60 select-none"
          style={{
            left: `${(i * 7.4) % 97}%`,
            ['--s-dur' as string]: `${11 + (i % 5) * 2.5}s`,
            ['--s-delay' as string]: `${(i * 0.9) % 7}s`,
            ['--s-drift' as string]: `${i % 2 === 0 ? 30 : -24}px`,
          }}
        >
          ❄
        </span>
      ))}
    </div>
  );
};

const AmbientStarsOverlay: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
    {[
      { l: '6%', t: '14%', c: '#D9B978', s: '9px', d: '6.2s', dl: '0s' },
      { l: '18%', t: '62%', c: '#B98AE8', s: '7px', d: '7.4s', dl: '1.2s' },
      { l: '34%', t: '24%', c: '#E88DAF', s: '8px', d: '6.8s', dl: '2.1s' },
      { l: '52%', t: '8%', c: '#EFD69F', s: '10px', d: '8.1s', dl: '0.7s' },
      { l: '68%', t: '48%', c: '#B98AE8', s: '7px', d: '7.0s', dl: '1.8s' },
      { l: '81%', t: '18%', c: '#D9B978', s: '9px', d: '6.5s', dl: '2.6s' },
      { l: '92%', t: '74%', c: '#E88DAF', s: '8px', d: '7.8s', dl: '0.4s' },
      { l: '12%', t: '86%', c: '#EFD69F', s: '7px', d: '6.9s', dl: '1.5s' },
    ].map((st, idx) => (
      <span
        key={idx}
        className="vexa-ambient-star absolute select-none leading-none"
        style={{
          left: st.l,
          top: st.t,
          color: st.c,
          fontSize: st.s,
          ['--st-dur' as string]: st.d,
          ['--st-delay' as string]: st.dl,
        }}
      >
        ✦
      </span>
    ))}
  </div>
);

const VexaShell: React.FC = () => {
  const {
    enteredGate,
    route,
    setRoute,
    theme,
    toggleTheme,
    wallet,
    artists,
    openTreeForArtist,
    unreadCount,
    toasts,
    user,
    isSuperAdmin,
    openAuthModal,
  } = useVexa();
  const { christmasEnabled, dailyDecRemaining, dailyDecLimit } = useChristmas();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [sqlModalOpen, setSqlModalOpen] = useState(false);
  const [addArtistOpen, setAddArtistOpen] = useState(false);

  const visibleNavItems = NAV_ITEMS.filter((item) => item.id !== 'admin' || isSuperAdmin);
  const isGuest = !user || user.id === 'guest-local';

  if (!enteredGate) {
    return (
      <>
        <WelcomeGatePage />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const totalTickets =
    wallet.freeTickets + wallet.purchasedTickets + wallet.subscriberAllowance;

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'discover':
        return <DiscoveryPage />;
      case 'awards':
        return <AwardsPage />;
      case 'vote':
        return <VotingPage />;
      case 'winter':
        return <WinterPremierePage />;
      case 'tree':
        return <ArtistTreePage />;
      case 'purchases':
        return <MyPurchasesPage />;
      case 'missions':
        return <MissionsPage />;
      case 'wallet':
        return <WalletPage />;
      case 'communities':
        return <CommunitiesPage />;
      case 'letters':
        return <LettersPage />;
      case 'arcade':
        return <ArcadePage />;
      case 'leaderboards':
        return <LeaderboardsPage />;
      case 'profile':
        return <ProfilePage />;
      case 'notifications':
        return <NotificationsPage />;
      case 'settings':
        return <SettingsPage />;
      case 'admin':
        return <AdminPage />;
      case 'brand-kit':
        return <BrandKitPage />;
      default:
        return <DashboardPage />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[var(--vexa-bg)] text-[var(--vexa-text)] relative">
      <AmbientStarsOverlay />
      <SnowOverlay />

      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen border-r border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] z-40 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[244px]'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--vexa-border)]">
          {!collapsed && <VexaLogo size="sm" />}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg vexa-text-muted hover:text-[var(--vexa-text)] cursor-pointer mx-auto"
          >
            {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = route === item.id;
            const isWinter = item.id === 'winter';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setRoute(item.id)}
                title={collapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActive
                    ? isWinter && christmasEnabled
                      ? 'bg-[#174C3A] text-[#EFD69F] border border-[#D9B978]/45'
                      : 'bg-[#D9B978]/18 text-[#D9B978] border border-[#D9B978]/35'
                    : 'vexa-text-muted hover:bg-[var(--vexa-surface)] hover:text-[var(--vexa-text)] border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && (
                  <span className="truncate flex-1 text-left">
                    {item.id === 'discover' ? `Nominees (${artists.length})` : item.label}
                  </span>
                )}
                {!collapsed && item.id === 'notifications' && unreadCount > 0 && (
                  <span className="font-mono text-[10px] font-semibold text-[#E88DAF] tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Floating Rewards & Utility Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-[var(--vexa-border)] bg-[var(--vexa-glass)] backdrop-blur-md">
          <div className="h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenu(true)}
                aria-label="Open menu"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vexa-border)] cursor-pointer"
              >
                <Menu className="h-4 w-4" />
              </button>
              <VexaLogo size="sm" />
            </div>

            <div className="hidden lg:flex items-center gap-2 text-xs vexa-text-muted">
              <span className="font-display text-lg font-semibold text-[var(--vexa-text)]">
                {visibleNavItems.find((n) => n.id === route)?.label || 'VEXA'}
              </span>
              {christmasEnabled && (
                <>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => setRoute('winter')}
                    className="text-[#D9B978] hover:underline cursor-pointer"
                  >
                    Winter Premiere
                  </button>
                </>
              )}
            </div>

            {/* Floating Wallet Readout, + Add Your Artist, Sign In & Owner-Only Crown */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isGuest) {
                    openAuthModal('Sign in or create an account to nominate an artist, group, or couple.');
                    return;
                  }
                  setAddArtistOpen(true);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#B98AE8]/60 bg-[#B98AE8]/16 px-2.5 sm:px-3.5 text-xs font-semibold text-[#DFC4FA] hover:bg-[#B98AE8] hover:text-[#17121F] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Add Your Artist</span>
                <span className="sm:hidden">Add</span>
              </button>

              {isGuest && (
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D9B978] px-3 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sign In</span>
                </button>
              )}

              {/* Hidden/Admin-Only Super-Admin Crown Icon */}
              {isSuperAdmin && (
                <button
                  type="button"
                  onClick={() => setRoute('admin')}
                  title="Super-Admin Command Center"
                  aria-label="Open Super-Admin Command Center"
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                    route === 'admin'
                      ? 'border-[#D9B978] bg-[#D9B978] text-[#17121F] shadow-[0_0_16px_rgba(217,185,120,0.45)]'
                      : 'border-[#D9B978]/55 bg-[#D9B978]/15 text-[#EFD69F] hover:bg-[#D9B978] hover:text-[#17121F]'
                  }`}
                >
                  <Crown className="h-4 w-4" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                onClick={() => setRoute('wallet')}
                className="inline-flex h-9 items-center gap-3 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 text-xs font-mono tabular-nums hover:border-[#D9B978]/50 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1 text-[#E88DAF]">
                  <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                  {wallet.hearts}
                </span>
                <span className="inline-flex items-center gap-1 text-[#D9B978]">
                  <Ticket className="h-3.5 w-3.5" aria-hidden="true" />
                  {totalTickets}
                </span>
                {christmasEnabled && (
                  <span className="hidden sm:inline text-[#B98AE8]">
                    {dailyDecRemaining}/{dailyDecLimit} 🎄
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle light or dark theme"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--vexa-border)] hover:border-[#D9B978]/50 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="h-4 w-4 text-[#D9B978]" />
                ) : (
                  <Moon className="h-4 w-4 text-[#7C4CB4]" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          {renderPage()}
        </main>

        <footer className="border-t border-[var(--vexa-border)] py-6 px-4 sm:px-6 lg:px-8 text-xs vexa-text-muted flex flex-col sm:flex-row items-center justify-between gap-3">
          <span>VEXA — Where fandom becomes legacy.</span>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <span>Thailand · South Korea · China/Taiwan · Japan · Philippines · Indonesia</span>
            <button
              type="button"
              onClick={() => setSqlModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9B978]/40 px-2.5 py-1 text-[11px] font-medium text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] transition-colors cursor-pointer"
            >
              <Database className="h-3 w-3" aria-hidden="true" />
              <span>Admin SQL Setup</span>
            </button>
          </div>
        </footer>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-[#0D0914]/80 backdrop-blur-sm flex"
          onClick={() => setMobileMenu(false)}
        >
          <aside
            className="w-64 max-w-[82vw] bg-[var(--vexa-bg-elevated)] h-full border-r border-[var(--vexa-border)] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-16 px-4 flex items-center justify-between border-b border-[var(--vexa-border)]">
              <VexaLogo size="sm" />
              <button
                type="button"
                onClick={() => setMobileMenu(false)}
                aria-label="Close menu"
                className="h-8 w-8 flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setRoute(item.id);
                      setMobileMenu(false);
                    }}
                    className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-xs font-medium cursor-pointer ${
                      route === item.id
                        ? 'bg-[#D9B978]/18 text-[#D9B978]'
                        : 'vexa-text-muted hover:bg-[var(--vexa-surface)]'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      <AuthModal />
      <OnboardingModal />
      <NomineeModal />
      <UniversalCheckoutModal />
      <AdminSqlModal open={sqlModalOpen} onClose={() => setSqlModalOpen(false)} />
      <AddArtistModal
        open={addArtistOpen}
        onClose={() => setAddArtistOpen(false)}
        onAdded={(artist) => openTreeForArtist(artist.id)}
      />
      <ToastStack toasts={toasts} />
    </div>
  );
};

const ToastStack: React.FC<{
  toasts: Array<{ id: number; message: string; tone: 'gold' | 'orchid' | 'rose' | 'neutral' }>;
}> = ({ toasts }) => (
  <div
    aria-live="polite"
    className="pointer-events-none fixed bottom-5 right-5 z-[60] flex flex-col items-end gap-2 max-w-[360px]"
  >
    {toasts.map((t) => (
      <div
        key={t.id}
        className={`vexa-toast-in pointer-events-auto rounded-xl border px-4 py-2.5 text-xs font-medium shadow-xl backdrop-blur-md ${
          t.tone === 'gold'
            ? 'border-[#D9B978]/55 bg-[#21182C]/95 text-[#EFD69F]'
            : t.tone === 'orchid'
              ? 'border-[#B98AE8]/55 bg-[#21182C]/95 text-[#DFC4FA]'
              : t.tone === 'rose'
                ? 'border-[#E88DAF]/55 bg-[#2A1624]/95 text-[#FBD3E2]'
                : 'border-[var(--vexa-border)] bg-[#1C1426]/95 text-[#F1EAF3]'
        }`}
      >
        {t.message}
      </div>
    ))}
  </div>
);

export default function App() {
  return (
    <VexaProvider>
      <ChristmasProvider>
        <VexaShell />
      </ChristmasProvider>
    </VexaProvider>
  );
}
