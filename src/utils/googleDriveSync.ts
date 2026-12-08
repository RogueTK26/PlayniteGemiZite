/**
 * ====================================================================================================
 * PlayniteGemiZite — Google Drive Client-Side Backup & Opportunistic Sync Connector (Zero Hardcoded Secrets)
 * File: src/utils/googleDriveSync.ts
 * ====================================================================================================
 *
 * [Privacy & Security Architecture — Zero Secrets in Repository & Zero Hardcoded Personal Accounts]:
 * - Contains ZERO API keys, ZERO OAuth secrets, and ZERO hardcoded personal accounts in source control.
 * - Supports two clean, client-side user sign-in paths (every end user signs into THEIR OWN Google Drive):
 *     1. Google Identity Services (GIS) OAuth2 Token Client (`VITE_GOOGLE_OAUTH_CLIENT_ID` env var OR
 *        a user-entered public Google OAuth Web Client ID stored locally on their device — requires ZERO API keys!).
 *     2. Optional Firebase Web Auth (`VITE_FIREBASE_API_KEY` + `VITE_FIREBASE_AUTH_DOMAIN` + `VITE_FIREBASE_PROJECT_ID`
 *        supplied via `.env.local` or GitHub Actions build secrets, never committed to Git).
 * - Requests ONLY the least-privilege scope `https://www.googleapis.com/auth/drive.file`, meaning
 *   PlayniteGemiZite can ONLY read, create, update, and delete backup files created by PlayniteGemiZite
 *   itself (stored in a dedicated `PlayniteGemiZite Backups` folder).
 * - Access tokens are cached STRICTLY IN MEMORY (`cachedAccessToken`) and NEVER written to
 *   `localStorage` or `sessionStorage`.
 * - All mutating operations (`uploadGoogleDriveBackup`, `deleteGoogleDriveBackup`) must be invoked ONLY
 *   after an explicit user confirmation dialog in the UI.
 * ====================================================================================================
 */
import { initializeApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  signOut,
  Auth,
} from 'firebase/auth';
import { PlayniteGemiZiteBackupBundle, SyncRevisionManifest } from '../types/playnite';

export const GOOGLE_DRIVE_SCOPES = ['https://www.googleapis.com/auth/drive.file'] as const;
const BACKUP_FOLDER_NAME = 'PlayniteGemiZite Backups';
const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';
const STORAGE_KEY_GOOGLE_CLIENT_ID = 'playnite_gemizite_google_oauth_client_id_v1';

export interface GoogleDriveUserProfile {
  email: string;
  displayName: string;
}

export interface GoogleDriveBackupFile {
  id: string;
  name: string;
  modifiedTime: string;
  sizeBytes: number;
  revisionId?: string;
  sourceDevice?: string;
  deviceLabel?: string;
  gameCount?: number;
}

// Strictly in-memory OAuth session state (NEVER persisted to localStorage/sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let cachedUserProfile: GoogleDriveUserProfile | null = null;
let firebaseAuthInstance: Auth | null = null;

const authSubscribers = new Set<(user: GoogleDriveUserProfile | null, token: string | null) => void>();

function notifyAuthSubscribers() {
  authSubscribers.forEach((cb) => cb(cachedUserProfile, cachedAccessToken));
}

function getBuildTimeFirebaseConfig() {
  const apiKey = import.meta.env.VITE_FIREBASE_API_KEY?.trim();
  const authDomain = import.meta.env.VITE_FIREBASE_AUTH_DOMAIN?.trim();
  const projectId = import.meta.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const appId = import.meta.env.VITE_FIREBASE_APP_ID?.trim();
  if (apiKey && authDomain && projectId) {
    return { apiKey, authDomain, projectId, ...(appId ? { appId } : {}) };
  }
  return null;
}

function getOrInitFirebaseAuth(): Auth | null {
  if (firebaseAuthInstance) return firebaseAuthInstance;
  const cfg = getBuildTimeFirebaseConfig();
  if (!cfg) return null;
  const app: FirebaseApp = getApps().length > 0 ? getApps()[0] : initializeApp(cfg);
  firebaseAuthInstance = getAuth(app);
  return firebaseAuthInstance;
}

export function getSavedGoogleOAuthClientId(): string {
  const envClientId = import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID?.trim();
  if (envClientId) return envClientId;
  try {
    return localStorage.getItem(STORAGE_KEY_GOOGLE_CLIENT_ID)?.trim() || '';
  } catch {
    return '';
  }
}

