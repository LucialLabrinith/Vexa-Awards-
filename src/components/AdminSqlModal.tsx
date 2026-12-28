import React, { useState } from 'react';
import { Check, Copy, Database, X } from 'lucide-react';
import { PROFILES_ADMIN_SQL, TREE_ORNAMENTS_SQL } from '../catalog/treeOrnaments';

interface AdminSqlModalProps {
  open: boolean;
  onClose: () => void;
}

export const AdminSqlModal: React.FC<AdminSqlModalProps> = ({ open, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [activeSql, setActiveSql] = useState<'all' | 'profiles' | 'trees'>('all');

  if (!open) return null;

  const snippet =
    activeSql === 'profiles'
      ? PROFILES_ADMIN_SQL
      : activeSql === 'trees'
        ? TREE_ORNAMENTS_SQL
        : `${PROFILES_ADMIN_SQL}\n\n${TREE_ORNAMENTS_SQL}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(snippet);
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
              Run this SQL in your Supabase SQL Editor to add <code>is_admin</code>, unique <code>username</code> indexing, streak tracking columns, secure username login lookup, <code>vexa_settings</code>, and the artist-isolated <code>public.tree_ornaments</code> table.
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

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex gap-1 p-1 rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)]">
            {([
              ['all', 'All SQL'],
              ['profiles', 'Profiles & Admin'],
              ['trees', '3D Tree Ornaments'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveSql(id)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                  activeSql === id ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-text-muted'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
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
          {snippet}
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
