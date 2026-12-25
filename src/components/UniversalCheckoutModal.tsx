import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Crown,
  Globe,
  Megaphone,
  ShieldCheck,
  Ticket,
  X,
  XCircle,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import type { PaymentTransaction } from '../types/vexa';

interface RazorpayInstance {
  open: () => void;
  on?: (event: string, callback: (response: unknown) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

type WebhookPlanId =
  | '1_ticket'
  | '6_tickets'
  | '35_tickets'
  | 'vip'
  | 'billboard_boost'
  | 'tree_premium';

interface WebhookPlanSpec {
  id: WebhookPlanId;
  itemType: WebhookPlanId;
  title: string;
  subtitle: string;
  priceLabel: string;
  amountPaise: number;
  customAmount?: boolean;
  minInr?: number;
  badge: string;
  icon: 'ticket' | 'vip' | 'boost';
}

const RAZORPAY_PLANS: Record<WebhookPlanId, WebhookPlanSpec> = {
  '1_ticket': {
    id: '1_ticket',
    itemType: '1_ticket',
    title: '1 Power Ticket',
    subtitle: 'Single official voting boost ticket credited directly to your VEXA wallet.',
    priceLabel: '$1 / ₹85',
    amountPaise: 8500,
    badge: 'Starter',
    icon: 'ticket',
  },
  '6_tickets': {
    id: '6_tickets',
    itemType: '6_tickets',
    title: '6 Power Tickets',
    subtitle: 'Value bundle of 6 Power Tickets (1 bonus ticket included).',
    priceLabel: '$5 / ₹425',
    amountPaise: 42500,
    badge: 'Popular',
    icon: 'ticket',
  },
  '35_tickets': {
    id: '35_tickets',
    itemType: '35_tickets',
    title: '35 Power Tickets',
    subtitle: 'Max fandom campaign pack with 10 bonus Power Tickets included.',
    priceLabel: '$25 / ₹2,100',
    amountPaise: 210000,
    badge: 'Best Value',
    icon: 'ticket',
  },
  vip: {
    id: 'vip',
    itemType: 'vip',
    title: 'VEXA VIP Membership',
    subtitle: 'Verified VIP badge, exclusive profile frame, and daily bonus tickets.',
    priceLabel: '$10 / ₹850',
    amountPaise: 85000,
    badge: 'VIP',
    icon: 'vip',
  },
  billboard_boost: {
    id: 'billboard_boost',
    itemType: 'billboard_boost',
    title: 'Group Boost / Billboard Pledge',
    subtitle: 'Support community boosts and billboard drives (minimum ₹425 / $5).',
    priceLabel: '₹425+ / $5+',
    amountPaise: 42500,
    customAmount: true,
    minInr: 425,
    badge: 'Community',
    icon: 'boost',
  },
  tree_premium: {
    id: 'tree_premium',
    itemType: 'tree_premium',
    title: 'Luxury 3D Tree Ornament Pack',
    subtitle: 'Unlocks Premium 3D Wishing Tree ornaments (Diamond Crown, Trophy, Halo Topper).',
    priceLabel: '$1 / ₹49',
    amountPaise: 4900,
    badge: '3D Tree',
    icon: 'vip',
  },
};

const PLAN_ORDER: WebhookPlanId[] = [
  '1_ticket',
  '6_tickets',
  '35_tickets',
  'vip',
  'tree_premium',
  'billboard_boost',
];

function isWebhookPlanId(id: string | null): id is WebhookPlanId {
  return Boolean(id && id in RAZORPAY_PLANS);
}

function formatPrice(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' || currency === 'THB' || currency === 'PHP' ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount}`;
  }
}

export const UniversalCheckoutModal: React.FC = () => {
  const {
    user,
    paymentConfig,
    activeCheckoutProductId,
    closeCheckout,
    startCheckoutSession,
    cancelCheckoutSession,
    refreshPaymentData,
    refreshSupabaseWallet,
    requireSignIn,
    pushToast,
    setRoute,
  } = useVexa();

  const isPlanCheckout = isWebhookPlanId(activeCheckoutProductId);
  const [selectedPlanId, setSelectedPlanId] = useState<WebhookPlanId>('6_tickets');
  const [customInrInput, setCustomInrInput] = useState<string>('425');

  const product = useMemo(
    () => paymentConfig?.products.find((p) => p.id === activeCheckoutProductId) || null,
    [activeCheckoutProductId, paymentConfig]
  );

  const markets = useMemo(
    () => paymentConfig?.supportedMarkets || [],
    [paymentConfig?.supportedMarkets]
  );

  const [marketCode, setMarketCode] = useState<string>('IN');
  const [selectedMethod, setSelectedMethod] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [activeTx, setActiveTx] = useState<PaymentTransaction | null>(null);

  useEffect(() => {
    if (!activeCheckoutProductId) {
      setError('');
      setStatusMessage('');
      setActiveTx(null);
      setSubmitting(false);
      return;
    }
    if (isWebhookPlanId(activeCheckoutProductId)) {
      setSelectedPlanId(activeCheckoutProductId);
      setCustomInrInput('425');
    }
    const defaultMarket =
      markets.find((m) => user?.country === 'Thailand' && m.code === 'TH') ||
      markets.find((m) => user?.country === 'Philippines' && m.code === 'PH') ||
      markets.find((m) => m.code === 'IN') ||
      markets[0];
    if (defaultMarket) {
      setMarketCode(defaultMarket.code);
      setSelectedMethod(defaultMarket.methods[0] || '');
    }
    setError('');
    setStatusMessage('');
    setActiveTx(null);
  }, [activeCheckoutProductId, markets, user?.country]);

  if (!activeCheckoutProductId) return null;

  const activePlan = RAZORPAY_PLANS[selectedPlanId];
  const publicRazorpayKey =
    (import.meta.env.VITE_RAZORPAY_KEY_ID as string | undefined)?.trim() ||
    paymentConfig?.publicKeyId ||
    '';

  const activeMarket = markets.find((m) => m.code === marketCode) || markets[0];
  const currency = activeMarket?.currency || 'INR';
  const serverPrice = product ? (product.prices[currency] ?? product.prices.USD ?? 0) : 0;
  const effectiveCurrency = product && product.prices[currency] !== undefined ? currency : 'USD';

  const parsedCustomInr = Math.floor(Number(customInrInput));
  const minInr = activePlan.minInr ?? 425;
  const effectiveAmountPaise = activePlan.customAmount
    ? Number.isFinite(parsedCustomInr) && parsedCustomInr >= minInr
      ? parsedCustomInr * 100
      : 0
    : activePlan.amountPaise;

  const handleOpenRazorpayPlan = () => {
    setError('');
    setStatusMessage('');

    // Require signed-in user (block Guest mode)
    if (!user || user.id === 'guest-local') {
      closeCheckout();
      requireSignIn();
      return;
    }

    if (user.isMinor) {
      setError('Paid digital purchases are paused for under-18 accounts.');
      return;
    }

    if (activePlan.customAmount && (!Number.isFinite(parsedCustomInr) || parsedCustomInr < minInr)) {
      setError(`Please enter a pledge amount of at least ₹${minInr} ($5).`);
      return;
    }

    if (!publicRazorpayKey) {
      setError(
        'Razorpay checkout key (VITE_RAZORPAY_KEY_ID) is not configured yet. No payment was attempted.'
      );
      return;
    }

    if (typeof window.Razorpay !== 'function') {
      setError(
        'Razorpay Checkout could not load. Please check your connection or disable script blockers and try again.'
      );
      return;
    }

    setSubmitting(true);

    try {
      const options: Record<string, unknown> = {
        key: publicRazorpayKey,
        amount: effectiveAmountPaise,
        currency: 'INR',
        name: 'VEXA',
        description: activePlan.title,
        notes: {
          email: user.email,
          item_type: activePlan.itemType,
        },
        prefill: {
          email: user.email,
          name: user.username || user.displayName,
        },
        theme: {
          color: '#D9B978',
        },
        handler: async (_response: unknown) => {
          pushToast('Payment Received! Updating Your VEXA Wallet...', 'gold');
          closeCheckout();
          await new Promise((resolve) => window.setTimeout(resolve, 2000));
          await refreshSupabaseWallet();
          await refreshPaymentData();
        },
        modal: {
          ondismiss: () => {
            setSubmitting(false);
          },
        },
      };

      const razorpay = new window.Razorpay(options);
      if (typeof razorpay.on === 'function') {
        razorpay.on('payment.failed', () => {
          setSubmitting(false);
          setError('Payment was not completed. No charges were confirmed.');
        });
      }
      razorpay.open();
      setSubmitting(false);
    } catch {
      setSubmitting(false);
      setError('Could not open Razorpay Checkout. Please try again.');
    }
  };

  const handleStartServerSession = async () => {
    if (!product || !activeMarket) return;
    if (!user || user.id === 'guest-local') {
      closeCheckout();
      requireSignIn();
      return;
    }
    setSubmitting(true);
    setError('');
    setStatusMessage('');
    const res = await startCheckoutSession({
      productId: product.id,
      marketCode: activeMarket.code,
      paymentMethod: selectedMethod || activeMarket.methods[0] || 'Debit/Credit Cards',
      expectedAmount: serverPrice,
    });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Could not create Razorpay checkout session.');
      return;
    }
    if (res.transaction) {
      setActiveTx(res.transaction);
    }
    setStatusMessage(
      res.message ||
        (res.configured
          ? 'Razorpay session created. Ownership unlocks strictly after verified webhook confirmation.'
          : 'Razorpay keys are not yet configured on the server. Session logged safely without charging.')
    );
  };