export function setSavedGoogleOAuthClientId(clientId: string): void {
  try {
    const clean = clientId.trim();
    if (clean) {
      localStorage.setItem(STORAGE_KEY_GOOGLE_CLIENT_ID, clean);
    } else {
      localStorage.removeItem(STORAGE_KEY_GOOGLE_CLIENT_ID);
    }
  } catch {
    // ignore storage errors
  }
}

export function hasGoogleDriveAuthConfig(): boolean {
  return Boolean(getBuildTimeFirebaseConfig() || getSavedGoogleOAuthClientId());
}

/** Dynamically loads Google Identity Services (`gsi/client`) for zero-API-key client-side OAuth */
function loadGoogleIdentityScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    const w = window as unknown as { google?: { accounts?: { oauth2?: unknown } } };
    if (w.google?.accounts?.oauth2) {
      resolve();
      return;
    }
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In script.')), {
        once: true,
      });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script. Check internet connection.'));
    document.head.appendChild(script);
  });
}

async function fetchGoogleUserEmail(accessToken: string): Promise<GoogleDriveUserProfile> {
  try {
    const res = await fetch(`${DRIVE_API_BASE}/about?fields=user(displayName,emailAddress)`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.user) {
        return {
          email: String(data.user.emailAddress || 'Google Drive Connected'),
          displayName: String(data.user.displayName || data.user.emailAddress || 'Google User'),
        };
      }
    }
  } catch {
    // fall back to generic connected label
  }
  return { email: 'Google Drive Connected', displayName: 'Google Drive User' };
}

export function initGoogleDriveAuth(
  onAuthenticated: (user: GoogleDriveUserProfile, token: string) => void,
  onNeedsAuth: () => void
): () => void {
  const listener = (user: GoogleDriveUserProfile | null, token: string | null) => {
    if (user && token) {
      onAuthenticated(user, token);
    } else if (!isSigningIn) {
      onNeedsAuth();
    }
  };
  authSubscribers.add(listener);

  // Immediately sync current in-memory state
  listener(cachedUserProfile, cachedAccessToken);

  let unsubFirebase: (() => void) | null = null;
  const fbAuth = getOrInitFirebaseAuth();
  if (fbAuth) {
    unsubFirebase = onAuthStateChanged(fbAuth, (fbUser) => {
      if (fbUser && cachedAccessToken) {
        cachedUserProfile = {
          email: fbUser.email || 'Google Drive Connected',
          displayName: fbUser.displayName || fbUser.email || 'Google User',
        };
        onAuthenticated(cachedUserProfile, cachedAccessToken);
      } else if (!isSigningIn && !cachedAccessToken) {
        cachedUserProfile = null;
        onNeedsAuth();
      }
    });
  }

  return () => {
    authSubscribers.delete(listener);
    unsubFirebase?.();
  };
}

