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
  | 'Heroic'
  | 'Heroic (GOG/Epic/Amazon)'
  | 'Lutris'
  | 'Microsoft Store / Xbox'
  | 'Nintendo eShop'
  | 'Nintendo Store'
  | 'Nintendo Wii Shop'
  | 'Nintendo DSi Shop'
  | 'Flatpak'
  | 'EmuDeck'
  | 'EmuDeck / RetroArch'
  | 'Waydroid'
  | 'Distrobox'
  | 'Android'
  | 'Android (Device)'
  | 'Google Play'
  | 'Physical / OCR'
  | 'AppImage';

export type BazziteRunnerType =
  | 'Linux Native (ELF / AppImage)'
  | 'Proton-GE / UMU-Launcher'
  | 'Flatpak Sandbox'
  | 'EmuDeck / Emulator Core'
  | 'Waydroid Android Container'
  | 'Distrobox Container'
  | 'Android Native Package'
  | string;

export type AppearanceMode = 'system' | 'dark' | 'amoled' | 'light';
export type AndroidUiMode = 'material-hub' | 'console-launcher';
export type ThemeAdaptationMode = 'full-palette' | 'accent-tint-only' | 'native-material3';
export type ShellExperienceMode = 'desktop' | 'fullscreen' | 'android' | 'android-phone' | 'android-tablet';

export type SyncBackendType = 'google-drive' | 'nextcloud' | 'linux-desktop';
export type SyncTriggerMode = 'prompt' | 'always' | 'interval' | 'never';
export type SyncDirection = 'bidirectional' | 'push' | 'pull';

/**
 * Cross-Play & Storefront Ecosystem Compatibility Intelligence Contracts
 */
export type CrossPlaySupportTier =
  | 'full-ecosystem'
  | 'storefront-split'
  | 'os-anticheat-restricted'
  | 'cross-progression-only'
  | 'same-store-only'
  | 'single-player';

export type CrossPlaySetupComplexity =
  | 'plug-and-play'
  | 'account-link-required'
  | 'beta-branch-or-flag-required'
  | 'storefront-switch-required';

export interface CrossPlayPool {
  id: string;
  poolName: string;
  includedPlatforms: string[];
  excludedPlatforms: string[];
  compatibleStorefronts: string[];
  linuxProtonStatus: 'supported' | 'blocked-storefront' | 'blocked-anticheat' | 'cloud-only';
  notes: string;
}

export interface CompatibleVersionPointer {
  targetScenario: string;
  targetPartnerPlatforms: string[];
  recommendedStorefront: string;
  recommendedOSOrRunner: string;
  whyCurrentVersionFails?: string;
  storeUrl?: string;
  saveTransferNote?: string;
}

export interface CrossPlaySpecialRequirement {
  complexity: CrossPlaySetupComplexity;
  isSimple: boolean;
  headline: string;
  betaBranchName?: string;
  requiredLaunchFlags?: string;
  requiredAccountOrService?: string;
  stepByStepGuide: string[];
}

export interface CrossPlayProfile {
  tier: CrossPlaySupportTier;
  tierLabel: string;
  summaryHeadline: string;
  warningBanner?: string;
  pools: CrossPlayPool[];
  versionPointers: CompatibleVersionPointer[];
  specialRequirements: CrossPlaySpecialRequirement;
  crossProgression: {
    supported: boolean;
    method: string;
    supportedPlatforms: string[];
    notes: string;
  };
  linuxAntiCheat: {
    status: 'native-or-proton-ready' | 'storefront-uwp-limited' | 'anticheat-blocked' | 'not-applicable';
    antiCheatEngine?: string;
    workaround: string;
  };
  sources: string[];
  pcGamingWikiUrl?: string;
  lastVerified: string;
}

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
  winePrefix?: string;
  executablePath?: string;
  launchArgs?: string;
  protonDbTier?: 'Native' | 'Platinum' | 'Gold' | 'Silver';
  gamescope: {
    enabled: boolean;
    outputWidth: number;
    outputHeight: number;
    internalWidth?: number;
    internalHeight?: number;
    refreshRate?: number;
    hdrEnabled: boolean;
    vrrEnabled?: boolean;
    upscaler: 'none' | 'fsr' | 'nis' | 'integer' | 'pixel' | 'linear' | string;
    fsrSharpness?: number;
    frameLimit?: number;
    fpsLimit?: number | null;
  };
  performance: {
    mangoHud?: boolean;
    mangohudEnabled?: boolean;
    mangohudPreset?: string;
    gamemode?: boolean;
    gamemodeEnabled?: boolean;
    dxvkAsync?: boolean;
    vkBasalt?: boolean;
    dlssOrFsr3Fg?: boolean;
    customEnvVars?: string;
    envVars?: string;
  };
  controller: {
    steamInputProfile: string;
    gyroToMouse?: boolean;
    backPaddlesMapped?: boolean;
    deckyTdpLimitWatts?: number | null;
    protonDbTier?: 'Native' | 'Platinum' | 'Gold' | 'Silver' | string;
  };
}