  const renderPlanIcon = (icon: WebhookPlanSpec['icon']) => {
    if (icon === 'vip') return <Crown className="h-4 w-4 text-[#D9B978]" aria-hidden="true" />;
    if (icon === 'boost') return <Megaphone className="h-4 w-4 text-[#E88DAF]" aria-hidden="true" />;
    return <Ticket className="h-4 w-4 text-[#B98AE8]" aria-hidden="true" />;
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#0D0914]/82 backdrop-blur-sm p-4"
      onClick={closeCheckout}
      role="dialog"
      aria-modal="true"
      aria-label="VEXA Razorpay Checkout"
    >
      <div
        className="vexa-panel-gold w-full max-w-xl rounded-2xl p-6 sm:p-7 space-y-5 max-h-[90vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#D9B978]">
              <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
              <span>VEXA Universal Checkout · Razorpay</span>
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold">
              {isPlanCheckout
                ? activePlan.title
                : product
                  ? product.name
                  : 'Complete Checkout'}
            </h2>
            <p className="mt-1 text-xs vexa-text-muted">
              One unified <strong>Razorpay</strong> checkout supporting UPI, Cards, Net Banking, and wallets.
            </p>
          </div>
          <button
            type="button"
            onClick={closeCheckout}
            aria-label="Close checkout"
            className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center hover:border-[#D9B978] cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isPlanCheckout ? (
          <>
            {/* Plan Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {PLAN_ORDER.map((planId) => {
                const plan = RAZORPAY_PLANS[planId];
                const selected = plan.id === selectedPlanId;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    onClick={() => {
                      setSelectedPlanId(plan.id);
                      setError('');
                    }}
                    className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                      plan.id === 'billboard_boost' ? 'sm:col-span-2' : ''
                    } ${
                      selected
                        ? 'border-[#D9B978] bg-[#D9B978]/14'
                        : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)] hover:border-[#D9B978]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                        {renderPlanIcon(plan.icon)}
                        <span>{plan.title}</span>
                      </span>
                      <span className="text-[10px] font-mono text-[#D9B978]">
                        {plan.badge}
                      </span>
                    </div>
                    <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-[var(--vexa-text)]">
                      {plan.priceLabel}
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Selected Plan Summary */}
            <div className="rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)] p-4 space-y-3">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{activePlan.title}</p>
                  <p className="text-[11px] vexa-text-muted mt-0.5">{activePlan.subtitle}</p>
                  <p className="text-[10px] text-[#B98AE8] mt-1 font-mono">
                    Credited to: {user?.email || 'Sign in required'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-xl font-semibold text-[#D9B978] tabular-nums">
                    {formatPrice(
                      activePlan.customAmount
                        ? Number.isFinite(parsedCustomInr) && parsedCustomInr > 0
                          ? parsedCustomInr
                          : 0
                        : activePlan.amountPaise / 100,
                      'INR'
                    )}
                  </p>
                  <p className="text-[10px] vexa-text-muted">INR · Razorpay</p>
                </div>
              </div>

              {activePlan.customAmount && (
                <div className="pt-2 border-t border-[var(--vexa-border)]">
                  <label
                    htmlFor="vexa-pledge-inr"
                    className="block text-[11px] font-medium vexa-text-muted mb-1"
                  >
                    Custom Pledge Amount (INR, minimum ₹{minInr})
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm text-[#D9B978]">₹</span>
                    <input
                      id="vexa-pledge-inr"
                      type="number"
                      min={minInr}
                      step={1}
                      value={customInrInput}
                      onChange={(e) => setCustomInrInput(e.target.value)}
                      className="h-9 w-36 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-3 font-mono text-sm focus:border-[#D9B978] focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {[425, 850, 2100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setCustomInrInput(String(preset))}
                          className="h-8 rounded-lg border border-[var(--vexa-border)] px-2.5 text-[11px] font-mono hover:border-[#D9B978] cursor-pointer"
                        >
                          ₹{preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!publicRazorpayKey && (
              <div className="rounded-xl border border-[#D9B978]/40 bg-[#D9B978]/10 p-3 text-xs text-[#EFD69F] flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Razorpay live key (<code>VITE_RAZORPAY_KEY_ID</code>) is not configured in this environment yet. Add your public key ID to enable Checkout.
                </span>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Digital Catalog Product Summary */}
            <div className="rounded-xl bg-[var(--vexa-surface)] p-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs font-semibold">
                  {product ? product.name : activeCheckoutProductId}
                </p>
                <p className="text-[11px] vexa-text-muted mt-0.5">
                  {product
                    ? product.description
                    : 'This product is managed through VEXA’s unified Razorpay checkout route.'}
                </p>
                <p className="text-[11px] text-[#B98AE8] mt-1">
                  {product?.reusable
                    ? 'Reusable digital item · Cosmetic only (zero voting advantage)'
                    : 'Server-validated Razorpay order'}
                </p>
              </div>
              {product && (
                <div className="text-right shrink-0">
                  <p className="font-mono text-xl font-semibold text-[#D9B978] tabular-nums">
                    {formatPrice(serverPrice, effectiveCurrency)}
                  </p>
                  <p className="text-[10px] vexa-text-muted">Razorpay · {effectiveCurrency}</p>
                </div>
              )}
            </div>

            {paymentConfig && (
              <div
                className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 ${
                  paymentConfig.configured
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-[#D9B978]/40 bg-[#D9B978]/10 text-[#EFD69F]'
                }`}
              >
                {paymentConfig.configured ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <span>{paymentConfig.notice}</span>
              </div>
            )}

            {markets.length > 0 && product && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-medium vexa-text-muted mb-1 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[#D9B978]" aria-hidden="true" />
                    <span>Market &amp; Currency</span>
                  </label>
                  <select
                    value={marketCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setMarketCode(code);
                      const found = markets.find((m) => m.code === code);
                      if (found) setSelectedMethod(found.methods[0] || '');
                    }}
                    className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
                  >
                    {markets.map((m) => (
                      <option key={m.code} value={m.code} disabled={!m.enabled}>
                        {m.label} ({m.currency}){!m.enabled ? ' — Unavailable' : ''}
                      </option>
                    ))}
                  </select>
                  {activeMarket?.note && (
                    <p className="text-[10px] vexa-text-muted mt-1">{activeMarket.note}</p>
                  )}
                </div>

                {activeMarket && activeMarket.methods.length > 0 && (
                  <div>
                    <p className="text-[11px] font-medium vexa-text-muted mb-1.5">
                      Supported Razorpay Payment Method
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {activeMarket.methods.map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setSelectedMethod(method)}
                          className={`h-8 rounded-lg px-3 text-xs font-medium border cursor-pointer transition-colors ${
                            selectedMethod === method
                              ? 'border-[#D9B978] bg-[#D9B978]/18 text-[#EFD69F]'
                              : 'border-[var(--vexa-border)] bg-[var(--vexa-surface)] vexa-text-muted hover:text-[var(--vexa-text)]'
                          }`}
                        >
                          {method}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {error && (
          <div className="rounded-lg border border-[#E88DAF]/50 bg-[#9D3448]/20 p-3 text-xs text-[#FBD3E2]">
            {error}
          </div>
        )}

        {statusMessage && (
          <div className="rounded-lg border border-[#B98AE8]/45 bg-[#B98AE8]/10 p-3 text-xs space-y-1.5">
            <p>{statusMessage}</p>
            {activeTx && (
              <p className="font-mono text-[11px] text-[#D9B978]">
                Session ID: {activeTx.id} · Status: {activeTx.status}
              </p>
            )}
          </div>
        )}

        <p className="text-[11px] vexa-text-muted flex items-start gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5 text-[#D9B978] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Items and tickets are credited strictly after our verified Razorpay webhook confirms payment capture. Your wallet refreshes live automatically.
          </span>
        </p>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={() => {
              closeCheckout();
              setRoute('purchases');
            }}
            className="text-xs font-semibold text-[#D9B978] hover:underline cursor-pointer"
          >
            View My VEXA Purchases →
          </button>

          <div className="flex flex-wrap gap-2">
            {isPlanCheckout ? (
              <button
                type="button"
                disabled={submitting || effectiveAmountPaise <= 0}
                onClick={handleOpenRazorpayPlan}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-50 cursor-pointer"
              >
                <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {submitting
                    ? 'Opening Razorpay…'
                    : `Pay ${formatPrice(effectiveAmountPaise / 100, 'INR')} with Razorpay`}
                </span>
              </button>
            ) : (
              <>
                {activeTx && (activeTx.status === 'Initiated' || activeTx.status === 'Pending') && (
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await cancelCheckoutSession(activeTx.id);
                      if (ok) setActiveTx(null);
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E88DAF]/50 px-4 text-xs font-semibold text-[#E88DAF] hover:bg-[#9D3448]/20 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Cancel Session</span>
                  </button>
                )}
                {product && !activeTx && (
                  <button
                    type="button"
                    disabled={submitting || !activeMarket?.enabled}
                    onClick={() => void handleStartServerSession()}
                    className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D9B978] px-5 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] disabled:opacity-50 cursor-pointer"
                  >
                    <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {submitting
                        ? 'Starting Razorpay…'
                        : `Start Razorpay Checkout (${formatPrice(serverPrice, effectiveCurrency)})`}
                    </span>
                  </button>
                )}
              </>
            )}
            <button
              type="button"
              onClick={closeCheckout}
              className="h-10 rounded-xl border border-[var(--vexa-border)] px-4 text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