export async function signInWithGoogleDrive(): Promise<{
  user: GoogleDriveUserProfile;
  accessToken: string;
}> {
  try {
    isSigningIn = true;

    // Path 1: Firebase Web Auth (when configured via build-time VITE_FIREBASE_* env vars)
    const fbAuth = getOrInitFirebaseAuth();
    if (fbAuth) {
      const provider = new GoogleAuthProvider();
      GOOGLE_DRIVE_SCOPES.forEach((scope) => provider.addScope(scope));
      const result = await signInWithPopup(fbAuth, provider);
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (!credential?.accessToken) {
        throw new Error(
          'Google Sign-In completed, but no Drive access token was returned. Ensure Google Drive API is enabled.'
        );
      }
      cachedAccessToken = credential.accessToken;
      cachedUserProfile = {
        email: result.user.email || 'Google Drive Connected',
        displayName: result.user.displayName || result.user.email || 'Google User',
      };
      notifyAuthSubscribers();
      return { user: cachedUserProfile, accessToken: cachedAccessToken };
    }

    // Path 2: Google Identity Services (GIS) OAuth2 Token Client (zero API key required!)
    const clientId = getSavedGoogleOAuthClientId();
    if (!clientId) {
      throw new Error(
        'Enter your Google OAuth Web Client ID above first (no API keys or secrets are bundled in this open-source build).'
      );
    }

    await loadGoogleIdentityScript();

    const accessToken = await new Promise<string>((resolve, reject) => {
      const g = (
        window as unknown as {
          google?: {
            accounts?: {
              oauth2?: {
                initTokenClient: (cfg: {
                  client_id: string;
                  scope: string;
                  callback: (resp: { access_token?: string; error?: string; error_description?: string }) => void;
                  error_callback?: (err: { message?: string; type?: string }) => void;
                }) => { requestAccessToken: (opts?: { prompt?: string }) => void };
              };
            };
          };
        }
      ).google;

      const oauth2 = g?.accounts?.oauth2;
      if (!oauth2) {
        reject(new Error('Google Identity Services failed to initialize in this browser.'));
        return;
      }

      const tokenClient = oauth2.initTokenClient({
        client_id: clientId,
        scope: GOOGLE_DRIVE_SCOPES.join(' '),
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            reject(new Error(resp.error_description || resp.error || 'Google Drive sign-in was cancelled.'));
            return;
          }
          resolve(resp.access_token);
        },
        error_callback: (err) => {
          reject(new Error(err.message || 'Google Sign-In popup could not be opened.'));
        },
      });

      tokenClient.requestAccessToken({ prompt: 'consent' });
    });

    cachedAccessToken = accessToken;
    cachedUserProfile = await fetchGoogleUserEmail(accessToken);
    notifyAuthSubscribers();
    return { user: cachedUserProfile, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getGoogleDriveAccessToken(): string | null {
  return cachedAccessToken;
}

export function getCurrentGoogleUser(): GoogleDriveUserProfile | null {
  return cachedUserProfile;
}

export async function signOutGoogleDrive(): Promise<void> {
  const tokenToRevoke = cachedAccessToken;
  cachedAccessToken = null;
  cachedUserProfile = null;
  notifyAuthSubscribers();

  if (tokenToRevoke) {
    try {
      const g = (
        window as unknown as {
          google?: { accounts?: { oauth2?: { revoke?: (t: string, cb?: () => void) => void } } };
        }
      ).google;
      g?.accounts?.oauth2?.revoke?.(tokenToRevoke);
    } catch {
      // ignore revoke errors
    }
  }

  const fbAuth = getOrInitFirebaseAuth();
  if (fbAuth?.currentUser) {
    await signOut(fbAuth);
  }
}

async function driveFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = getGoogleDriveAccessToken();
  if (!token) {
    throw new Error('Not signed in to Google Drive. Click "Sign in with Google" first.');
  }
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401) {
    cachedAccessToken = null;
    cachedUserProfile = null;
    notifyAuthSubscribers();
    throw new Error('Google Drive session expired. Please click "Sign in with Google" again.');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    if (res.status === 403 && text.includes('accessNotConfigured')) {
      throw new Error(
        'Google Drive API is not yet enabled on your Google Cloud project. Enable drive.googleapis.com in Google Cloud Console and retry.'
      );
    }
    throw new Error(`Google Drive API error (${res.status}): ${text.slice(0, 220) || res.statusText}`);
  }
  return res;
}

