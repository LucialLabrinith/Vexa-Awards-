import { initializeApp, getApps } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  updateProfile,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocFromServer,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

export const WELCOME_REWARD_GRANT = {
  freeTickets: 10,
  hearts: 15,
  puffs: 3,
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface RemoteUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  country: string;
  dateOfBirth?: string;
  isMinor?: boolean;
  role: 'member' | 'admin';
  freeTickets: number;
  hearts: number;
  puffs: number;
  xp: number;
  welcomeGrantClaimed: boolean;
  isSubscriber: boolean;
  bio?: string;
  username?: string;
  favoriteArtistId?: string;
  authProvider: 'google' | 'password';
}

export function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export async function ensureFirebaseProfile(
  fbUser: FirebaseUser,
  meta?: {
    displayName?: string;
    username?: string;
    favoriteArtistId?: string;
    country?: string;
    dateOfBirth?: string;
    isMinor?: boolean;
    authProvider?: 'google' | 'password';
  }
): Promise<{ profile: RemoteUserProfile; isNew: boolean }> {
  const path = `profiles/${fbUser.uid}`;
  const ref = doc(db, 'profiles', fbUser.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(ref);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    return {
      profile: existingSnap.data() as RemoteUserProfile,
      isNew: false,
    };
  }

  const providerId = fbUser.providerData[0]?.providerId || '';
  const authProvider: 'google' | 'password' =
    meta?.authProvider || (providerId.includes('google') ? 'google' : 'password');

  const safeEmail = clampString(fbUser.email || '', 160);
  const safeName = clampString(
    meta?.displayName ||
      fbUser.displayName ||
      safeEmail.split('@')[0] ||
      'VEXA Member',
    80
  );
  const safeCountry = clampString(meta?.country || 'Thailand', 60);

  const newProfileDoc = {
    uid: fbUser.uid,
    displayName: safeName,
    email: safeEmail,
    photoUrl: clampString(fbUser.photoURL || '', 500),
    country: safeCountry,
    dateOfBirth: clampString(meta?.dateOfBirth || '2000-05-15', 20),
    isMinor: Boolean(meta?.isMinor),
    role: 'member' as const,
    freeTickets: WELCOME_REWARD_GRANT.freeTickets,
    hearts: WELCOME_REWARD_GRANT.hearts,
    puffs: WELCOME_REWARD_GRANT.puffs,
    xp: 0,
    welcomeGrantClaimed: true,
    isSubscriber: false,
    bio: '',
    username: meta?.username ? meta.username.trim().toLowerCase().slice(0, 24) : '',
    favoriteArtistId: meta?.favoriteArtistId ? clampString(meta.favoriteArtistId, 80) : '',
    authProvider,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(ref, newProfileDoc);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    profile: {
      ...newProfileDoc,
    },
    isNew: true,
  };
}

export async function signInWithFirebaseGoogle(): Promise<FirebaseUser> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  const cred = await signInWithPopup(auth, provider);
  return cred.user;
}

export async function signUpWithFirebaseEmail(
  email: string,
  password: string,
  displayName: string
): Promise<FirebaseUser> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: clampString(displayName, 80) });
  }
  return cred.user;
}

export async function signInWithFirebaseEmail(
  email: string,
  password: string
): Promise<FirebaseUser> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function sendFirebasePasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function updateFirebaseProfileFields(
  userId: string,
  patch: {
    displayName?: string;
    username?: string;
    favoriteArtistId?: string;
    bio?: string;
    country?: string;
  }
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== userId) return;
  const path = `profiles/${userId}`;
  const ref = doc(db, 'profiles', userId);
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.displayName !== undefined) clean.displayName = clampString(patch.displayName, 80);
  if (patch.username !== undefined) clean.username = patch.username.trim().toLowerCase().slice(0, 24);
  if (patch.favoriteArtistId !== undefined) clean.favoriteArtistId = clampString(patch.favoriteArtistId, 80);
  if (patch.bio !== undefined) clean.bio = clampString(patch.bio, 400);
  if (patch.country !== undefined) clean.country = clampString(patch.country, 60);
  try {
    await updateDoc(ref, clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

export interface RemoteTreeDecoration {
  id: string;
  authorId: string;
  artistId: string;
  artistName: string;
  decorationId: string;
  decorationName: string;
  decorationGlyph: string;
  decorationColor: string;
  xPct: number;
  yPct: number;
  contributorName: string;
  publicNote: string;
  locationLabel: string;
  hasSealedLetter: boolean;
  isPublic: boolean;
  createdAtMs: number;
}

export async function saveRemoteTreeDecoration(item: {
  id: string;
  artistId: string;
  artistName: string;
  decorationId: string;
  decorationName: string;
  decorationGlyph: string;
  decorationColor: string;
  xPct: number;
  yPct: number;
  contributorName: string;
  publicNote?: string;
  locationLabel?: string;
  hasSealedLetter: boolean;
  isPublic: boolean;
}): Promise<boolean> {
  if (!auth.currentUser) return false;
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '');
  if (!safeId) return false;
  const ref = doc(db, 'treeDecorations', safeId);
  try {
    await setDoc(ref, {
      authorId: auth.currentUser.uid,
      artistId: clampString(item.artistId, 80),
      artistName: clampString(item.artistName, 100),
      decorationId: clampString(item.decorationId, 80),
      decorationName: clampString(item.decorationName, 80),
      decorationGlyph: clampString(item.decorationGlyph, 16),
      decorationColor: clampString(item.decorationColor, 32),
      xPct: Math.min(100, Math.max(0, Number(item.xPct) || 50)),
      yPct: Math.min(100, Math.max(0, Number(item.yPct) || 50)),
      contributorName: clampString(item.contributorName || 'Fan', 80),
      publicNote: item.isPublic && !item.hasSealedLetter ? clampString(item.publicNote || '', 300) : '',
      locationLabel: clampString(item.locationLabel || '', 80),
      hasSealedLetter: Boolean(item.hasSealedLetter),
      isPublic: Boolean(item.isPublic),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn('Could not publish decoration to communal tree:', err);
    return false;
  }
}

export function subscribeToArtistTreeDecorations(
  artistId: string,
  onUpdate: (items: RemoteTreeDecoration[]) => void
): () => void {
  if (!artistId) {
    onUpdate([]);
    return () => {};
  }
  const q = query(collection(db, 'treeDecorations'), where('artistId', '==', artistId));
  return onSnapshot(
    q,
    (snap) => {
      const items: RemoteTreeDecoration[] = snap.docs
        .map((d) => {
          const data = d.data();
          const ts = data.createdAt as { toMillis?: () => number } | undefined;
          return {
            id: d.id,
            authorId: String(data.authorId || ''),
            artistId: String(data.artistId || ''),
            artistName: String(data.artistName || ''),
            decorationId: String(data.decorationId || ''),
            decorationName: String(data.decorationName || ''),
            decorationGlyph: String(data.decorationGlyph || '✦'),
            decorationColor: String(data.decorationColor || '#D9B978'),
            xPct: Number(data.xPct) || 50,
            yPct: Number(data.yPct) || 50,
            contributorName: String(data.contributorName || 'Anonymous Fan'),
            publicNote: String(data.publicNote || ''),
            locationLabel: String(data.locationLabel || ''),
            hasSealedLetter: Boolean(data.hasSealedLetter),
            isPublic: Boolean(data.isPublic),
            createdAtMs: ts?.toMillis ? ts.toMillis() : Date.now(),
          };
        })
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      onUpdate(items);
    },
    (err) => {
      console.warn('Communal tree subscription error:', err);
    }
  );
}

export { firebaseConfig };
