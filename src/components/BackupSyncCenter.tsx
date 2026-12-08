/**
 * ====================================================================================================
 * PlayniteGemiZite — Symmetrical Backup, Restore & Opportunistic Sync Center (Desktop + Android)
 * File: src/components/BackupSyncCenter.tsx
 * ====================================================================================================
 *
 * [For Novice & Experienced Coders — Design & Safety Highlights]:
 * - Used identically inside BOTH the Linux Desktop modal AND Android's `More -> Backup & Sync` view.
 * - Supports 3 user-owned backends + offline `.json` bundles:
 *     1. Google Drive (client-side Google Sign-In via official button; every user signs into their own
 *        account; least-privilege `drive.file` scope; strictly in-memory token cache).
 *     2. Nextcloud WebDAV (standard WebDAV + App Password; routed via Kotlin OkHttp on Android APK).
 *     3. Linux Desktop Peer (`playnite-host-server.py` `/api/backup-sync`) + local file export/import.
 * - Mandatory Confirmation Gate: Every mutating or destructive operation (overwriting a backup,
 *   deleting a Google Drive snapshot, pushing changes, or restoring over local state) requires
 *   explicit confirmation via an inline custom dialog showing exact counts and direction.
 * - Policy-Driven Opportunistic Sync: Configures `triggerMode` (`prompt` | `always` | `interval` |
 *   `never`), `defaultDirection` (`bidirectional` | `push` | `pull`), `scopeMode` (`all` | `filtered`),
 *   selected platforms, pinned games, tracked-feature filters, and independent settings sync toggles.
 * ====================================================================================================
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Cloud,
  Server,
  Monitor,
  SlidersHorizontal,
  RefreshCw,
  Upload,
  Download,
  Trash2,
  Check,
  AlertTriangle,
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownLeft,
  X,
  FolderOpen,
  ShieldCheck,
  LogOut,
  FileJson,
  KeyRound,
} from 'lucide-react';
import {
  AddonItem,
  CompletionStatus,
  EmulatorConfig,
  Game,
  NextcloudConnectionConfig,
  PlayniteGemiZiteBackupBundle,
  SyncBackendType,
  SyncDiffSummary,
  SyncDirection,
  SyncPolicyConfig,
  SyncSettingsPayload,
  SyncTriggerMode,
} from '../types/playnite';
import {
  checkNextcloudManifest,
  computeSyncDiff,
  createBackupBundle,
  downloadNextcloudBackup,
  evaluateContactSyncTrigger,
  executePolicySyncMerge,
  filterGamesBySyncPolicy,
  pingLinuxDesktopPeer,
  pullBackupFromLinuxDesktop,
  pushBackupToLinuxDesktop,
  testNextcloudWebDav,
  uploadNextcloudBackup,
} from '../utils/backupSyncEngine';
import {
  checkGoogleDriveLatestManifest,
  deleteGoogleDriveBackup,
  downloadGoogleDriveBackup,
  getSavedGoogleOAuthClientId,
  GoogleDriveBackupFile,
  GoogleDriveUserProfile,
  hasGoogleDriveAuthConfig,
  initGoogleDriveAuth,
  listGoogleDriveBackups,
  setSavedGoogleOAuthClientId,
  signInWithGoogleDrive,
  signOutGoogleDrive,
  uploadGoogleDriveBackup,
} from '../utils/googleDriveSync';
import { triggerBrowserDownload } from '../utils/libraryExporter';

const ALL_COMPLETION_STATUSES: CompletionStatus[] = [
  'Playing',
  'Beaten',
  'Completed',
  'Played',
  'Plan to Play',
  'On Hold',
  'Not Played',
  'Abandoned',
];

const INTERVAL_OPTIONS: Array<{ value: SyncPolicyConfig['intervalMinutes']; label: string }> = [
  { value: 15, label: 'Every 15 min' },
  { value: 60, label: 'Every 1 hour' },
  { value: 360, label: 'Every 6 hours' },
  { value: 1440, label: 'Daily (24h)' },
  { value: 10080, label: 'Weekly (7d)' },
];

interface ConfirmationRequest {
  title: string;
  description: string;
  confirmLabel: string;
  isDestructive?: boolean;
  onConfirm: () => Promise<void>;
}

export interface BackupSyncCenterProps {
  embedded?: boolean;
  sourceDevice: 'android' | 'linux' | 'web';
  games: Game[];
  addons: AddonItem[];
  emulators: EmulatorConfig[];
  settingsPayload: SyncSettingsPayload;
  syncPolicy: SyncPolicyConfig;
  onUpdateSyncPolicy: (next: SyncPolicyConfig) => void;
  onApplySyncedState: (result: {
    games: Game[];
    addons: AddonItem[];
    emulators: EmulatorConfig[];
    settings: SyncSettingsPayload;
    summaryText: string;
    syncedBackendKey?: string;
    syncedRevisionId?: string;
  }) => void;
  onNotify: (msg: string, type?: 'Info' | 'Error' | 'Update') => void;
  onClose?: () => void;
  nextcloudConfig: NextcloudConnectionConfig;
  onUpdateNextcloudConfig: (cfg: NextcloudConnectionConfig) => void;
  linuxPeerUrl: string;
  onUpdateLinuxPeerUrl: (url: string) => void;
}

export function BackupSyncCenter({
  embedded = false,
  sourceDevice,
  games,
  addons,
  emulators,
  settingsPayload,
  syncPolicy,
  onUpdateSyncPolicy,
  onApplySyncedState,
  onNotify,
  onClose,
  nextcloudConfig,
  onUpdateNextcloudConfig,
  linuxPeerUrl,
  onUpdateLinuxPeerUrl,
}: BackupSyncCenterProps) {
  const [activeTab, setActiveTab] = useState<'drive' | 'nextcloud' | 'linux' | 'policy'>('drive');
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; kind: 'ok' | 'err' | 'info' } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<ConfirmationRequest | null>(null);

  // Google Drive state (token kept strictly in memory via googleDriveSync.ts)
  const [googleUser, setGoogleUser] = useState<GoogleDriveUserProfile | null>(null);
  const [needsGoogleAuth, setNeedsGoogleAuth] = useState<boolean>(true);
  const [driveFiles, setDriveFiles] = useState<GoogleDriveBackupFile[]>([]);
  const [googleClientIdInput, setGoogleClientIdInput] = useState<string>(() => getSavedGoogleOAuthClientId());
  const [showGoogleClientIdConfig, setShowGoogleClientIdConfig] = useState<boolean>(() => !hasGoogleDriveAuthConfig());

  // Passive change detection prompt inside Backup Center
  const [detectedContactDiff, setDetectedContactDiff] = useState<{
    backend: SyncBackendType;
    diff: SyncDiffSummary;
    remoteBundle: PlayniteGemiZiteBackupBundle;
    driveFileId?: string;
  } | null>(null);

  const [gameSearchQuery, setGameSearchQuery] = useState('');
  const localFileInputRef = useRef<HTMLInputElement | null>(null);

  const localBundle = useMemo(
    () =>
      createBackupBundle({
        games,
        addons,
        emulators,
        settings: settingsPayload,
        sourceDevice,
        deviceLabel: syncPolicy.deviceLabel,
      }),
    [games, addons, emulators, settingsPayload, sourceDevice, syncPolicy.deviceLabel]
  );

  const eligibleGames = useMemo(() => filterGamesBySyncPolicy(games, syncPolicy), [games, syncPolicy]);

  const availablePlatforms = useMemo(() => {
    const set = new Set<string>();
    games.forEach((g) => g.platforms.forEach((p) => set.add(p)));
    [
      'Android',
      'Nintendo Switch 2',
      'Nintendo Switch',
      'Wii U',
      'New Nintendo 3DS / N2DS',
      'Nintendo 3DS / 2DS',
      'Nintendo Wii',
      'Nintendo DSi',
      'Linux (Native)',
      'Windows (Proton-GE)',
    ].forEach((p) => set.add(p));
    return Array.from(set).sort();
  }, [games]);

  useEffect(() => {
    const unsub = initGoogleDriveAuth(
      (user) => {
        setGoogleUser(user);
        setNeedsGoogleAuth(false);
      },
      () => {
        setGoogleUser(null);
        setNeedsGoogleAuth(true);
      }
    );
    return () => unsub();
  }, []);

  const showStatus = (text: string, kind: 'ok' | 'err' | 'info' = 'info') => {
    setStatusMessage({ text, kind });
  };

  /* -------------------- GOOGLE DRIVE HANDLERS -------------------- */

  const handleGoogleSignIn = async () => {
    setBusyMessage('Signing in to Google Drive...');
    try {
      const res = await signInWithGoogleDrive();
      setGoogleUser(res.user);
      setNeedsGoogleAuth(false);
      showStatus(`Signed in as ${res.user.email || res.user.displayName}. Checking Drive backups...`, 'ok');
      const files = await listGoogleDriveBackups();
      setDriveFiles(files);

      // Opportunistic contact check right after connecting!
      const latest = await checkGoogleDriveLatestManifest();
      if (latest) {
        const trigger = evaluateContactSyncTrigger(
          syncPolicy,
          'google-drive',
          latest.manifest,
          localBundle.manifest.contentHash
        );
        if (trigger === 'prompt' || trigger === 'auto-sync') {
          const remoteBundle = await downloadGoogleDriveBackup(latest.file.id);
          const diff = computeSyncDiff('google-drive', games, remoteBundle, syncPolicy);
          if (diff.status !== 'in-sync') {
            setDetectedContactDiff({
              backend: 'google-drive',
              diff,
              remoteBundle,
              driveFileId: latest.file.id,
            });
          }
        }
      }
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Google Drive sign-in failed.', 'err');
    } finally {
      setBusyMessage(null);
    }
  };

  const handleRefreshDrive = async () => {
    setBusyMessage('Checking Google Drive backup snapshots...');
    try {
      const files = await listGoogleDriveBackups();
      setDriveFiles(files);
      showStatus(`Found ${files.length} PlayniteGemiZite backup snapshot(s) in your Google Drive.`, 'ok');
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Could not list Google Drive backups.', 'err');
    } finally {
      setBusyMessage(null);
    }
  };

  const requestDriveBackupUpload = (existingFile?: GoogleDriveBackupFile) => {
    setPendingConfirm({
      title: existingFile ? `Overwrite "${existingFile.name}" on Google Drive?` : 'Create new backup in Google Drive?',
      description: `This will upload ${games.length} games, ${addons.length} add-ons, ${emulators.length} emulators, and your appearance/theme settings to your "PlayniteGemiZite Backups" folder in Google Drive.`,
      confirmLabel: existingFile ? 'Overwrite Snapshot' : 'Upload Backup',
      onConfirm: async () => {
        setBusyMessage('Uploading backup to Google Drive...');
        try {
          const saved = await uploadGoogleDriveBackup(localBundle, existingFile?.id, existingFile?.name);
          const files = await listGoogleDriveBackups();
          setDriveFiles(files);
          onUpdateSyncPolicy({
            ...syncPolicy,
            lastSyncAt: new Date().toISOString(),
            lastKnownRevisions: {
              ...syncPolicy.lastKnownRevisions,
              'google-drive': localBundle.manifest.revisionId,
            },
          });
          showStatus(`Saved "${saved.name}" to your Google Drive.`, 'ok');
          onNotify(`Backed up ${games.length} games & settings to Google Drive.`, 'Update');
        } finally {
          setBusyMessage(null);
        }
      },
    });
  };

  const requestDriveSyncOrRestore = (file: GoogleDriveBackupFile, direction: SyncDirection) => {
    const actionLabel =
      direction === 'bidirectional'
        ? 'Bidirectional Merge with Google Drive'
        : direction === 'pull'
        ? 'Restore / Pull from Google Drive'
        : 'Push Filtered Local Changes to Google Drive';

    setPendingConfirm({
      title: `${actionLabel}?`,
      description: `Target file: "${file.name}". Active sync scope: ${
        syncPolicy.scopeMode === 'all' ? 'Entire Library' : `${eligibleGames.length} filtered games`
      }. Settings sync: ${
        [
          syncPolicy.includeSettings.addons && 'Add-ons',
          syncPolicy.includeSettings.emulators && 'Emulators',
          syncPolicy.includeSettings.themesAndAppearance && 'Themes & Dark Mode',
        ]
          .filter(Boolean)
          .join(', ') || 'Library only'
      }.`,
      confirmLabel: 'Confirm Sync',
      onConfirm: async () => {
        setBusyMessage(`Executing ${actionLabel}...`);
        try {
          const remoteBundle = await downloadGoogleDriveBackup(file.id);
          const merged = executePolicySyncMerge({
            direction,
            policy: syncPolicy,
            localBundle,
            remoteBundle,
          });
          if (direction === 'push' || direction === 'bidirectional') {
            await uploadGoogleDriveBackup(merged.outgoingRemoteBundle, file.id, file.name);
          }
          onApplySyncedState({
            games: merged.nextLocalGames,
            addons: merged.nextLocalAddons,
            emulators: merged.nextLocalEmulators,
            settings: merged.nextLocalSettings,
            summaryText: merged.summaryText,
            syncedBackendKey: 'google-drive',
            syncedRevisionId: merged.outgoingRemoteBundle.manifest.revisionId,
          });
          setDetectedContactDiff(null);
          const files = await listGoogleDriveBackups();
          setDriveFiles(files);
          showStatus(merged.summaryText, 'ok');
        } finally {
          setBusyMessage(null);
        }
      },
    });
  };

  const requestDriveDelete = (file: GoogleDriveBackupFile) => {
    setPendingConfirm({
      title: `Delete "${file.name}" from Google Drive?`,
      description: 'This permanently removes this backup snapshot from your Google Drive. Your local library will not be deleted.',
      confirmLabel: 'Delete Snapshot',
      isDestructive: true,
      onConfirm: async () => {
        setBusyMessage('Deleting snapshot from Google Drive...');
        try {
          await deleteGoogleDriveBackup(file.id);
          setDriveFiles((prev) => prev.filter((f) => f.id !== file.id));
          showStatus(`Deleted "${file.name}" from Google Drive.`, 'ok');
        } finally {
          setBusyMessage(null);
        }
      },
    });
  };

  /* -------------------- NEXTCLOUD WEBDAV HANDLERS -------------------- */

  const handleTestNextcloud = async () => {
    if (!nextcloudConfig.serverUrl || !nextcloudConfig.username || !nextcloudConfig.appPassword) {
      showStatus('Enter your Nextcloud Server URL, Username, and App Password first.', 'err');
      return;
    }
    setBusyMessage('Contacting Nextcloud WebDAV server...');
    try {
      const test = await testNextcloudWebDav(nextcloudConfig);
      if (!test.ok) {
        showStatus(test.message, 'err');
        return;
      }
      showStatus(test.message, 'ok');
      const remoteManifest = await checkNextcloudManifest(nextcloudConfig);
      if (remoteManifest) {
        const trigger = evaluateContactSyncTrigger(
          syncPolicy,
          'nextcloud',
          remoteManifest,
          localBundle.manifest.contentHash
        );
        if (trigger !== 'skip') {
          const remoteBundle = await downloadNextcloudBackup(nextcloudConfig);
          const diff = computeSyncDiff('nextcloud', games, remoteBundle, syncPolicy);
          if (diff.status !== 'in-sync') {
            setDetectedContactDiff({ backend: 'nextcloud', diff, remoteBundle });
          }
        }
      }
    } catch (err) {
      showStatus(
        err instanceof Error
          ? `${err.message} (Tip: On desktop browsers, ensure Nextcloud CORS allows this origin—Android APK uses native OkHttp to bypass CORS automatically.)`
          : 'Nextcloud connection failed.',
        'err'
      );
    } finally {
      setBusyMessage(null);
    }
  };

  const requestNextcloudSync = (direction: SyncDirection) => {
    if (!nextcloudConfig.serverUrl || !nextcloudConfig.username || !nextcloudConfig.appPassword) {
      showStatus('Fill in your Nextcloud Server URL, Username, and App Password first.', 'err');
      return;
    }
    setPendingConfirm({
      title: `Confirm Nextcloud WebDAV ${direction.toUpperCase()} Sync?`,
      description: `Target: ${nextcloudConfig.serverUrl} / ${nextcloudConfig.remoteFolder || 'PlayniteGemiZite'}. Scope: ${
        syncPolicy.scopeMode === 'all' ? 'All games & configured settings' : `${eligibleGames.length} filtered games`
      }.`,
      confirmLabel: `Run ${direction} Sync`,
      onConfirm: async () => {
        setBusyMessage(`Running Nextcloud ${direction} sync...`);
        try {
          if (direction === 'push') {
            let remoteBase: PlayniteGemiZiteBackupBundle | null = null;
            try {
              remoteBase = await downloadNextcloudBackup(nextcloudConfig);
            } catch {
              remoteBase = null;
            }
            const merged = remoteBase
              ? executePolicySyncMerge({ direction: 'push', policy: syncPolicy, localBundle, remoteBundle: remoteBase })
              : {
                  nextLocalGames: games,
                  nextLocalAddons: addons,
                  nextLocalEmulators: emulators,
                  nextLocalSettings: settingsPayload,
                  outgoingRemoteBundle: localBundle,
                  summaryText: `Uploaded full backup (${games.length} games) to Nextcloud WebDAV.`,
                };
            await uploadNextcloudBackup(nextcloudConfig, merged.outgoingRemoteBundle);
            onUpdateSyncPolicy({
              ...syncPolicy,
              lastSyncAt: new Date().toISOString(),
              lastKnownRevisions: {
                ...syncPolicy.lastKnownRevisions,
                nextcloud: merged.outgoingRemoteBundle.manifest.revisionId,
              },
            });
            showStatus(merged.summaryText, 'ok');
            onNotify(merged.summaryText, 'Update');
          } else {
            const remoteBundle = await downloadNextcloudBackup(nextcloudConfig);
            const merged = executePolicySyncMerge({
              direction,
              policy: syncPolicy,
              localBundle,
              remoteBundle,
            });
            if (direction === 'bidirectional') {
              await uploadNextcloudBackup(nextcloudConfig, merged.outgoingRemoteBundle);
            }
            onApplySyncedState({
              games: merged.nextLocalGames,
              addons: merged.nextLocalAddons,
              emulators: merged.nextLocalEmulators,
              settings: merged.nextLocalSettings,
              summaryText: merged.summaryText,
              syncedBackendKey: 'nextcloud',
              syncedRevisionId: merged.outgoingRemoteBundle.manifest.revisionId,
            });
            setDetectedContactDiff(null);
            showStatus(merged.summaryText, 'ok');
          }
        } finally {
          setBusyMessage(null);
        }
      },
    });
  };

  /* -------------------- LINUX DESKTOP PEER & LOCAL FILE HANDLERS -------------------- */

  const handlePingLinuxPeer = async () => {
    setBusyMessage('Pinging Linux Desktop PlayniteGemiZite host...');
    try {
      const res = await pingLinuxDesktopPeer(linuxPeerUrl);
      if (!res.ok) {
        showStatus(res.message, 'err');
        return;
      }
      showStatus(
        res.manifest
          ? `${res.message} · Remote backup has ${res.manifest.gameCount} games (updated ${new Date(
              res.manifest.updatedAt
            ).toLocaleString()}).`
          : `${res.message} · Ready for first backup push.`,
        'ok'
      );

      if (res.manifest) {
        const trigger = evaluateContactSyncTrigger(
          syncPolicy,
          'linux-desktop',
          res.manifest,
          localBundle.manifest.contentHash
        );
        if (trigger !== 'skip') {
          const remoteBundle = await pullBackupFromLinuxDesktop(linuxPeerUrl);
          const diff = computeSyncDiff('linux-desktop', games, remoteBundle, syncPolicy);
          if (diff.status !== 'in-sync') {
            if (trigger === 'auto-sync') {
              const merged = executePolicySyncMerge({
                direction: syncPolicy.defaultDirection,
                policy: syncPolicy,
                localBundle,
                remoteBundle,
              });
              if (syncPolicy.defaultDirection === 'push' || syncPolicy.defaultDirection === 'bidirectional') {
                await pushBackupToLinuxDesktop(linuxPeerUrl, merged.outgoingRemoteBundle);
              }
              onApplySyncedState({
                games: merged.nextLocalGames,
                addons: merged.nextLocalAddons,
                emulators: merged.nextLocalEmulators,
                settings: merged.nextLocalSettings,
                summaryText: `Auto-synced with Linux Desktop: ${merged.summaryText}`,
                syncedBackendKey: 'linux-desktop',
                syncedRevisionId: merged.outgoingRemoteBundle.manifest.revisionId,
              });
              showStatus(`Auto-synced with Linux Desktop: ${merged.summaryText}`, 'ok');
            } else {
              setDetectedContactDiff({ backend: 'linux-desktop', diff, remoteBundle });
            }
          }
        }
      }
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Could not reach Linux Desktop host.', 'err');
    } finally {
      setBusyMessage(null);
    }
  };

  const requestLinuxPeerSync = (direction: SyncDirection) => {
    setPendingConfirm({
      title: `Sync with Linux Desktop (${direction.toUpperCase()})?`,
      description: `Peer: ${linuxPeerUrl}. Scope: ${
        syncPolicy.scopeMode === 'all' ? 'Entire Library & Settings' : `${eligibleGames.length} filtered games`
      }.`,
      confirmLabel: 'Confirm LAN Sync',
      onConfirm: async () => {
        setBusyMessage(`Syncing with Linux Desktop (${direction})...`);
        try {
          if (direction === 'push') {
            let remoteBase: PlayniteGemiZiteBackupBundle | null = null;
            try {
              remoteBase = await pullBackupFromLinuxDesktop(linuxPeerUrl);
            } catch {
              remoteBase = null;
            }
            const merged = remoteBase
              ? executePolicySyncMerge({ direction: 'push', policy: syncPolicy, localBundle, remoteBundle: remoteBase })
              : {
                  nextLocalGames: games,
                  nextLocalAddons: addons,
                  nextLocalEmulators: emulators,
                  nextLocalSettings: settingsPayload,
                  outgoingRemoteBundle: localBundle,
                  summaryText: `Pushed ${games.length} games & settings to Linux Desktop.`,
                };
            await pushBackupToLinuxDesktop(linuxPeerUrl, merged.outgoingRemoteBundle);
            onUpdateSyncPolicy({
              ...syncPolicy,
              lastSyncAt: new Date().toISOString(),
              lastKnownRevisions: {
                ...syncPolicy.lastKnownRevisions,
                'linux-desktop': merged.outgoingRemoteBundle.manifest.revisionId,
              },
            });
            showStatus(merged.summaryText, 'ok');
            onNotify(merged.summaryText, 'Update');
          } else {
            const remoteBundle = await pullBackupFromLinuxDesktop(linuxPeerUrl);
            const merged = executePolicySyncMerge({
              direction,
              policy: syncPolicy,
              localBundle,
              remoteBundle,
            });
            if (direction === 'bidirectional') {
              await pushBackupToLinuxDesktop(linuxPeerUrl, merged.outgoingRemoteBundle);
            }
            onApplySyncedState({
              games: merged.nextLocalGames,
              addons: merged.nextLocalAddons,
              emulators: merged.nextLocalEmulators,
              settings: merged.nextLocalSettings,
              summaryText: merged.summaryText,
              syncedBackendKey: 'linux-desktop',
              syncedRevisionId: merged.outgoingRemoteBundle.manifest.revisionId,
            });
            setDetectedContactDiff(null);
            showStatus(merged.summaryText, 'ok');
          }
        } finally {
          setBusyMessage(null);
        }
      },
    });
  };

  const handleExportLocalFile = () => {
    const stamp = new Date().toISOString().slice(0, 10);
    triggerBrowserDownload(
      `PlayniteGemiZite-Backup-${sourceDevice}-${stamp}.json`,
      JSON.stringify(localBundle, null, 2),
      'application/json'
    );
    showStatus(`Exported ${games.length} games, add-ons, and theme settings to local JSON backup.`, 'ok');
  };

  const handleImportLocalFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}')) as PlayniteGemiZiteBackupBundle;
        if (!parsed || !Array.isArray(parsed.games)) {
          showStatus('Selected file is not a valid PlayniteGemiZite Backup Bundle.', 'err');
          return;
        }
        setPendingConfirm({
          title: `Import "${file.name}" (${parsed.games.length} games)?`,
          description: `Applies your current sync policy (${syncPolicy.defaultDirection}, ${
            syncPolicy.scopeMode === 'all' ? 'All Games' : 'Filtered Scope'
          }) to merge or restore games, add-ons, and settings from this file.`,
          confirmLabel: 'Restore & Merge File',
          onConfirm: async () => {
            const merged = executePolicySyncMerge({
              direction: syncPolicy.defaultDirection === 'push' ? 'pull' : syncPolicy.defaultDirection,
              policy: syncPolicy,
              localBundle,
              remoteBundle: parsed,
            });
            onApplySyncedState({
              games: merged.nextLocalGames,
              addons: merged.nextLocalAddons,
              emulators: merged.nextLocalEmulators,
              settings: merged.nextLocalSettings,
              summaryText: `Restored from ${file.name}: ${merged.summaryText}`,
            });
            showStatus(`Restored from ${file.name}: ${merged.summaryText}`, 'ok');
          },
        });
      } catch {
        showStatus('Failed to parse JSON backup file.', 'err');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  /* -------------------- POLICY FILTER HELPERS -------------------- */

  const togglePlatformFilter = (plat: string) => {
    const exists = syncPolicy.allowedPlatforms.includes(plat);
    onUpdateSyncPolicy({
      ...syncPolicy,
      scopeMode: 'filtered',
      allowedPlatforms: exists
        ? syncPolicy.allowedPlatforms.filter((p) => p !== plat)
        : [...syncPolicy.allowedPlatforms, plat],
    });
  };

  const togglePinnedGame = (gameId: string) => {
    const exists = syncPolicy.pinnedGameIds.includes(gameId);
    onUpdateSyncPolicy({
      ...syncPolicy,
      scopeMode: 'filtered',
      pinnedGameIds: exists
        ? syncPolicy.pinnedGameIds.filter((id) => id !== gameId)
        : [...syncPolicy.pinnedGameIds, gameId],
    });
  };

  const toggleCompletionStatusFilter = (status: CompletionStatus) => {
    const current = syncPolicy.featureFilters.completionStatuses;
    const exists = current.includes(status);
    onUpdateSyncPolicy({
      ...syncPolicy,
      scopeMode: 'filtered',
      featureFilters: {
        ...syncPolicy.featureFilters,
        completionStatuses: exists ? current.filter((s) => s !== status) : [...current, status],
      },
    });
  };

  const filteredGamesForPinPicker = useMemo(() => {
    const q = gameSearchQuery.trim().toLowerCase();
    return games
      .filter((g) => !q || g.name.toLowerCase().includes(q) || g.platforms.join(' ').toLowerCase().includes(q))
      .slice(0, 18);
  }, [games, gameSearchQuery]);

  /* -------------------- RENDER BODY -------------------- */

  const content = (
    <div
      className="flex flex-col h-full min-h-0"
      style={{
        backgroundColor: embedded ? 'var(--android-bg)' : '#0f162b',
        color: embedded ? 'var(--android-text)' : '#f1f5f9',
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-3 px-4 py-3 border-b shrink-0"
        style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.1)' }}
      >
        <div className="min-w-0">
          <h2 className="font-display text-base sm:text-lg font-bold truncate">
            Backup, Restore &amp; Cross-Device Sync
          </h2>
          <p
            className="text-xs truncate"
            style={{ color: embedded ? 'var(--android-text-muted)' : '#94a3b8' }}
          >
            Google Drive · Nextcloud WebDAV · Linux Desktop LAN · Policy-Driven Sync
          </p>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10 transition-colors"
            aria-label="Close Backup & Sync"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Opportunistic Sync Contact Prompt Banner */}
      {detectedContactDiff && (
        <div
          className="mx-4 mt-3 p-3.5 rounded-2xl border"
          style={{
            backgroundColor: embedded ? 'var(--android-accent-soft)' : 'rgba(56,189,248,0.12)',
            borderColor: embedded ? 'var(--android-accent)' : '#38bdf8',
          }}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">
                Backup Changes Detected ({detectedContactDiff.backend})
              </div>
              <div className="text-xs opacity-85 mt-0.5 font-mono-tabular">
                +{detectedContactDiff.diff.remoteOnlyCount} new remote · +{detectedContactDiff.diff.localOnlyCount} new local ·{' '}
                {detectedContactDiff.diff.updatedOnRemoteCount + detectedContactDiff.diff.updatedOnLocalCount} updated
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => {
                  if (detectedContactDiff.backend === 'google-drive' && detectedContactDiff.driveFileId) {
                    requestDriveSyncOrRestore(
                      {
                        id: detectedContactDiff.driveFileId,
                        name: 'Latest Drive Snapshot',
                        modifiedTime: detectedContactDiff.remoteBundle.manifest.updatedAt,
                        sizeBytes: 0,
                      },
                      'bidirectional'
                    );
                  } else if (detectedContactDiff.backend === 'nextcloud') {
                    requestNextcloudSync('bidirectional');
                  } else {
                    requestLinuxPeerSync('bidirectional');
                  }
                }}
                className="px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold flex items-center gap-1.5"
                style={{
                  backgroundColor: embedded ? 'var(--android-accent)' : '#38bdf8',
                  color: embedded ? 'var(--android-accent-fg)' : '#082f49',
                }}
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                Sync Both Ways
              </button>
              <button
                onClick={() => {
                  if (detectedContactDiff.backend === 'google-drive' && detectedContactDiff.driveFileId) {
                    requestDriveSyncOrRestore(
                      {
                        id: detectedContactDiff.driveFileId,
                        name: 'Latest Drive Snapshot',
                        modifiedTime: detectedContactDiff.remoteBundle.manifest.updatedAt,
                        sizeBytes: 0,
                      },
                      'pull'
                    );
                  } else if (detectedContactDiff.backend === 'nextcloud') {
                    requestNextcloudSync('pull');
                  } else {
                    requestLinuxPeerSync('pull');
                  }
                }}
                className="px-3 py-2 min-h-[40px] rounded-xl text-xs font-medium border border-current/25 hover:bg-white/10"
              >
                Pull Only
              </button>
              <button
                onClick={() => setDetectedContactDiff(null)}
                className="px-3 py-2 min-h-[40px] rounded-xl text-xs opacity-80 hover:opacity-100"
              >
                Skip
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Segmented Navigation Tabs */}
      <div className="px-4 pt-3 pb-2 shrink-0">
        <div
          className="grid grid-cols-4 gap-1 p-1 rounded-xl"
          style={{ backgroundColor: embedded ? 'var(--android-surface-2)' : '#17213a' }}
        >
          {[
            { id: 'drive' as const, label: 'Google Drive', icon: Cloud },
            { id: 'nextcloud' as const, label: 'Nextcloud', icon: Server },
            { id: 'linux' as const, label: 'Linux / File', icon: Monitor },
            { id: 'policy' as const, label: 'Sync Rules', icon: SlidersHorizontal },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className="min-h-[44px] px-2 py-2 rounded-lg text-xs font-semibold flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                style={{
                  backgroundColor: active
                    ? embedded
                      ? 'var(--android-accent)'
                      : '#38bdf8'
                    : 'transparent',
                  color: active
                    ? embedded
                      ? 'var(--android-accent-fg)'
                      : '#082f49'
                    : embedded
                    ? 'var(--android-text-muted)'
                    : '#94a3b8',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Status / Busy Feedback Bar */}
      {(busyMessage || statusMessage) && (
        <div className="px-4 pb-2 shrink-0">
          <div
            className="px-3 py-2.5 rounded-xl text-xs flex items-center gap-2 border"
            style={{
              backgroundColor:
                statusMessage?.kind === 'err'
                  ? 'rgba(244,63,94,0.12)'
                  : embedded
                  ? 'var(--android-surface-1)'
                  : '#141e36',
              borderColor:
                statusMessage?.kind === 'err'
                  ? 'rgba(244,63,94,0.4)'
                  : embedded
                  ? 'var(--android-border)'
                  : 'rgba(255,255,255,0.1)',
            }}
          >
            {busyMessage ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                <span>{busyMessage}</span>
              </>
            ) : (
              <>
                {statusMessage?.kind === 'err' ? (
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                ) : (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span className="leading-relaxed">{statusMessage?.text}</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto px-4 pb-6 space-y-4">
        {/* ======================== TAB 1: GOOGLE DRIVE ======================== */}
        {activeTab === 'drive' && (
          <div className="space-y-4 pt-1">
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{
                backgroundColor: embedded ? 'var(--android-surface-1)' : '#141d35',
                borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="font-display text-sm font-bold">User-Owned Google Drive Backup</div>
                  <p className="text-xs opacity-75 mt-1 leading-relaxed">
                    Every user signs into their own Google account. Access is restricted strictly to PlayniteGemiZite&apos;s own backup files, and tokens stay in memory only.
                  </p>
                </div>

                {needsGoogleAuth ? (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowGoogleClientIdConfig((prev) => !prev)}
                      className="min-h-[40px] px-3 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      Client ID
                    </button>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={Boolean(busyMessage)}
                      className="gsi-material-button shrink-0"
                    >
                      <div className="gsi-material-button-content-wrapper">
                        <div className="gsi-material-button-icon">
                          <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                          </svg>
                        </div>
                        <span>Sign in with Google</span>
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs opacity-80 truncate max-w-[180px]">
                      {googleUser?.email || 'Connected'}
                    </span>
                    <button
                      onClick={async () => {
                        await signOutGoogleDrive();
                        setDriveFiles([]);
                        showStatus('Signed out of Google Drive and cleared in-memory token.', 'info');
                      }}
                      className="min-h-[44px] px-3 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-1.5"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Sign out
                    </button>
                  </div>
                )}
              </div>

              {needsGoogleAuth && showGoogleClientIdConfig && (
                <div
                  className="p-3 rounded-xl border space-y-2"
                  style={{
                    backgroundColor: embedded ? 'var(--android-surface-2)' : 'rgba(15,23,42,0.55)',
                    borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.1)',
                  }}
                >
                  <div className="text-xs font-semibold flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />
                    Google OAuth Web Client ID (Zero Secrets Bundled)
                  </div>
                  <p className="text-[11px] opacity-75 leading-relaxed">
                    No API keys or secrets are embedded in this open-source build. Paste a public Google OAuth 2.0 Web Client ID (from Google Cloud Console with the Google Drive API enabled) to sign into your own Drive.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={googleClientIdInput}
                      onChange={(e) => setGoogleClientIdInput(e.target.value)}
                      placeholder="1234567890-abcdefg.apps.googleusercontent.com"
                      className="flex-1 min-h-[40px] px-3 rounded-xl border text-xs bg-transparent font-mono"
                      style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.16)' }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setSavedGoogleOAuthClientId(googleClientIdInput);
                        if (googleClientIdInput.trim()) {
                          showStatus('Saved Google OAuth Web Client ID locally. Click "Sign in with Google" to connect.', 'ok');
                          setShowGoogleClientIdConfig(false);
                        } else {
                          showStatus('Cleared saved Google OAuth Web Client ID.', 'info');
                        }
                      }}
                      className="min-h-[40px] px-3.5 rounded-xl text-xs font-semibold shrink-0"
                      style={{
                        backgroundColor: embedded ? 'var(--android-accent)' : '#38bdf8',
                        color: embedded ? 'var(--android-accent-fg)' : '#082f49',
                      }}
                    >
                      Save Client ID
                    </button>
                  </div>
                </div>
              )}

              {!needsGoogleAuth && (
                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    onClick={() => requestDriveBackupUpload()}
                    disabled={Boolean(busyMessage)}
                    className="min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2"
                    style={{
                      backgroundColor: embedded ? 'var(--android-accent)' : '#38bdf8',
                      color: embedded ? 'var(--android-accent-fg)' : '#082f49',
                    }}
                  >
                    <Upload className="w-4 h-4" />
                    Back Up Now ({games.length} Games)
                  </button>
                  <button
                    onClick={handleRefreshDrive}
                    disabled={Boolean(busyMessage)}
                    className="min-h-[44px] px-4 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Check Drive Snapshots
                  </button>
                </div>
              )}
            </div>

            {!needsGoogleAuth && (
              <div className="space-y-2">
                <div className="text-xs font-semibold opacity-75">
                  Snapshots in &ldquo;PlayniteGemiZite Backups&rdquo; ({driveFiles.length})
                </div>
                {driveFiles.length === 0 ? (
                  <div
                    className="p-5 rounded-2xl border text-center text-xs opacity-75"
                    style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)' }}
                  >
                    No Google Drive snapshots yet. Tap <strong>Back Up Now</strong> to save your first library, add-on, and theme backup.
                  </div>
                ) : (
                  driveFiles.map((file) => (
                    <div
                      key={file.id}
                      className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      style={{
                        backgroundColor: embedded ? 'var(--android-surface-1)' : '#141d35',
                        borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)',
                      }}
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{file.name}</div>
                        <div className="text-xs opacity-70 font-mono-tabular mt-0.5">
                          {file.deviceLabel || file.sourceDevice || 'Backup'} · {file.gameCount ?? '?'} games ·{' '}
                          {file.modifiedTime ? new Date(file.modifiedTime).toLocaleString() : 'Unknown time'}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        <button
                          onClick={() => requestDriveSyncOrRestore(file, 'bidirectional')}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1"
                          style={{
                            backgroundColor: embedded ? 'var(--android-accent-soft)' : 'rgba(56,189,248,0.16)',
                            color: embedded ? 'var(--android-accent)' : '#38bdf8',
                          }}
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          Sync Both
                        </button>
                        <button
                          onClick={() => requestDriveSyncOrRestore(file, 'pull')}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          Restore
                        </button>
                        <button
                          onClick={() => requestDriveBackupUpload(file)}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10"
                        >
                          Update
                        </button>
                        <button
                          onClick={() => requestDriveDelete(file)}
                          className="min-h-[40px] min-w-[40px] rounded-xl text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 flex items-center justify-center"
                          aria-label={`Delete ${file.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* ======================== TAB 2: NEXTCLOUD WEBDAV ======================== */}
        {activeTab === 'nextcloud' && (
          <div className="space-y-4 pt-1">
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{
                backgroundColor: embedded ? 'var(--android-surface-1)' : '#141d35',
                borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)',
              }}
            >
              <div>
                <div className="font-display text-sm font-bold">Nextcloud WebDAV Backup &amp; Sync</div>
                <p className="text-xs opacity-75 mt-1 leading-relaxed">
                  Connect to your self-hosted or managed Nextcloud instance via standard WebDAV. For best security, generate a dedicated App Password in Nextcloud → Settings → Security → Devices &amp; Sessions.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-medium opacity-80">Nextcloud Server URL</span>
                  <input
                    type="url"
                    value={nextcloudConfig.serverUrl}
                    onChange={(e) => onUpdateNextcloudConfig({ ...nextcloudConfig, serverUrl: e.target.value })}
                    placeholder="https://cloud.yourdomain.com"
                    className="w-full min-h-[44px] px-3 rounded-xl border text-sm bg-transparent"
                    style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.16)' }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium opacity-80">Remote Folder</span>
                  <input
                    type="text"
                    value={nextcloudConfig.remoteFolder}
                    onChange={(e) => onUpdateNextcloudConfig({ ...nextcloudConfig, remoteFolder: e.target.value })}
                    placeholder="PlayniteGemiZite"
                    className="w-full min-h-[44px] px-3 rounded-xl border text-sm bg-transparent"
                    style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.16)' }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium opacity-80">Username</span>
                  <input
                    type="text"
                    value={nextcloudConfig.username}
                    onChange={(e) => onUpdateNextcloudConfig({ ...nextcloudConfig, username: e.target.value })}
                    placeholder="your-nextcloud-user"
                    className="w-full min-h-[44px] px-3 rounded-xl border text-sm bg-transparent"
                    style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.16)' }}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-medium opacity-80">App Password (Session Memory Only)</span>
                  <input
                    type="password"
                    value={nextcloudConfig.appPassword}
                    onChange={(e) => onUpdateNextcloudConfig({ ...nextcloudConfig, appPassword: e.target.value })}
                    placeholder="xxxx-xxxx-xxxx-xxxx"
                    className="w-full min-h-[44px] px-3 rounded-xl border text-sm bg-transparent"
                    style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.16)' }}
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={handleTestNextcloud}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium border border-current/25 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" />
                  Test &amp; Check Changes
                </button>
                <button
                  onClick={() => requestNextcloudSync('bidirectional')}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  style={{
                    backgroundColor: embedded ? 'var(--android-accent)' : '#38bdf8',
                    color: embedded ? 'var(--android-accent-fg)' : '#082f49',
                  }}
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  Sync Both Ways
                </button>
                <button
                  onClick={() => requestNextcloudSync('push')}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Back Up (Push)
                </button>
                <button
                  onClick={() => requestNextcloudSync('pull')}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  Restore (Pull)
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ======================== TAB 3: LINUX DESKTOP PEER & LOCAL FILE ======================== */}
        {activeTab === 'linux' && (
          <div className="space-y-4 pt-1">
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{
                backgroundColor: embedded ? 'var(--android-surface-1)' : '#141d35',
                borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)',
              }}
            >
              <div>
                <div className="font-display text-sm font-bold">Direct Linux Desktop App Sync (Wi-Fi LAN)</div>
                <p className="text-xs opacity-75 mt-1 leading-relaxed">
                  Sync directly over home Wi-Fi with a Linux/Bazzite desktop running PlayniteGemiZite (`playnite-host-server.py`, persisted at <span className="font-mono-tabular">~/.local/share/playnite-gemizite/sync-backup.json</span>).
                </p>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium opacity-80">Linux Desktop LAN Address</span>
                <input
                  type="url"
                  value={linuxPeerUrl}
                  onChange={(e) => onUpdateLinuxPeerUrl(e.target.value)}
                  placeholder="http://192.168.1.42:31745"
                  className="w-full min-h-[44px] px-3 rounded-xl border text-sm font-mono-tabular bg-transparent"
                  style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.16)' }}
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handlePingLinuxPeer}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium border border-current/25 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <RefreshCw className="w-4 h-4" />
                  Contact &amp; Check Changes
                </button>
                <button
                  onClick={() => requestLinuxPeerSync('bidirectional')}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  style={{
                    backgroundColor: embedded ? 'var(--android-accent)' : '#38bdf8',
                    color: embedded ? 'var(--android-accent-fg)' : '#082f49',
                  }}
                >
                  <ArrowLeftRight className="w-4 h-4" />
                  Sync Both Ways
                </button>
                <button
                  onClick={() => requestLinuxPeerSync('push')}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  Push to Linux
                </button>
                <button
                  onClick={() => requestLinuxPeerSync('pull')}
                  disabled={Boolean(busyMessage)}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-medium border border-current/20 hover:bg-white/10 flex items-center gap-1.5"
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  Pull from Linux
                </button>
              </div>
            </div>

            {/* Portable Offline File Backup (Android Storage Access Framework / Desktop File Picker) */}
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{
                backgroundColor: embedded ? 'var(--android-surface-1)' : '#141d35',
                borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)',
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-display text-sm font-bold">Offline Portable Backup File (SAF / USB / Syncthing)</div>
                  <p className="text-xs opacity-75 mt-1 leading-relaxed">
                    Export a single self-contained JSON bundle with all {games.length} games, {addons.length} add-ons, {emulators.length} emulators, and theme settings—100% Scoped Storage compliant.
                  </p>
                </div>
                <FileJson className="w-5 h-5 opacity-70 shrink-0" />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={handleExportLocalFile}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 border border-current/25 hover:bg-white/10"
                >
                  <Download className="w-4 h-4" />
                  Export Backup File (.json)
                </button>
                <button
                  onClick={() => localFileInputRef.current?.click()}
                  className="min-h-[44px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2 border border-current/25 hover:bg-white/10"
                >
                  <FolderOpen className="w-4 h-4" />
                  Import / Merge Backup File
                </button>
                <input
                  ref={localFileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportLocalFile}
                  className="hidden"
                />
              </div>
            </div>
          </div>
        )}

        {/* ======================== TAB 4: SYNC RULES, CADENCE & FEATURE FILTERS ======================== */}
        {activeTab === 'policy' && (
          <div className="space-y-4 pt-1">
            {/* Device Label & Live Scope Summary */}
            <div
              className="p-4 rounded-2xl border space-y-3"
              style={{
                backgroundColor: embedded ? 'var(--android-surface-1)' : '#141d35',
                borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="font-display text-sm font-bold">When Clients Make Contact</div>
                <div className="text-xs font-mono-tabular opacity-80">
                  Matches {eligibleGames.length} of {games.length} games
                </div>
              </div>

              <label className="block space-y-1">
                <span className="text-xs opacity-75">This Device&apos;s Name in Backup Manifests</span>
                <input
                  type="text"
                  value={syncPolicy.deviceLabel}
                  onChange={(e) => onUpdateSyncPolicy({ ...syncPolicy, deviceLabel: e.target.value })}
                  className="w-full min-h-[44px] px-3 rounded-xl border text-sm bg-transparent"
                  style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.16)' }}
                />
              </label>

              {/* Trigger Cadence */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium opacity-80">Opportunistic Sync Behavior</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {(
                    [
                      { id: 'prompt', label: 'Ask Each Time' },
                      { id: 'always', label: 'Every Contact' },
                      { id: 'interval', label: 'Set Interval' },
                      { id: 'never', label: 'Never (Manual)' },
                    ] as Array<{ id: SyncTriggerMode; label: string }>
                  ).map((opt) => {
                    const active = syncPolicy.triggerMode === opt.id;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => onUpdateSyncPolicy({ ...syncPolicy, triggerMode: opt.id })}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold border transition-colors"
                        style={{
                          backgroundColor: active
                            ? embedded
                              ? 'var(--android-accent)'
                              : '#38bdf8'
                            : 'transparent',
                          color: active ? (embedded ? 'var(--android-accent-fg)' : '#082f49') : 'inherit',
                          borderColor: active
                            ? 'transparent'
                            : embedded
                            ? 'var(--android-border)'
                            : 'rgba(255,255,255,0.14)',
                        }}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {syncPolicy.triggerMode === 'interval' && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium opacity-80">Minimum Interval Between Contact Syncs</div>
                  <div className="flex flex-wrap gap-1.5">
                    {INTERVAL_OPTIONS.map((opt) => {
                      const active = syncPolicy.intervalMinutes === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => onUpdateSyncPolicy({ ...syncPolicy, intervalMinutes: opt.value })}
                          className="min-h-[40px] px-3 rounded-xl text-xs font-medium border"
                          style={{
                            backgroundColor: active
                              ? embedded
                                ? 'var(--android-accent-soft)'
                                : 'rgba(56,189,248,0.18)'
                              : 'transparent',
                            borderColor: active
                              ? embedded
                                ? 'var(--android-accent)'
                                : '#38bdf8'
                              : embedded
                              ? 'var(--android-border)'
                              : 'rgba(255,255,255,0.14)',
                          }}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Default Sync Direction */}
              <div className="space-y-1.5">
                <div className="text-xs font-medium opacity-80">Default Sync Direction</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'bidirectional', label: 'Bidirectional (Merge Both Ends)' },
                      { id: 'push', label: 'Push Only (This Device → Remote)' },
                      { id: 'pull', label: 'Pull Only (Remote → This Device)' },
                    ] as Array<{ id: SyncDirection; label: string }>
                  ).map((dir) => {
                    const active = syncPolicy.defaultDirection === dir.id;
                    return (
                      <button
                        key={dir.id}
                        onClick={() => onUpdateSyncPolicy({ ...syncPolicy, defaultDirection: dir.id })}
                        className="min-h-[44px] px-3 rounded-xl text-xs font-semibold border text-left sm:text-center"
                        style={{
                          backgroundColor: active
                            ? embedded
                              ? 'var(--android-accent)'
                              : '#38bdf8'
                            : 'transparent',
                          color: active ? (embedded ? 'var(--android-accent-fg)' : '#082f49') : 'inherit',
                          borderColor: active
                            ? 'transparent'
                            : embedded
                            ? 'var(--android-border)'
                            : 'rgba(255,255,255,0.14)',
                        }}
                      >
                        {dir.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Granular Scope: All vs Filtered by Platform, Games & Tracked Features */}
            <div
              className="p-4 rounded-2xl border space-y-4"
              style={{
                backgroundColor: embedded ? 'var(--android-surface-1)' : '#141d35',
                borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)',
              }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-display text-sm font-bold">Sync Scope &amp; Tracked-Feature Filters</div>
                  <p className="text-xs opacity-75">
                    Sync your entire library or limit this device to selected platforms, specific games, or tracked features.
                  </p>
                </div>
                <div className="flex gap-1 p-1 rounded-xl shrink-0" style={{ backgroundColor: embedded ? 'var(--android-surface-2)' : '#1a2542' }}>
                  <button
                    onClick={() => onUpdateSyncPolicy({ ...syncPolicy, scopeMode: 'all' })}
                    className="min-h-[38px] px-3 rounded-lg text-xs font-semibold"
                    style={{
                      backgroundColor:
                        syncPolicy.scopeMode === 'all' ? (embedded ? 'var(--android-accent)' : '#38bdf8') : 'transparent',
                      color:
                        syncPolicy.scopeMode === 'all' ? (embedded ? 'var(--android-accent-fg)' : '#082f49') : 'inherit',
                    }}
                  >
                    All Games
                  </button>
                  <button
                    onClick={() => onUpdateSyncPolicy({ ...syncPolicy, scopeMode: 'filtered' })}
                    className="min-h-[38px] px-3 rounded-lg text-xs font-semibold"
                    style={{
                      backgroundColor:
                        syncPolicy.scopeMode === 'filtered'
                          ? embedded
                            ? 'var(--android-accent)'
                            : '#38bdf8'
                          : 'transparent',
                      color:
                        syncPolicy.scopeMode === 'filtered'
                          ? embedded
                            ? 'var(--android-accent-fg)'
                            : '#082f49'
                          : 'inherit',
                    }}
                  >
                    Custom Filter
                  </button>
                </div>
              </div>

              {syncPolicy.scopeMode === 'filtered' && (
                <div className="space-y-4 pt-1">
                  {/* Platform Multi-Select */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold opacity-85">
                        Platforms ({syncPolicy.allowedPlatforms.length === 0 ? 'All' : syncPolicy.allowedPlatforms.length})
                      </span>
                      {syncPolicy.allowedPlatforms.length > 0 && (
                        <button
                          onClick={() => onUpdateSyncPolicy({ ...syncPolicy, allowedPlatforms: [] })}
                          className="text-xs underline opacity-75 hover:opacity-100"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {availablePlatforms.map((plat) => {
                        const selected = syncPolicy.allowedPlatforms.includes(plat);
                        return (
                          <button
                            key={plat}
                            onClick={() => togglePlatformFilter(plat)}
                            className="min-h-[38px] px-3 rounded-xl text-xs font-medium border transition-colors"
                            style={{
                              backgroundColor: selected
                                ? embedded
                                  ? 'var(--android-accent-soft)'
                                  : 'rgba(56,189,248,0.18)'
                                : 'transparent',
                              borderColor: selected
                                ? embedded
                                  ? 'var(--android-accent)'
                                  : '#38bdf8'
                                : embedded
                                ? 'var(--android-border)'
                                : 'rgba(255,255,255,0.14)',
                            }}
                          >
                            {plat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Tracked-Feature Conditional Rules */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold opacity-85">Tracked-Feature Rules</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {(
                        [
                          { key: 'favoritesOnly', label: 'Favorites only' },
                          { key: 'withPlaytimeOnly', label: 'Only games with logged playtime (> 0h)' },
                          { key: 'installedOnly', label: 'Only installed games' },
                          { key: 'withAchievementsOnly', label: 'Only games with SuccessStory achievements' },
                          { key: 'withHltbOnly', label: 'Only games with HowLongToBeat times' },
                        ] as const
                      ).map((item) => (
                        <label
                          key={item.key}
                          className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-xl border cursor-pointer text-xs"
                          style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.12)' }}
                        >
                          <input
                            type="checkbox"
                            checked={syncPolicy.featureFilters[item.key]}
                            onChange={(e) =>
                              onUpdateSyncPolicy({
                                ...syncPolicy,
                                featureFilters: {
                                  ...syncPolicy.featureFilters,
                                  [item.key]: e.target.checked,
                                },
                              })
                            }
                            className="w-4 h-4 accent-sky-400"
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Completion Statuses */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold opacity-85">
                      Completion Statuses ({syncPolicy.featureFilters.completionStatuses.length || 'Any'})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ALL_COMPLETION_STATUSES.map((status) => {
                        const selected = syncPolicy.featureFilters.completionStatuses.includes(status);
                        return (
                          <button
                            key={status}
                            onClick={() => toggleCompletionStatusFilter(status)}
                            className="min-h-[36px] px-3 rounded-xl text-xs font-medium border"
                            style={{
                              backgroundColor: selected
                                ? embedded
                                  ? 'var(--android-accent-soft)'
                                  : 'rgba(56,189,248,0.18)'
                                : 'transparent',
                              borderColor: selected
                                ? embedded
                                  ? 'var(--android-accent)'
                                  : '#38bdf8'
                                : embedded
                                ? 'var(--android-border)'
                                : 'rgba(255,255,255,0.14)',
                            }}
                          >
                            {status}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Specific Pinned Games Picker */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold opacity-85">
                        Specific Pinned Games ({syncPolicy.pinnedGameIds.length})
                      </span>
                      {syncPolicy.pinnedGameIds.length > 0 && (
                        <button
                          onClick={() => onUpdateSyncPolicy({ ...syncPolicy, pinnedGameIds: [] })}
                          className="text-xs underline opacity-75 hover:opacity-100"
                        >
                          Clear pinned
                        </button>
                      )}
                    </div>
                    <input
                      type="search"
                      value={gameSearchQuery}
                      onChange={(e) => setGameSearchQuery(e.target.value)}
                      placeholder="Filter games to pin/unpin..."
                      className="w-full min-h-[42px] px-3 rounded-xl border text-xs bg-transparent"
                      style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.14)' }}
                    />
                    <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {filteredGamesForPinPicker.map((g) => {
                        const pinned = syncPolicy.pinnedGameIds.includes(g.id);
                        return (
                          <button
                            key={g.id}
                            onClick={() => togglePinnedGame(g.id)}
                            className="min-h-[40px] px-3 py-1.5 rounded-xl border text-left text-xs flex items-center justify-between gap-2"
                            style={{
                              backgroundColor: pinned
                                ? embedded
                                  ? 'var(--android-accent-soft)'
                                  : 'rgba(56,189,248,0.16)'
                                : 'transparent',
                              borderColor: pinned
                                ? embedded
                                  ? 'var(--android-accent)'
                                  : '#38bdf8'
                                : embedded
                                ? 'var(--android-border)'
                                : 'rgba(255,255,255,0.1)',
                            }}
                          >
                            <span className="truncate font-medium">{g.name}</span>
                            <span className="text-[11px] opacity-70 shrink-0">{pinned ? 'Pinned' : g.platforms[0] || g.library}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* Independent Settings Sync Toggles */}
              <div className="pt-2 border-t space-y-2" style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.08)' }}>
                <div className="text-xs font-semibold opacity-85">Settings Included in Sync</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'addons', label: '.pext Add-ons & States' },
                      { key: 'emulators', label: 'Emulator Profiles' },
                      { key: 'themesAndAppearance', label: 'Dark Mode & .pthm Themes' },
                    ] as const
                  ).map((item) => (
                    <label
                      key={item.key}
                      className="flex items-center gap-2.5 min-h-[44px] px-3 rounded-xl border cursor-pointer text-xs"
                      style={{ borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.12)' }}
                    >
                      <input
                        type="checkbox"
                        checked={syncPolicy.includeSettings[item.key]}
                        onChange={(e) =>
                          onUpdateSyncPolicy({
                            ...syncPolicy,
                            includeSettings: {
                              ...syncPolicy.includeSettings,
                              [item.key]: e.target.checked,
                            },
                          })
                        }
                        className="w-4 h-4 accent-sky-400"
                      />
                      <span>{item.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Mandatory Custom Confirmation Dialog for All Mutating/Destructive Cloud & Local Sync Actions */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div
            className="w-full max-w-md rounded-2xl border p-5 space-y-4 shadow-2xl"
            style={{
              backgroundColor: embedded ? 'var(--android-surface-1)' : '#151e38',
              borderColor: embedded ? 'var(--android-border)' : 'rgba(255,255,255,0.15)',
              color: embedded ? 'var(--android-text)' : '#f8fafc',
            }}
          >
            <div className="flex items-start gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  pendingConfirm.isDestructive ? 'bg-rose-500/20 text-rose-400' : 'bg-sky-500/20 text-sky-400'
                }`}
              >
                {pendingConfirm.isDestructive ? <AlertTriangle className="w-5 h-5" /> : <ShieldCheck className="w-5 h-5" />}
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-base font-bold">{pendingConfirm.title}</h3>
                <p className="text-xs opacity-80 leading-relaxed">{pendingConfirm.description}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => setPendingConfirm(null)}
                className="min-h-[44px] px-4 rounded-xl text-xs font-semibold border border-current/20 hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  const action = pendingConfirm.onConfirm;
                  setPendingConfirm(null);
                  try {
                    await action();
                  } catch (err) {
                    showStatus(err instanceof Error ? err.message : 'Sync operation failed.', 'err');
                  }
                }}
                className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold ${
                  pendingConfirm.isDestructive ? 'bg-rose-600 text-white hover:bg-rose-500' : 'bg-sky-400 text-slate-950 hover:bg-sky-300'
                }`}
              >
                {pendingConfirm.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return content;
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl h-[88vh] rounded-2xl overflow-hidden border border-[#3e6184] shadow-2xl">
        {content}
      </div>
    </div>
  );
}
