/**
 * ====================================================================================================
 * PlayniteGemiZite — Core Domain Types & Cross-Platform Contracts (Linux, Bazzite & Android Edition)
 * File: src/types/playnite.ts
 * ====================================================================================================
 */

export type CompletionStatus =
  | 'Playing'
  | 'Beaten'
  | 'Completed'
  | 'Played'
  | 'Plan to Play'
  | 'On Hold'
  | 'Not Played'
  | 'Abandoned';

export type LibraryProvider =
  | 'Steam'
  | 'itch.io'
  | 'Epic Games Launcher'
  | 'Heroic (GOG/Epic/Amazon)'
  | 'Lutris'
  | 'Nintendo eShop'
  | 'Nintendo Store'
  | 'Nintendo Wii Shop'
  | 'Nintendo DSi Shop'
  | 'Flatpak'
  | 'EmuDeck / RetroArch'
  | 'Waydroid'
  | 'Distrobox'
  | 'Android (Device)';

export type BazziteRunnerType =
  | 'Linux Native (ELF / AppImage)'
  | 'Proton-GE / UMU-Launcher'
  | 'Flatpak Sandbox'
  | 'EmuDeck / Emulator Core'
  | 'Waydroid Android Container'
  | 'Distrobox Container'
  | 'Android Native Package';

export type AppearanceMode = 'system' | 'dark' | 'amoled' | 'light';
export type AndroidUiMode = 'material-hub' | 'console-launcher';
export type ThemeAdaptationMode = 'full-palette' | 'accent-tint-only' | 'native-material3';
export type ShellExperienceMode = 'desktop' | 'fullscreen' | 'android';

export type SyncBackendType = 'google-drive' | 'nextcloud' | 'linux-desktop';
export type SyncTriggerMode = 'prompt' | 'always' | 'interval' | 'never';
export type SyncDirection = 'bidirectional' | 'push' | 'pull';

export interface PlayniteThemePalette {
  mainColorDark: string;
  windowBgTop: string;
  windowBgBottom?: string;
  mainColor: string;
  gridItemBg: string;
  popupBg: string;
  popupBorder: string;
  glyphAccent: string;
  text?: string;
  textDarker?: string;
}

export interface BazziteGameConfig {
  runnerType: BazziteRunnerType;
  protonVersion?: string;
  umuGameId?: string;
  prefixPath?: string;
  protonDbTier?: 'Native' | 'Platinum' | 'Gold' | 'Silver';
  gamescope: {
    enabled: boolean;
    outputWidth: number;
    outputHeight: number;
    internalWidth?: number;
    internalHeight?: number;
    refreshRate: number;
    hdrEnabled: boolean;
    vrrEnabled: boolean;
    upscaler: 'none' | 'fsr' | 'nis' | 'integer';
    frameLimit?: number;
  };
  performance: {
    mangoHud: boolean;
    gamemode: boolean;
    vkBasalt: boolean;
    dlssOrFsr3Fg: boolean;
    customEnvVars: string;
  };
  controller: {
    steamInputProfile: string;
    gyroToMouse: boolean;
    backPaddlesMapped: boolean;
  };
}

export interface GameAddonData {
  duplicateOfId?: string;
  alsoAvailableOn?: LibraryProvider[];
  achievementsUnlocked?: number;
  achievementsTotal?: number;
  hltbMainHours?: number;
  hltbCompletionistHours?: number;
  ludusaviBackupStatus?: 'Backed Up' | 'Pending' | 'Not Configured';
  ludusaviLastBackup?: string;
  ludusaviSavePath?: string;
  nintendoOrderNumber?: string;
  nintendoTitleId?: string;
  nintendoDataSource?: 'Email Receipt' | 'Account History' | 'Hardware / SD Dump' | 'Camera OCR';
  androidPackageName?: string;
}

export interface GameLink {
  name: string;
  url: string;
}

export interface Game {
  id: string;
  name: string;
  canonicalTitle?: string;
  library: LibraryProvider;
  isInstalled: boolean;
  playtime: number; // seconds
  playCount: number;
  lastActivity: string | null;
  releaseDate: string;
  addedDate: string;
  updatedAt?: string;
  completionStatus: CompletionStatus;
  userScore: number | null;
  criticScore: number | null;
  communityScore: number | null;
  genres: string[];
  developers: string[];
  publishers: string[];
  categories: string[];
  tags: string[];
  features: string[];
  platforms: string[];
  series?: string;
  ageRating?: string;
  region?: string;
  source?: string;
  version?: string;
  installDirectory?: string;
  installSizeBytes?: number;
  executablePath?: string;
  description: string;
  notes?: string;
  favorite: boolean;
  hidden: boolean;
  coverImage: string;
  backgroundImage: string;
  iconUrl?: string;
  links: GameLink[];
  bazziteConfig: BazziteGameConfig;
  addonData?: GameAddonData;
}

