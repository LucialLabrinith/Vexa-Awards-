import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  RefreshCw,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import type { TransactionStatus } from '../types/vexa';

function statusClass(status: TransactionStatus): string {
  switch (status) {
    case 'Successful':
      return 'text-emerald-400';
    case 'Pending':
    case 'Refund pending':
      return 'text-[#D9B978]';
    case 'Failed':
    case 'Cancelled':
      return 'text-[#E88DAF]';
    case 'Refunded':
      return 'text-[#B98AE8]';
    default:
      return 'vexa-text-muted';
  }
}

export const MyPurchasesPage: React.FC = () => {
  const {
    paymentConfig,
    transactions,
    serverOwnedItemIds,
    refreshPaymentData,
    cancelCheckoutSession,
    requestRefundForTx,
    openCheckout,
    setRoute,
  } = useVexa();

  const [refundTxId, setRefundTxId] = useState<string | null>(null);
  const [refundReason, setRefundReason] = useState('');

  const ownedProducts = useMemo(() => {
    const ownedSet = new Set(serverOwnedItemIds);
    return (paymentConfig?.products || []).filter((p) =>
      p.itemIds.every((id) => ownedSet.has(id))
    );
  }, [paymentConfig?.products, serverOwnedItemIds]);

  return (
    <div className="space-y-8 vexa-page-enter">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D9B978]">
            <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Unified Transaction History</span>
          </p>
          <h1 className="mt-1 font-display text-4xl font-semibold">My VEXA Purchases</h1>
          <p className="mt-1 max-w-[62ch] text-xs vexa-text-muted">
            Every purchase made through VEXA&apos;s universal payment route appears here with its verified status,
            transaction ID, currency, refund status, and reusable digital ownership.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refreshPaymentData()}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[var(--vexa-border)] bg-[var(--vexa-bg-elevated)] px-4 text-xs font-semibold hover:border-[#D9B978]/60 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Refresh Ledger</span>
          </button>
          <button
            type="button"
            onClick={() => setRoute('winter')}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
          >
            <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Browse Decorations</span>
          </button>
        </div>
      </header>

      {/* Provider readiness notice */}
      {paymentConfig && (
        <div className="vexa-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {paymentConfig.configured ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-5 w-5 text-[#D9B978] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="text-xs">
              <p className="font-semibold">
                Provider: {paymentConfig.providerDisplayName} ·{' '}
                <span className={paymentConfig.configured ? 'text-emerald-400' : 'text-[#D9B978]'}>
                  {paymentConfig.configured ? `${paymentConfig.mode.toUpperCase()} Mode Ready` : 'Unconfigured'}
                </span>
              </p>
              <p className="vexa-text-muted mt-1">{paymentConfig.notice}</p>
            </div>
          </div>
          {!paymentConfig.configured && (
            <button
              type="button"
              onClick={() => openCheckout('bundle-crystal')}
              className="h-9 rounded-lg border border-[#D9B978]/50 px-3.5 text-xs font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer shrink-0"
            >
              Inspect Checkout Flow
            </button>
          )}
        </div>
      )}

      {/* Server-Verified Reusable Digital Ownership */}
      <section className="vexa-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold">Owned Reusable Items</h2>
          <span className="font-mono text-xs text-[#D9B978] tabular-nums">
            {serverOwnedItemIds.length} verified item(s)
          </span>
        </div>
        {ownedProducts.length === 0 ? (
          <p className="text-xs vexa-text-muted">
            No server-verified paid items owned yet. Items unlock strictly after a verified webhook confirms a{' '}
            <strong>Successful</strong> payment.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {ownedProducts.map((p) => (
              <div key={p.id} className="rounded-xl bg-[var(--vexa-surface)] p-4 space-y-1.5">
                <p className="text-sm font-semibold">{p.name}</p>
                <p className="text-[11px] vexa-text-muted">{p.description}</p>
                <p className="text-[11px] text-emerald-400 font-medium">
                  Owned · {p.reusable ? 'Reusable across trees & letters' : 'Single use'}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Transactions Ledger */}
      <section className="vexa-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-2xl font-semibold">Transaction Ledger</h2>
        {transactions.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium">No payment sessions recorded yet.</p>
            <p className="text-xs vexa-text-muted">
              Open any premium decoration, collection, or optional foil stationery to start a unified checkout session.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[var(--vexa-border)]">
            {transactions.map((tx) => (
              <article key={tx.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold">{tx.productName}</p>
                    <span className={`text-xs font-semibold ${statusClass(tx.status)}`}>
                      {tx.status}
                    </span>
                    {tx.refundStatus !== 'None' && (
                      <span className="text-[11px] text-[#B98AE8]">
                        · Refund: {tx.refundStatus}
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-[11px] text-[#D9B978] break-all">
                    {tx.id}
                  </p>
                  <p className="text-[11px] vexa-text-muted">
                    {new Date(tx.createdAt).toLocaleString()} · {tx.currency} {tx.amount} · Market: {tx.marketCode} ·{' '}
                    Method: {tx.paymentMethod} · Provider: {tx.provider} ({tx.providerMode})
                  </p>
                  {tx.tamperWarning && (
                    <p className="text-[11px] text-[#E88DAF]">{tx.tamperWarning}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(tx.status === 'Initiated' || tx.status === 'Pending') && (
                    <button
                      type="button"
                      onClick={() => void cancelCheckoutSession(tx.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E88DAF]/45 px-3 text-[11px] font-semibold text-[#E88DAF] hover:bg-[#9D3448]/20 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cancel</span>
                    </button>
                  )}
                  {tx.status === 'Successful' && tx.refundStatus === 'None' && (
                    <button
                      type="button"
                      onClick={() => setRefundTxId(refundTxId === tx.id ? null : tx.id)}
                      className="h-8 rounded-lg border border-[var(--vexa-border)] px-3 text-[11px] font-semibold hover:border-[#D9B978]/50 cursor-pointer"
                    >
                      Request Refund
                    </button>
                  )}
                </div>

                {refundTxId === tx.id && (
                  <div className="w-full md:w-auto flex items-center gap-2 pt-2">
                    <input
                      type="text"
                      value={refundReason}
                      onChange={(e) => setRefundReason(e.target.value)}
                      placeholder="Reason for refund review…"
                      className="h-8 rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await requestRefundForTx(tx.id, refundReason || 'Requested by buyer');
                        setRefundTxId(null);
                        setRefundReason('');
                      }}
                      className="h-8 rounded-lg bg-[#D9B978] px-3 text-[11px] font-semibold text-[#17121F] cursor-pointer"
                    >
                      Submit
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
