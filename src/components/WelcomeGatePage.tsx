import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight, ShieldCheck, KeyRound } from 'lucide-react';
import { VEXA_MEDIA } from '../catalog/platformData';
import { CHRISTMAS_MEDIA } from '../catalog/christmasData';
import { useVexa } from '../context/VexaContext';
import { useChristmas } from '../context/ChristmasContext';
import { VexaLogo } from './VexaLogo';
import type { VexaCountry } from '../types/vexa';

type GateMode = 'welcome' | 'login' | 'register' | 'forgot';

export const WelcomeGatePage: React.FC = () => {
  const {
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
    authLoading,
    activeAuthProvider,
    exploreAsGuest,
  } = useVexa();
  const { christmasEnabled } = useChristmas();
  const [gateOpen, setGateOpen] = useState(false);
  const [mode, setMode] = useState<GateMode>('welcome');
  const [showPw, setShowPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register form
  const [displayName, setDisplayName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [country, setCountry] = useState<VexaCountry | 'Other' | ''>('');
  const [dob, setDob] = useState('');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState('');

  const openGateTo = (target: GateMode) => {
    setFormError('');
    setGateOpen(true);
    window.setTimeout(() => {
      setMode(target);
    }, 360);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!email.trim() || !password) {
      setFormError('Please enter both your username (or email) and password.');
      return;
    }
    const res = await signInWithEmail(email.trim(), password);
    if (!res.ok && res.error) setFormError(res.error);
  };

  const handleGoogleLogin = async () => {
    setFormError('');
    const res = await signInWithGoogle();
    if (!res.ok && res.error) setFormError(res.error);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanHandle = regUsername.trim().toLowerCase().replace(/^@+/, '');
    if (!/^[a-z0-9_.]{3,24}$/.test(cleanHandle)) {
      setFormError('A unique username (3–24 letters, numbers, dots, or underscores) is required.');
      return;
    }
    if (!displayName.trim()) {
      setFormError('Please enter your display name.');
      return;
    }
    if (!regEmail.includes('@')) {
      setFormError('Please provide a valid email address for recovery & Razorpay receipts.');
      return;
    }
    if (regPassword.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirm) {
      setFormError('Passwords do not match.');
      return;
    }
    if (!consent) {
      setFormError('Please accept the Terms and Privacy Policy to continue.');
      return;
    }
    if (!country) {
      setFormError('Please select your country.');
      return;
    }
    if (!dob) {
      setFormError('Please enter your date of birth.');
      return;
    }
    const res = await registerWithEmail({
      displayName,
      username: cleanHandle,
      email: regEmail,
      password: regPassword,
      country,
      dateOfBirth: dob,
    });
    if (!res.ok && res.error) setFormError(res.error);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = await resetPassword(email);
    if (!res.ok && res.error) {
      setFormError(res.error);
      return;
    }
    setMode('login');
  };

  const particles = [
    { left: '12%', top: '22%', dur: '6.5s', delay: '0s' },
    { left: '24%', top: '74%', dur: '8s', delay: '1s' },
    { left: '38%', top: '18%', dur: '7.2s', delay: '0.5s' },
    { left: '62%', top: '26%', dur: '6.8s', delay: '1.6s' },
    { left: '78%', top: '68%', dur: '9s', delay: '0.4s' },
    { left: '88%', top: '20%', dur: '7.5s', delay: '2s' },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#17121F] text-[#F1EAF3] flex items-center justify-center">
      {/* Golden Gate Palace Background (Winter Premiere edition when enabled) */}
      <div className={`fixed inset-0 z-0 overflow-hidden ${gateOpen ? 'vexa-gate-open' : ''}`}>
        <img
          src={christmasEnabled ? CHRISTMAS_MEDIA.christmasGate : VEXA_MEDIA.goldenGate}
          alt={
            christmasEnabled
              ? 'Luxury golden Christmas entrance gate flanked by decorated evergreen trees'
              : 'Grand golden entrance gate to the VEXA awards hall'
          }
          className="h-full w-full object-cover scale-[1.02]"
        />
        <div
          aria-hidden="true"
          className="vexa-gate-door-left pointer-events-none absolute inset-y-0 left-0 w-1/2 border-r-2 border-[#D9B978]/65 bg-gradient-to-r from-[#17121F]/65 via-[#2A1D35]/38 to-[#D9B978]/18 backdrop-blur-[1px]"
        />
        <div
          aria-hidden="true"
          className="vexa-gate-door-right pointer-events-none absolute inset-y-0 right-0 w-1/2 border-l-2 border-[#D9B978]/65 bg-gradient-to-l from-[#17121F]/65 via-[#2A1D35]/38 to-[#D9B978]/18 backdrop-blur-[1px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#17121F] via-[#17121F]/45 to-[#17121F]/58"
        />
      </div>

      {/* Subtle Floating Gold Dust / Golden Snowflakes */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {particles.map((p, idx) => (
          <span
            key={idx}
            className="vexa-particle absolute h-1.5 w-1.5 rounded-full bg-[#EFD69F]"
            style={{
              left: p.left,
              top: p.top,
              ['--p-dur' as string]: p.dur,
              ['--p-delay' as string]: p.delay,
            }}
          />
        ))}
        {christmasEnabled &&
          Array.from({ length: 14 }, (_, i) => (
            <span
              key={`sf-${i}`}
              className="vexa-snowflake absolute top-0 text-[#EFD69F]/80 text-xs select-none"
              style={{
                left: `${(i * 7.3) % 98}%`,
                ['--s-dur' as string]: `${9 + (i % 5) * 2.2}s`,
                ['--s-delay' as string]: `${(i * 0.7) % 6}s`,
                ['--s-drift' as string]: `${i % 2 === 0 ? 32 : -26}px`,
              }}
            >
              ❄
            </span>
          ))}
      </div>

      {/* Foreground Content */}
      <div className="relative z-20 w-full max-w-4xl px-5 py-10 flex flex-col items-center">
        {mode === 'welcome' ? (
          <div className="text-center max-w-2xl vexa-page-enter">
            <div className="flex justify-center mb-5">
              <VexaLogo size="lg" />
            </div>

            {christmasEnabled && (
              <p className="mb-3 text-xs font-medium tracking-[0.22em] text-[#EFD69F] uppercase">
                VEXA Winter Premiere · A Season of Stars
              </p>
            )}

            <h1
              className="font-display font-semibold tracking-tight text-[#F1EAF3] leading-[1.05]"
              style={{ fontSize: 'clamp(2.75rem, 5.8vw, 4.6rem)', textWrap: 'balance' }}
            >
              Where fandom becomes legacy.
            </h1>

            <p className="mt-5 mx-auto max-w-[50ch] text-base leading-relaxed text-[#E3D7EA]">
              A world built for the artists you love, the communities you create, and the
              moments you make unforgettable.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => openGateTo('login')}
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#D9B978] px-7 text-sm font-semibold text-[#17121F] hover:bg-[#EFD69F] transition-colors cursor-pointer whitespace-nowrap shadow-[0_14px_34px_-12px_rgba(217,185,120,0.65)]"
              >
                <span>
                  {christmasEnabled ? 'Enter the Christmas Premiere' : 'Enter VEXA'}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => openGateTo('register')}
                className="inline-flex h-12 items-center rounded-xl border border-[#D9B978]/50 bg-[#21182C]/75 px-6 text-sm font-semibold text-[#F1EAF3] hover:bg-[#30203C] transition-colors backdrop-blur-md cursor-pointer whitespace-nowrap"
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={exploreAsGuest}
                className="inline-flex h-12 items-center rounded-xl border border-[#B98AE8]/40 bg-[#17121F]/65 px-6 text-sm font-medium text-[#E4D8EC] hover:border-[#E88DAF] hover:text-white transition-colors backdrop-blur-md cursor-pointer whitespace-nowrap"
              >
                Explore VEXA
              </button>
            </div>

            <p className="mt-8 text-xs text-[#C7B7D4]/85 tracking-wide">
              Thailand · South Korea · China &amp; Taiwan · Japan · Philippines · Indonesia
            </p>
          </div>
        ) : (
          <div className="w-full max-w-md rounded-2xl border border-[#D9B978]/35 bg-[#1B1426]/90 p-7 sm:p-8 shadow-2xl backdrop-blur-xl vexa-page-enter">
            <div className="flex items-center justify-between gap-4 mb-6">
              <VexaLogo size="sm" />
              <button
                type="button"
                onClick={() => {
                  setGateOpen(false);
                  setMode('welcome');
                }}
                className="text-xs text-[#C7B7D4] hover:text-[#EFD69F] cursor-pointer whitespace-nowrap"
              >
                Back to Gate
              </button>
            </div>

            {/* Mode Switcher */}
            {mode !== 'forgot' && (
              <div className="flex gap-1 p-1 rounded-lg bg-[#140F1D] border border-[#30203C] mb-6">
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setMode('login');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#D9B978] text-[#17121F]'
                      : 'text-[#B7A8C6] hover:text-white'
                  }`}
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormError('');
                    setMode('register');
                  }}
                  className={`flex-1 py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#D9B978] text-[#17121F]'
                      : 'text-[#B7A8C6] hover:text-white'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {formError && (
              <div className="mb-4 rounded-lg border border-[#E88DAF]/50 bg-[#E88DAF]/12 px-3 py-2 text-xs text-[#FBD3E2]">
                {formError}
              </div>
            )}

            {mode === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#D5C9DF] mb-1.5">
                    Username or Email
                  </label>
                  <input
                    type="text"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="@starlight_fan or you@example.com"
                    autoComplete="username"
                    className="h-11 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3.5 text-sm text-white placeholder:text-[#7F6E90] focus:border-[#D9B978] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D5C9DF] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPw ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="h-11 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] pl-3.5 pr-10 text-sm text-white placeholder:text-[#7F6E90] focus:border-[#D9B978] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((s) => !s)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#A798B6] hover:text-white cursor-pointer"
                    >
                      {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <label className="inline-flex items-center gap-2 text-[#C7B7D4] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="rounded border-[#3B2A4A] accent-[#D9B978]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setMode('forgot')}
                    className="text-[#B98AE8] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full h-11 rounded-lg bg-[#D9B978] text-[#17121F] text-sm font-semibold hover:bg-[#EFD69F] transition-colors cursor-pointer disabled:opacity-55"
                >
                  {authLoading ? 'Signing in…' : 'Login to VEXA'}
                </button>

                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleGoogleLogin()}
                  className="w-full h-11 rounded-lg border border-[#D9B978]/45 bg-[#21182C] text-xs font-semibold text-[#F1EAF3] hover:bg-[#30203C] hover:border-[#D9B978] transition-colors cursor-pointer disabled:opacity-55 flex items-center justify-center gap-2.5"
                >
                  <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.2-1.4 3.6-5.5 3.6-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.2.8 3.9 1.5l2.7-2.6C16.9 2.8 14.7 1.8 12 1.8 6.4 1.8 1.8 6.4 1.8 12s4.6 10.2 10.2 10.2c5.9 0 9.8-4.1 9.8-10 0-.7-.1-1.2-.2-1.8H12z"
                    />
                  </svg>
                  <span>
                    {authLoading
                      ? 'Connecting Google…'
                      : `Continue with Google (${activeAuthProvider === 'supabase' ? 'Supabase' : 'Firebase'})`}
                  </span>
                </button>

                <p className="text-center text-[11px] text-[#B7A8C6]">
                  First-time members receive <span className="text-[#EFD69F] font-semibold">10 Tickets · 15 Hearts · 3 Puffs</span> automatically.
                </p>

                <div className="pt-2 border-t border-[#2E213C] text-center">
                  <button
                    type="button"
                    onClick={exploreAsGuest}
                    className="text-xs font-medium text-[#D9B978] hover:underline cursor-pointer"
                  >
                    Continue as Guest Explorer
                  </button>
                </div>
              </form>
            )}

            {mode === 'register' && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#D5C9DF] mb-1">
                      Display name
                    </label>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Your name"
                      className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3 text-sm text-white placeholder:text-[#7F6E90] focus:border-[#D9B978] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#D5C9DF] mb-1">
                      Unique Username *
                    </label>
                    <input
                      type="text"
                      required
                      value={regUsername}
                      onChange={(e) => setRegUsername(e.target.value.replace(/^@+/, ''))}
                      placeholder="starlight_fan"
                      className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3 text-sm text-white placeholder:text-[#7F6E90] focus:border-[#D9B978] focus:outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#D5C9DF] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3 text-sm text-white placeholder:text-[#7F6E90] focus:border-[#D9B978] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#D5C9DF] mb-1">
                      Password
                    </label>
                    <input
                      type="password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3 text-sm text-white focus:border-[#D9B978] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#D5C9DF] mb-1">
                      Confirm
                    </label>
                    <input
                      type="password"
                      required
                      value={regConfirm}
                      onChange={(e) => setRegConfirm(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3 text-sm text-white focus:border-[#D9B978] focus:outline-none"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#D5C9DF] mb-1">
                      Country
                    </label>
                    <select
                      required
                      value={country}
                      onChange={(e) => setCountry(e.target.value as VexaCountry | 'Other' | '')}
                      className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-2.5 text-xs text-white focus:border-[#D9B978] focus:outline-none"
                    >
                      <option value="">Select country…</option>
                      <option value="Thailand">Thailand</option>
                      <option value="South Korea">South Korea</option>
                      <option value="China">China</option>
                      <option value="Taiwan">Taiwan</option>
                      <option value="Japan">Japan</option>
                      <option value="Philippines">Philippines</option>
                      <option value="Indonesia">Indonesia</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#D5C9DF] mb-1">
                      Date of birth
                    </label>
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-2.5 text-xs text-white focus:border-[#D9B978] focus:outline-none"
                    />
                  </div>
                </div>

                <p className="flex items-start gap-2 rounded-lg bg-[#281D34] p-2.5 text-[11px] text-[#CEBFD9]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#B98AE8] mt-0.5" aria-hidden="true" />
                  <span>
                    Accounts under 18 automatically receive youth spending safeguards pausing paid
                    ticket purchases and subscriptions.
                  </span>
                </p>

                <label className="flex items-start gap-2 text-xs text-[#C7B7D4] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 accent-[#D9B978]"
                  />
                  <span>I agree to the VEXA Terms, Community Safety Guidelines, and Privacy Policy.</span>
                </label>

                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full h-11 rounded-lg bg-[#D9B978] text-[#17121F] text-sm font-semibold hover:bg-[#EFD69F] transition-colors cursor-pointer disabled:opacity-55"
                >
                  {authLoading ? 'Creating account…' : 'Create Account'}
                </button>
                <button
                  type="button"
                  disabled={authLoading}
                  onClick={() => void handleGoogleLogin()}
                  className="w-full h-10 rounded-lg border border-[#D9B978]/40 bg-[#21182C] text-xs font-medium text-[#E5DCEC] hover:border-[#D9B978] transition-colors cursor-pointer disabled:opacity-55"
                >
                  Or Continue with Google
                </button>
              </form>
            )}

            {mode === 'forgot' && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div className="flex items-center gap-2 text-[#D9B978]">
                  <KeyRound className="h-5 w-5" aria-hidden="true" />
                  <h2 className="font-display text-2xl font-semibold text-white">Reset password</h2>
                </div>
                <p className="text-xs text-[#C7B7D4]">
                  Enter your account email. In production, a secure verification link will be sent.
                </p>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3.5 text-sm text-white focus:border-[#D9B978] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full h-11 rounded-lg bg-[#B98AE8] text-[#17121F] text-sm font-semibold hover:opacity-95 cursor-pointer"
                >
                  Send Reset Link
                </button>
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="w-full text-xs text-[#C7B7D4] hover:text-white cursor-pointer"
                >
                  Back to Login
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
