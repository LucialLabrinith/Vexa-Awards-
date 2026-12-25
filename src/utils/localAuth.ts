import type { VexaCountry } from '../types/vexa';

export interface LocalRegisteredAccount {
  id: string;
  username: string; // lowercase unique handle
  displayName: string;
  email: string;
  passwordHash: string;
  salt: string;
  country: VexaCountry | 'Other';
  dateOfBirth: string;
  isMinor: boolean;
  isAdmin: boolean;
  isVip: boolean;
  hearts: number;
  freeTickets: number;
  puffs: number;
  xp: number;
  createdAt: string;
}

const STORAGE_KEY = 'vexa_local_accounts_v1';

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(input);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for non-HTTPS test environments (should not occur in modern browsers)
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

function makeSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(12);
    crypto.getRandomValues(arr);
    return Array.from(arr)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function readLocalAccounts(): LocalRegisteredAccount[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LocalRegisteredAccount[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalAccounts(accounts: LocalRegisteredAccount[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(accounts));
  } catch {
    // Ignore storage errors
  }
}

export function isLocalUsernameTaken(username: string): boolean {
  const clean = username.trim().toLowerCase().replace(/^@+/, '');
  return readLocalAccounts().some((a) => a.username === clean);
}

export function isLocalEmailTaken(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return readLocalAccounts().some((a) => a.email === clean);
}

export function findLocalEmailByUsername(username: string): string | null {
  const clean = username.trim().toLowerCase().replace(/^@+/, '');
  const found = readLocalAccounts().find((a) => a.username === clean);
  return found ? found.email : null;
}

export async function createLocalAccount(input: {
  id: string;
  username: string;
  displayName: string;
  email: string;
  password: string;
  country: VexaCountry | 'Other';
  dateOfBirth: string;
  isMinor: boolean;
  isAdmin: boolean;
}): Promise<LocalRegisteredAccount> {
  const salt = makeSalt();
  const passwordHash = await sha256Hex(`${salt}:${input.password}`);
  const account: LocalRegisteredAccount = {
    id: input.id,
    username: input.username.trim().toLowerCase().replace(/^@+/, ''),
    displayName: input.displayName.trim(),
    email: input.email.trim().toLowerCase(),
    passwordHash,
    salt,
    country: input.country,
    dateOfBirth: input.dateOfBirth,
    isMinor: input.isMinor,
    isAdmin: input.isAdmin,
    isVip: false,
    hearts: 15,
    freeTickets: 10,
    puffs: 3,
    xp: 0,
    createdAt: new Date().toISOString(),
  };
  const next = [...readLocalAccounts().filter((a) => a.username !== account.username), account];
  writeLocalAccounts(next);
  return account;
}

export async function verifyLocalAccountLogin(
  identifier: string,
  password: string
): Promise<LocalRegisteredAccount | null> {
  const clean = identifier.trim().toLowerCase().replace(/^@+/, '');
  const isEmail = clean.includes('@');
  const found = readLocalAccounts().find((a) => (isEmail ? a.email === clean : a.username === clean));
  if (!found) return null;
  const check = await sha256Hex(`${found.salt}:${password}`);
  return check === found.passwordHash ? found : null;
}
