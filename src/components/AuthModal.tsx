import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck, X } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { VexaLogo } from './VexaLogo';
import type { VexaCountry } from '../types/vexa';

export const AuthModal: React.FC = () => {
  const {
    authModalOpen,
    authModalReason,
    closeAuthModal,
    signInWithEmail,
    registerWithEmail,
    signInWithGoogle,
    resetPassword,
    authLoading,
  } = useVexa();

  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [country, setCountry] = useState<VexaCountry | 'Other' | ''>('');
  const [dob, setDob] = useState('');
  const [consent, setConsent] = useState(false);
  const [formError, setFormError] = useState('');

  if (!authModalOpen) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!identifier.trim() || !password) {
      setFormError('Please enter your username (or email) and password.');
      return;
    }
    const res = await signInWithEmail(identifier.trim(), password);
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
      setFormError('Please enter a valid email address for recovery & Razorpay receipts.');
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
    if (!country) {
      setFormError('Please select your country.');
      return;
    }
    if (!dob) {
      setFormError('Please enter your date of birth.');
      return;
    }
    if (!consent) {
      setFormError('Please accept the Terms and Privacy Policy.');
      return;
    }
    const res = await registerWithEmail({
      displayName: displayName.trim(),
      username: cleanHandle,
      email: regEmail.trim(),
      password: regPassword,
      country,
      dateOfBirth: dob,
    });
    if (!res.ok && res.error) setFormError(res.error);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!identifier.includes('@')) {
      setFormError('Please enter your registered email address to receive a reset link.');
      return;
    }
    const res = await resetPassword(identifier.trim());
    if (!res.ok && res.error) {
      setFormError(res.error);
      return;
    }
    setMode('login');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sign in or create a VEXA 100 account"
      onClick={closeAuthModal}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0C0814]/84 p-4 backdrop-blur-md"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-[#D9B978]/45 bg-[#1B1426] p-6 sm:p-7 shadow-2xl vexa-page-enter"
      >
        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign-in modal"
          className="absolute right-4 top-4 h-8 w-8 rounded-lg border border-[#3B2A4A] flex items-center justify-center text-[#C7B7D4] hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5">
          <VexaLogo size="sm" />
          {authModalReason && (
            <p className="mt-3 rounded-lg border border-[#B98AE8]/40 bg-[#B98AE8]/12 px-3 py-2 text-xs text-[#DFC4FA]">
              {authModalReason}
            </p>
          )}
        </div>

        {mode !== 'forgot' && (
          <div className="mb-5 flex gap-1 rounded-lg border border-[#30203C] bg-[#140F1D] p-1">
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setMode('login');
              }}
              className={`flex-1 rounded-md py-2 text-xs font-semibold cursor-pointer ${
                mode === 'login' ? 'bg-[#D9B978] text-[#17121F]' : 'text-[#B7A8C6] hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setFormError('');
                setMode('register');
              }}
              className={`flex-1 rounded-md py-2 text-xs font-semibold cursor-pointer ${
                mode === 'register' ? 'bg-[#D9B978] text-[#17121F]' : 'text-[#B7A8C6] hover:text-white'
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
          <form onSubmit={(e) => void handleLogin(e)} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">
                Username or Email
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="@starlight_fan or you@example.com"
                autoComplete="username"
                className="h-11 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3.5 text-sm text-white placeholder:text-[#7F6E90] focus:border-[#D9B978] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">Password</label>
              <div className="relative">
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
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
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setFormError('');
                  setMode('forgot');
                }}
                className="text-xs text-[#B98AE8] hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
            <button
              type="submit"
              disabled={authLoading}
              className="h-11 w-full rounded-lg bg-[#D9B978] text-sm font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-55 cursor-pointer"
            >
              {authLoading ? 'Signing in…' : 'Sign In to VEXA 100'}
            </button>
            <button
              type="button"
              disabled={authLoading}
              onClick={() => void signInWithGoogle()}
              className="h-10 w-full rounded-lg border border-[#D9B978]/40 bg-[#21182C] text-xs font-semibold text-[#F1EAF3] hover:bg-[#30203C] cursor-pointer"
            >
              Or Continue with Google
            </button>
            <p className="text-center text-[11px] text-[#B7A8C6]">
              New members receive <span className="font-semibold text-[#EFD69F]">10 Tickets · 15 Hearts · 3 Puffs</span>.
            </p>
          </form>
        )}

        {mode === 'register' && (
          <form onSubmit={(e) => void handleRegister(e)} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">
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
              <div>
                <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">
                  Display Name *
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
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">
                Email (for recovery &amp; Razorpay receipts) *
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
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">Password (min 6) *</label>
                <input
                  type="password"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3 text-sm text-white focus:border-[#D9B978] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">Confirm *</label>
                <input
                  type="password"
                  required
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                  className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3 text-sm text-white focus:border-[#D9B978] focus:outline-none"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">Country *</label>
                <select
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value as VexaCountry | 'Other' | '')}
                  className="h-10 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-2.5 text-xs text-white focus:border-[#D9B978] focus:outline-none"
                >
                  <option value="">Select…</option>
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
                <label className="mb-1 block text-xs font-medium text-[#D5C9DF]">Date of birth *</label>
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
              <span>Includes 10 Welcome Tickets, 15 Hearts &amp; 3 Puffs. Under-18 accounts receive youth spending safeguards.</span>
            </p>
            <label className="flex items-start gap-2 text-xs text-[#C7B7D4] cursor-pointer">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                className="mt-0.5 accent-[#D9B978]"
              />
              <span>I agree to the VEXA Terms &amp; Community Safety Guidelines.</span>
            </label>
            <button
              type="submit"
              disabled={authLoading}
              className="h-11 w-full rounded-lg bg-[#D9B978] text-sm font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-55 cursor-pointer"
            >
              {authLoading ? 'Creating account…' : 'Create Account'}
            </button>
          </form>
        )}

        {mode === 'forgot' && (
          <form onSubmit={(e) => void handleForgot(e)} className="space-y-4">
            <div className="flex items-center gap-2 text-[#D9B978]">
              <KeyRound className="h-5 w-5" aria-hidden="true" />
              <h2 className="font-display text-2xl font-semibold text-white">Reset password</h2>
            </div>
            <input
              type="email"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com"
              className="h-11 w-full rounded-lg border border-[#3B2A4A] bg-[#140F1D] px-3.5 text-sm text-white focus:border-[#D9B978] focus:outline-none"
            />
            <button
              type="submit"
              className="h-11 w-full rounded-lg bg-[#B98AE8] text-sm font-semibold text-[#17121F] cursor-pointer"
            >
              Send Reset Link
            </button>
            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-xs text-[#C7B7D4] hover:text-white cursor-pointer"
            >
              Back to Sign In
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