export interface FilterPreset {
  id: string;
  name: string;
  icon: string;
  library?: LibraryProvider | 'All';
  installedOnly?: boolean;
  favoritesOnly?: boolean;
  completionStatus?: CompletionStatus | 'All';
  runnerType?: BazziteRunnerType | 'All';
  platformFilter?: string;
  searchQuery?: string;
}

export interface EmulatorProfile {
  id: string;
  name: string;
  executable: string;
  arguments: string;
  supportedPlatforms: string[];
  imageExtensions: string[];
}

export interface EmulatorConfig {
  id: string;
  name: string;
  installDir: string;
  flatpakAppId?: string;
  androidPackageName?: string;
  profiles: EmulatorProfile[];
  autoScanPath: string;
}

export interface AddonItem {
  id: string;
  name: string;
  author: string;
  version: string;
  type: 'LibraryPlugin' | 'GenericPlugin' | 'MetadataProvider' | 'DesktopTheme' | 'FullscreenTheme';
  packageFormat: '.pext' | '.pthm';
  description: string;
  extensionYaml: string;
  installed: boolean;
  enabled: boolean;
  sourceKey?: string;
  constantsXaml?: string;
  themePalette?: PlayniteThemePalette;
}

export interface NotificationMessage {
  id: string;
  text: string;
  type: 'Info' | 'Error' | 'Update';
  timestamp: string;
  actionLabel?: string;
}

export interface SyncSettingsPayload {
  appearanceMode: AppearanceMode;
  androidUiMode: AndroidUiMode;
  themeAdaptationMode: ThemeAdaptationMode;
  enforceContrastGuard: boolean;
  activeThemeId: string;
}

export interface SyncRevisionManifest {
  schemaVersion: number;
  revisionId: string;
  contentHash: string;
  updatedAt: string;
  sourceDevice: 'android' | 'linux' | 'web';
  deviceLabel: string;
  gameCount: number;
  platformsSummary: string[];
}

export interface PlayniteGemiZiteBackupBundle {
  manifest: SyncRevisionManifest;
  games: Game[];
  addons: AddonItem[];
  emulators: EmulatorConfig[];
  settings: SyncSettingsPayload;
}

export interface SyncPolicyConfig {
  triggerMode: SyncTriggerMode;
  intervalMinutes: 15 | 60 | 360 | 1440 | 10080;
  defaultDirection: SyncDirection;
  scopeMode: 'all' | 'filtered';
  allowedPlatforms: string[];
  allowedProviders: LibraryProvider[];
  pinnedGameIds: string[];
  featureFilters: {
    favoritesOnly: boolean;
    withPlaytimeOnly: boolean;
    installedOnly: boolean;
    completionStatuses: CompletionStatus[];
    withAchievementsOnly: boolean;
    withHltbOnly: boolean;
  };
  includeSettings: {
    addons: boolean;
    emulators: boolean;
    themesAndAppearance: boolean;
  };
  deviceLabel: string;
  lastSyncAt: string | null;
  lastKnownRevisions: Partial<Record<SyncBackendType, string>>;
}

export interface SyncDiffSummary {
  backend: SyncBackendType;
  status: 'in-sync' | 'remote-newer' | 'local-newer' | 'diverged' | string;
  remoteManifest: SyncRevisionManifest;
  localOnlyCount: number;
  remoteOnlyCount: number;
  updatedOnRemoteCount: number;
  updatedOnLocalCount: number;
  eligibleLocalCount?: number;
  eligibleRemoteCount?: number;
  hasRemoteChanges?: boolean;
  hasLocalChanges?: boolean;
}

export interface NextcloudConnectionConfig {
  serverUrl: string;
  username: string;
  appPassword: string;
  remoteFolder: string;
}

export interface OcrScanCandidate {
  id: string;
  rawLine: string;
  detectedTitle: string;
  inferredPlatform: string;
  inferredShop: LibraryProvider;
  detectedPlaytimeHours?: number;
  detectedSerialOrId?: string;
  confidence: number;
  alreadyInLibrary: boolean;
  existingGameId?: string;
  selected: boolean;
}
