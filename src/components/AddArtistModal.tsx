import React, { useRef, useState } from 'react';
import { X, Upload, Sparkles } from 'lucide-react';
import { useVexa } from '../context/VexaContext';
import { COUNTRY_FLAGS, type Artist, type VexaCountry } from '../types/vexa';
import { compressImageFile } from '../utils/photoStorage';

interface AddArtistModalProps {
  open: boolean;
  onClose: () => void;
  onAdded?: (artist: Artist) => void;
}

const ALLOWED_COUNTRIES: VexaCountry[] = [
  'Thailand',
  'South Korea',
  'China',
  'Taiwan',
  'Japan',
  'Philippines',
  'Indonesia',
];

export const AddArtistModal: React.FC<AddArtistModalProps> = ({
  open,
  onClose,
  onAdded,
}) => {
  const { addArtist, pushToast } = useVexa();
  const [kind, setKind] = useState<'solo' | 'group' | 'couple'>('solo');
  const [name, setName] = useState('');
  const [partnerA, setPartnerA] = useState('');
  const [partnerB, setPartnerB] = useState('');
  const [country, setCountry] = useState<VexaCountry>('Thailand');
  const [category, setCategory] = useState('Actor');
  const [workNote, setWorkNote] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      pushToast('Please choose a valid image file (JPG, PNG, or WebP).', 'rose');
      return;
    }
    try {
      const compressed = await compressImageFile(file);
      setImagePreview(compressed);
    } catch {
      pushToast('Could not process that image.', 'rose');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter the artist, group, or couple name.');
      return;
    }
    if (kind === 'couple' && (!partnerA.trim() || !partnerB.trim())) {
      setError('Please enter both partner names for an on-screen couple.');
      return;
    }
    const created = addArtist({
      name: name.trim(),
      country,
      category:
        category.trim() ||
        (kind === 'couple' ? 'On-Screen Couple' : kind === 'group' ? 'Music Group' : 'Actor'),
      kind,
      partners: kind === 'couple' ? [partnerA.trim(), partnerB.trim()] : undefined,
      workNote: workNote.trim() || undefined,
      imageUrl: imagePreview || undefined,
    });
    if (!created) {
      setError('An artist or couple with that name is already in the list.');
      return;
    }
    setName('');
    setPartnerA('');
    setPartnerB('');
    setWorkNote('');
    setImagePreview('');
    onAdded?.(created);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add your own artist or couple"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0D0914]/82 backdrop-blur-md"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-2xl vexa-panel-gold p-6 sm:p-7 space-y-4 shadow-2xl vexa-page-enter max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#D9B978] inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Fan-Added Nominee</span>
            </p>
            <h2 className="mt-1 font-display text-3xl font-semibold">Add Any Artist, Group, or Couple</h2>
            <p className="mt-1 text-xs vexa-text-muted">
              100% FREE (<strong>0 ❤️ Hearts</strong>) — add any missing Asian solo artist, music/idol group, or on-screen couple with a dedicated <strong>3D Wishing Tree</strong> &amp; <strong>Fandom Community</strong>!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="vexa-text-muted hover:text-[var(--vexa-text)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 3-Way Type Switcher */}
        <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[var(--vexa-surface)] border border-[var(--vexa-border)]">
          {(
            [
              { id: 'solo', label: 'Solo Artist', defaultCat: 'Actor' },
              { id: 'group', label: 'Music / Idol Group', defaultCat: 'Music / Idol Group' },
              { id: 'couple', label: 'On-Screen Couple', defaultCat: 'On-Screen Couple' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setKind(opt.id);
                setCategory(opt.defaultCat);
                setError('');
              }}
              className={`h-9 rounded-lg px-1.5 text-[11px] font-semibold transition-colors cursor-pointer ${
                kind === opt.id ? 'bg-[#D9B978] text-[#17121F]' : 'vexa-text-muted hover:text-[var(--vexa-text)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {error && (
          <p className="rounded-lg border border-[#E88DAF]/45 bg-[#E88DAF]/12 px-3 py-2 text-xs text-[#FBD3E2]">
            {error}
          </p>
        )}

        <div>
          <label className="block text-xs font-medium vexa-text-muted mb-1">
            {kind === 'couple' ? 'Couple / Ship Name' : kind === 'group' ? 'Group Name' : 'Artist Name'}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={
              kind === 'couple'
                ? 'e.g. ForceBook or PerthSanta'
                : kind === 'group'
                  ? 'e.g. SEVENTEEN or &TEAM'
                  : 'e.g. Aou Thanaboon'
            }
            className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-sm focus:border-[#D9B978] focus:outline-none"
          />
        </div>

        {kind === 'couple' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1">
                Partner A Full Name
              </label>
              <input
                type="text"
                required
                value={partnerA}
                onChange={(e) => setPartnerA(e.target.value)}
                placeholder="First partner"
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium vexa-text-muted mb-1">
                Partner B Full Name
              </label>
              <input
                type="text"
                required
                value={partnerB}
                onChange={(e) => setPartnerB(e.target.value)}
                placeholder="Second partner"
                className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium vexa-text-muted mb-1">
              Country / Region
            </label>
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value as VexaCountry)}
              className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-2.5 text-xs focus:border-[#D9B978] focus:outline-none"
            >
              {ALLOWED_COUNTRIES.map((c) => (
                <option key={c} value={c}>
                  {COUNTRY_FLAGS[c]} {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium vexa-text-muted mb-1">
              Role / Category
            </label>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Actor, Singer, Idol…"
              className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium vexa-text-muted mb-1">
            Known For (optional)
          </label>
          <input
            type="text"
            value={workNote}
            onChange={(e) => setWorkNote(e.target.value)}
            placeholder="Drama, film, or album title…"
            className="h-10 w-full rounded-lg border border-[var(--vexa-border)] bg-[var(--vexa-surface)] px-3 text-xs focus:border-[#D9B978] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-dashed border-[var(--vexa-border-gold)] bg-[var(--vexa-surface)] p-3">
          {imagePreview ? (
            <img
              src={imagePreview}
              alt="Uploaded preview"
              className="h-14 w-14 rounded-lg object-cover object-top shrink-0"
            />
          ) : (
            <div className="h-14 w-14 rounded-lg bg-[#1D1528] border border-[var(--vexa-border)] flex items-center justify-center shrink-0 text-[#D9B978]">
              <Upload className="h-5 w-5" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium">Optional portrait photo</p>
            <p className="text-[11px] vexa-text-muted">
              Leave blank to automatically search Wikipedia for a 600px portrait.
            </p>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-8 rounded-lg border border-[#D9B978]/50 px-3 text-[11px] font-semibold text-[#D9B978] hover:bg-[#D9B978] hover:text-[#17121F] cursor-pointer shrink-0"
          >
            {imagePreview ? 'Change' : 'Upload'}
          </button>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 h-10 rounded-lg border border-[var(--vexa-border)] text-xs font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="flex-1 h-10 rounded-lg bg-[#D9B978] text-[#17121F] text-xs font-semibold hover:bg-[#EFD69F] cursor-pointer"
          >
            Add Artist &amp; Continue
          </button>
        </div>
      </form>
    </div>
  );
};