export interface GameAddonData {
  duplicateOfId?: string;
  alsoAvailableOn?: LibraryProvider[];
  achievementsUnlocked?: number;
  achievementsTotal?: number;
  hltbMainHours?: number;
  hltbCompletionistHours?: number;
  ludusaviBackedUp?: boolean;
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

export interface OwnedPlatformCopy {
  library: string;
  platform: string;
  isInstalled: boolean;
  runnerType: string;
  installDirectory?: string;
}

export interface Game {
  id: string;
  name: string;
  canonicalTitle?: string;
  library: string;
  isInstalled: boolean;
  playtime: number; // seconds
  playCount: number;
  lastActivity: string | null;
  releaseDate: string;
  added?: string;
  addedDate?: string;
  updatedAt?: string;
  lastModifiedAt?: string;
  completionStatus: CompletionStatus | string;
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
  additionalOwnedCopies?: OwnedPlatformCopy[];
  series?: string | string[];
  ageRating?: string;
  ageRatings?: string[];
  region?: string;
  regions?: string[];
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
  icon?: string;
  iconUrl?: string;
  androidPackageName?: string;
  links: GameLink[];
  bazziteConfig: BazziteGameConfig;
  addonData?: GameAddonData;
  crossPlayProfile?: CrossPlayProfile;
  isLaunching?: boolean;
  isInstalling?: boolean;
}

export interface FilterPreset {
  id: string;
  name: string;
  icon?: string;
  library?: LibraryProvider | 'All';
  installedOnly?: boolean;
  favoritesOnly?: boolean;
  completionStatus?: CompletionStatus | 'All';
  runnerType?: BazziteRunnerType | 'All';
  platformFilter?: string;
  searchQuery?: string;
  settings?: Record<string, any>;
  grouping?: string;
  sorting?: string;
  sortAsc?: boolean;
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
  builtInId?: string;
  installDir: string;
  executable?: string;
  arguments?: string;
  supportedPlatforms?: string[];
  imageExtensions?: string[];
  flatpakAppId?: string;
  androidPackageName?: string;
  profiles?: EmulatorProfile[];
  autoScanPath?: string;
}

export interface AddonItem {
  id: string;
  name: string;
  author: string;
  version: string;
  sdkVersion?: string;
  runtimeBridge?: string;
  linuxPath?: string;
  type: 'LibraryPlugin' | 'GenericPlugin' | 'MetadataProvider' | 'DesktopTheme' | 'FullscreenTheme' | string;
  packageFormat: '.pext' | '.pthm' | string;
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
  type: 'Info' | 'Error' | 'Update' | string;
  timestamp: string;
  actionLabel?: string;
}

export interface SyncSettingsPayload {
  appearanceMode: AppearanceMode | string;
  androidUiMode?: AndroidUiMode | string;
  androidUiStyle?: string;
  themeAdaptationMode: ThemeAdaptationMode | string;
  enforceContrastGuard: boolean;
  activeThemeId: string | null;
  activeThemePalette?: PlayniteThemePalette;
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