/** Finds or creates the dedicated `PlayniteGemiZite Backups` folder in the user's own Drive */
async function ensureBackupFolderId(): Promise<string> {
  const q = encodeURIComponent(
    `name='${BACKUP_FOLDER_NAME}' and mimeType='application/vnd.google-apps.folder' and trashed=false`
  );
  const searchRes = await driveFetch(`${DRIVE_API_BASE}/files?q=${q}&fields=files(id,name)&spaces=drive`);
  const searchData = await searchRes.json();
  if (Array.isArray(searchData.files) && searchData.files.length > 0) {
    return searchData.files[0].id as string;
  }

  const createRes = await driveFetch(`${DRIVE_API_BASE}/files?fields=id`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: BACKUP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = await createRes.json();
  return created.id as string;
}

/** Lists all PlayniteGemiZite backup snapshots stored in the user's Google Drive */
export async function listGoogleDriveBackups(): Promise<GoogleDriveBackupFile[]> {
  const folderId = await ensureBackupFolderId();
  const q = encodeURIComponent(`'${folderId}' in parents and trashed=false and mimeType='application/json'`);
  const fields = encodeURIComponent('files(id,name,modifiedTime,size,appProperties)');
  const res = await driveFetch(
    `${DRIVE_API_BASE}/files?q=${q}&orderBy=modifiedTime desc&fields=${fields}&pageSize=25`
  );
  const data = await res.json();
  const files = Array.isArray(data.files) ? data.files : [];

  return files.map((f: Record<string, unknown>) => {
    const props = (f.appProperties as Record<string, string> | undefined) || {};
    return {
      id: String(f.id || ''),
      name: String(f.name || 'playnite-backup.json'),
      modifiedTime: String(f.modifiedTime || ''),
      sizeBytes: Number(f.size || 0),
      revisionId: props.revisionId,
      sourceDevice: props.sourceDevice,
      deviceLabel: props.deviceLabel,
      gameCount: props.gameCount ? Number(props.gameCount) : undefined,
    };
  });
}

/**
 * Lightweight passive change check: fetches only metadata (`appProperties` + `modifiedTime`) of
 * the latest PlayniteGemiZite backup file without downloading the entire library payload.
 */
export async function checkGoogleDriveLatestManifest(): Promise<{
  file: GoogleDriveBackupFile;
  manifest: SyncRevisionManifest;
} | null> {
  const files = await listGoogleDriveBackups();
  if (files.length === 0) return null;
  const latest = files[0];
  return {
    file: latest,
    manifest: {
      schemaVersion: 2,
      revisionId: latest.revisionId || latest.modifiedTime,
      contentHash: latest.revisionId || latest.modifiedTime,
      updatedAt: latest.modifiedTime,
      sourceDevice: (latest.sourceDevice as 'android' | 'linux' | 'web') || 'linux',
      deviceLabel: latest.deviceLabel || 'Google Drive Snapshot',
      gameCount: latest.gameCount ?? 0,
      platformsSummary: [],
    },
  };
}

/**
 * Uploads or updates a PlayniteGemiZite backup bundle in the user's Google Drive.
 * IMPORTANT: Always obtain explicit user confirmation in the UI before calling this function!
 */
export async function uploadGoogleDriveBackup(
  bundle: PlayniteGemiZiteBackupBundle,
  existingFileId?: string,
  customFileName?: string
): Promise<GoogleDriveBackupFile> {
  const folderId = await ensureBackupFolderId();
  const fileName =
    customFileName ||
    `PlayniteGemiZite-Backup-${bundle.manifest.sourceDevice}-${new Date().toISOString().slice(0, 10)}.json`;

  const metadata: Record<string, unknown> = {
    name: fileName,
    mimeType: 'application/json',
    appProperties: {
      revisionId: bundle.manifest.revisionId,
      sourceDevice: bundle.manifest.sourceDevice,
      deviceLabel: bundle.manifest.deviceLabel.slice(0, 80),
      gameCount: String(bundle.games.length),
    },
  };
  if (!existingFileId) {
    metadata.parents = [folderId];
  }

  const boundary = 'playnite_gemizite_multipart_boundary_2026';
  const multipartBody =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(bundle, null, 2)}\r\n` +
    `--${boundary}--`;

  const url = existingFileId
    ? `${DRIVE_UPLOAD_BASE}/files/${existingFileId}?uploadType=multipart&fields=id,name,modifiedTime,size,appProperties`
    : `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,modifiedTime,size,appProperties`;

  const res = await driveFetch(url, {
    method: existingFileId ? 'PATCH' : 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body: multipartBody,
  });

  const saved = await res.json();
  const props = saved.appProperties || {};
  return {
    id: saved.id,
    name: saved.name,
    modifiedTime: saved.modifiedTime || new Date().toISOString(),
    sizeBytes: Number(saved.size || multipartBody.length),
    revisionId: props.revisionId || bundle.manifest.revisionId,
    sourceDevice: props.sourceDevice || bundle.manifest.sourceDevice,
    deviceLabel: props.deviceLabel || bundle.manifest.deviceLabel,
    gameCount: Number(props.gameCount || bundle.games.length),
  };
}

/** Downloads and parses a PlayniteGemiZite backup bundle from Google Drive */
export async function downloadGoogleDriveBackup(fileId: string): Promise<PlayniteGemiZiteBackupBundle> {
  const res = await driveFetch(`${DRIVE_API_BASE}/files/${fileId}?alt=media`);
  const parsed = await res.json();
  if (!parsed || !Array.isArray(parsed.games)) {
    throw new Error('Selected Google Drive file is not a valid PlayniteGemiZite backup bundle.');
  }
  return parsed as PlayniteGemiZiteBackupBundle;
}

/**
 * Deletes a PlayniteGemiZite backup file from Google Drive.
 * IMPORTANT: Always obtain explicit user confirmation in the UI before calling this function!
 */
export async function deleteGoogleDriveBackup(fileId: string): Promise<void> {
  await driveFetch(`${DRIVE_API_BASE}/files/${fileId}`, {
    method: 'DELETE',
  });
}
