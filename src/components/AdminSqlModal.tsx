import React, { useState } from 'react';
import { Check, Copy, Database, X } from 'lucide-react';
import { TREE_ORNAMENTS_SQL } from '../data/treeOrnaments';

interface AdminSqlModalProps {
  open: boolean;
  onClose: () => void;
}

export const AdminSqlModal: React.FC<AdminSqlModalProps> = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(TREE_ORNAMENTS_SQL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0A0712]/85 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Admin SQL Setup"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="vexa-panel-gold w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-2xl p-6 space-y-4 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold text-[#D9B978] inline-flex items-center gap-1.5">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Supabase Database &amp; Realtime Setup</span>
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold">Admin SQL Setup</h2>
            <p className="mt-1 text-xs vexa-text-muted">
              Run this SQL in your Supabase SQL Editor to create the artist-isolated <code>public.tree_ornaments</code> table, RLS policies, and Realtime broadcast channel.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Admin SQL Setup"
            className="h-8 w-8 rounded-lg border border-[var(--vexa-border)] flex items-center justify-center cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#D9B978] px-4 text-xs font-semibold text-[#17121F] hover:bg-[#EFD69F] cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'SQL Copied!' : 'Copy SQL Snippet'}</span>
          </button>
        </div>

        <pre className="rounded-xl border border-[var(--vexa-border)] bg-[#0E0A17] p-4 text-[11px] font-mono text-[#E9E3DC] overflow-x-auto leading-relaxed">
          {TREE_ORNAMENTS_SQL}
        </pre>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-[var(--vexa-border)] px-5 text-xs font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
