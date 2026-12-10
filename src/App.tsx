import React, * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { ArrowUpDown, Bell, Camera, ChartColumn, Check, Clock, Cloud, Compass, Copy, Cpu, Dices, Download, Ellipsis, ExternalLink, FileCode, Filter, FolderTree, Gamepad2, Globe, Info, Layers, LayoutGrid, LayoutList, Library, Moon, Package, PenLine, Play, Plus, Puzzle, RefreshCw, Search, Smartphone, Star, Sun, Table2, Tablet, Terminal, Trash2, Trophy, X } from 'lucide-react';
import {
  INITIAL_ADDONS,
  INITIAL_EMULATORS,
  INITIAL_GAMES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PRESETS,
} from './data/initialData';
import { formatBytes, formatLastActivity, formatPlaytime, getScoreColorClass } from './utils/formatters';
import { buildBazziteLaunchCommand, buildDesktopFileEntry, buildSteamShortcutsVdfPreview } from './utils/bazziteCommand';
import { getAllOwnedCopiesForGame, triggerBrowserDownload } from './utils/libraryExporter';
import { resolveGameCrossPlayProfile, getCrossPlayTierMeta, getSetupComplexityMeta, isGameCrossPlatformCompatible } from './utils/crossPlayEngine';
import { CrossPlayHubView, CrossPlayInspectorSection } from './components/CrossPlayHubView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { GameEditModal } from './components/GameEditModal';
import { AddonsEmulatorsModal } from './components/AddonsEmulatorsModal';
import { LibraryDataExportModal } from './components/LibraryDataExportModal';
import { FlatpakInstallerModal } from './components/FlatpakInstallerModal';
import { NintendoImportModal } from './components/NintendoImportModal';
import { DEFAULT_PLAYNITE_PALETTE, buildPlayniteThemeOverrideCss } from './utils/themeTranslator';
import { resolveAppearanceMode } from './utils/androidThemeAdapter';
import { isNativeAndroidRuntime, syncAndroidSystemBars, checkPendingAndroidShare, subscribeAndroidShareSheet, launchAndroidApp } from './utils/androidNativeBridge';
import {
  DEFAULT_SYNC_POLICY,
  checkNextcloudManifest,
  computeSyncDiff,
  createBackupBundle,
  downloadNextcloudBackup,
  evaluateContactSyncTrigger,
  executePolicySyncMerge,
  pingLinuxDesktopPeer,
  pullBackupFromLinuxDesktop,
  pushBackupToLinuxDesktop,
  uploadNextcloudBackup,
} from './utils/backupSyncEngine';
import { BackupSyncCenter } from './components/BackupSyncCenter';
import { CameraOcrModal } from './components/CameraOcrModal';
import { AndroidExperienceShell } from './components/AndroidExperienceShell';
import { StatisticsView } from './components/StatisticsView';
import { FullscreenModeView } from './components/FullscreenModeView';
import { StorefrontConnectModal } from './components/StorefrontConnectModal';
import {
  fetchRealGameArtworkOnline,
  generateCleanGameCoverDataUri,
  generateCleanGameHeroDataUri,
  isLegacyWrongBoxartUrl,
  sanitizeGameArtwork,
} from './utils/coverArtResolver';
import { scanAndroidDeviceApps } from './utils/androidNativeBridge';

const STORAGE_KEY_GAMES = "playnite_bazzite_games_v3";
const STORAGE_KEY_HOST_GAMES = "playnite_bazzite_real_host_games_v1";
const STORAGE_KEY_EMULATORS = "playnite_bazzite_emulators_v2";
const STORAGE_KEY_ADDONS = "playnite_bazzite_addons_v2";
const STORAGE_KEY_SHELL = "playnite_gemizite_shell_v1";
const STORAGE_KEY_ANDROID_STYLE = "playnite_gemizite_android_style_v1";
const STORAGE_KEY_APPEARANCE = "playnite_gemizite_appearance_v1";
const STORAGE_KEY_THEME_ADAPT = "playnite_gemizite_theme_adapt_v1";
const STORAGE_KEY_SYNC_POLICY = "playnite_gemizite_sync_policy_v1";
const STORAGE_KEY_NEXTCLOUD = "playnite_gemizite_nextcloud_v1";
const STORAGE_KEY_LINUX_PEER = "playnite_gemizite_linux_peer_v1";
const STORAGE_KEY_SHOULD_SHOW_CROSSPLAY_LABELS = "playnite_gemizite_show_crossplay_labels_v1";
const LEGACY_DUMMY_GAME_IDS = new Set([
  "kotor-design-sample",
  "alan-wake-2-epic-native",
  "celeste-itch-linux",
  "cyberpunk-2077-steam",
  "witcher-3-lutris",
  "metroid-prime-emudeck",
  "shattered-pixel-flatpak",
  "waydroid-deadcells-android",
  "monster-hunter-rise-sunbreak",
  "deep-rock-galactic-steam-xbox",
  "no-mans-sky-universal"
]);
function App() {
  const [isRealLinuxHost, setIsRealLinuxHost] = reactExports.useState(false);
  const [hostHostname, setHostHostname] = reactExports.useState("linux-host");
  const [showCrossPlayLabels, setShowCrossPlayLabels] = reactExports.useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_SHOULD_SHOW_CROSSPLAY_LABELS) === "true";
    } catch {
      return false;
    }
  });
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SHOULD_SHOW_CROSSPLAY_LABELS, showCrossPlayLabels ? "true" : "false");
    } catch {
    }
  }, [showCrossPlayLabels]);
  const [games, setGames] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_GAMES);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          const cleaned = parsed.filter((g) => g && g.id && !LEGACY_DUMMY_GAME_IDS.has(g.id) && g.bazziteConfig);
          return cleaned.map((g) => sanitizeGameArtwork(g));
        }
      }
    } catch {
    }
    return INITIAL_GAMES;
  });
  reactExports.useEffect(() => {
    let cancelled = false;
    const resolveMissingArtwork = async () => {
      const needResolution = games.filter(
        (g) => !g.coverImage || isLegacyWrongBoxartUrl(g.coverImage) || g.coverImage.startsWith("data:image/svg+xml")
      );
      if (needResolution.length === 0) return;
      for (const game of needResolution) {
        if (cancelled) break;
        const resolved = await fetchRealGameArtworkOnline(game.name, {
          isAndroid: game.library === "Android" || Boolean(game.androidPackageName)
        });
        if (cancelled) break;
        if (resolved.coverImage) {
          setGames((prev) =>
            prev.map((item) =>
              item.id === game.id
                ? {
                    ...item,
                    coverImage: resolved.coverImage || item.coverImage,
                    backgroundImage: resolved.backgroundImage || item.backgroundImage,
                    icon: resolved.icon || item.icon
                  }
                : item
            )
          );
        }
      }
    };
    void resolveMissingArtwork();
    return () => {
      cancelled = true;
    };
  }, []);
  reactExports.useEffect(() => {
    let cancelled = false;
    fetch("/api/host-library").then((res) => {
      if (!res.ok) {
        throw new Error("Not running on local playnite-host-server");
      }
      return res.json();
    }).then((data) => {
      if (cancelled || !data || !data.isRealLinuxHost) {
        return;
      }
      setIsRealLinuxHost(true);
      if (data.hostname) {
        setHostHostname(data.hostname);
      }
      const discovered = Array.isArray(data.games) ? data.games : [];
      let savedHostGames = [];
      try {
        const raw = localStorage.getItem(STORAGE_KEY_HOST_GAMES);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            savedHostGames = parsed.filter((g) => g && g.id && !LEGACY_DUMMY_GAME_IDS.has(g.id)).map((g) => sanitizeGameArtwork(g));
          }
        }
      } catch {
      }
      const mergedMap = /* @__PURE__ */ new Map();
      savedHostGames.forEach((g) => mergedMap.set(g.id, g));
      discovered.forEach((g) => {
        if (!mergedMap.has(g.id)) {
          mergedMap.set(g.id, sanitizeGameArtwork(g));
        }
      });
      const finalHostGames = Array.from(mergedMap.values());
      setGames(finalHostGames);
      if (finalHostGames.length > 0) {
        setSelectedGameId(finalHostGames[0].id);
      }
    }).catch(() => {
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [emulators, setEmulators] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_EMULATORS);
      return saved ? JSON.parse(saved) : INITIAL_EMULATORS;
    } catch {
      return INITIAL_EMULATORS;
    }
  });
  const [addons, setAddons] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ADDONS);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const existingIds = new Set(parsed.map((a) => a.id));
          const missingDefaults = INITIAL_ADDONS.filter((a) => !existingIds.has(a.id));
          return [...parsed, ...missingDefaults];
        }
      }
      return INITIAL_ADDONS;
    } catch {
      return INITIAL_ADDONS;
    }
  });
  const [presets] = reactExports.useState(INITIAL_PRESETS);
  const [activePresetId, setActivePresetId] = reactExports.useState("preset-all");
  const [notifications, setNotifications] = reactExports.useState(INITIAL_NOTIFICATIONS);
  reactExports.useEffect(() => {
    try {
      const targetKey = isRealLinuxHost ? STORAGE_KEY_HOST_GAMES : STORAGE_KEY_GAMES;
      localStorage.setItem(targetKey, JSON.stringify(games));
    } catch {
    }
  }, [games, isRealLinuxHost]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_EMULATORS, JSON.stringify(emulators));
    } catch {
    }
  }, [emulators]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ADDONS, JSON.stringify(addons));
    } catch {
    }
  }, [addons]);
  const [mainSection, setMainSection] = reactExports.useState("Library");
  const [activeView, setActiveView] = reactExports.useState("Details");
  const [selectedGameId, setSelectedGameId] = reactExports.useState(() => (games[0] == null ? void 0 : games[0].id) || null);
  const [filterPanelOpen, setFilterPanelOpen] = reactExports.useState(false);
  const [explorerPanelOpen, setExplorerPanelOpen] = reactExports.useState(true);
  const [notificationPanelOpen, setNotificationPanelOpen] = reactExports.useState(false);
  const [mainMenuOpen, setMainMenuOpen] = reactExports.useState(false);
  const [groupBy, setGroupBy] = reactExports.useState("None");
  const [sortBy, setSortBy] = reactExports.useState("Name");
  const [sortAsc, setSortAsc] = reactExports.useState(true);
  const [explorerField, setExplorerField] = reactExports.useState("Library");
  const [selectedExplorerValue, setSelectedExplorerValue] = reactExports.useState(null);
  const [collapsedGroups, setCollapsedGroups] = reactExports.useState({});
  const [gridZoom, setGridZoom] = reactExports.useState(170);
  const [filters, setFilters] = reactExports.useState({
    searchQuery: "",
    isInstalledOnly: false,
    isUninstalledOnly: false,
    favoriteOnly: false,
    multiPlatformOnly: false,
    crossPlayOnly: false,
    includeHidden: false,
    libraries: [],
    runners: [],
    platforms: [],
    genres: [],
    completionStatuses: [],
    categories: [],
    crossPlayTiers: [],
    setupComplexities: []
  });
  const [editingGame, setEditingGame] = reactExports.useState(void 0);
  const [addonsModalMode, setAddonsModalMode] = reactExports.useState(null);
  const [exportModalOpen, setExportModalOpen] = reactExports.useState(false);
  const [flatpakModalOpen, setFlatpakModalOpen] = reactExports.useState(false);
  const [nintendoModalOpen, setNintendoModalOpen] = reactExports.useState(false);
  const [nintendoPrefillText, setNintendoPrefillText] = reactExports.useState(void 0);
  const [backupModalOpen, setBackupModalOpen] = reactExports.useState(false);
  const [ocrModalOpen, setOcrModalOpen] = reactExports.useState(false);
  const [storefrontModalOpen, setStorefrontModalOpen] = reactExports.useState(false);
  const [steamExportGame, setSteamExportGame] = reactExports.useState(null);
  const [randomGameCandidate, setRandomGameCandidate] = reactExports.useState(null);
  const [syncProgress, setSyncProgress] = reactExports.useState({
    active: false,
    text: "",
    pct: 0
  });
  const [shellExperience, setShellExperience] = reactExports.useState(() => {
    if (isNativeAndroidRuntime()) {
      return typeof window !== "undefined" && window.innerWidth >= 600 ? "android-tablet" : "android-phone";
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SHELL);
      if (saved === "desktop" || saved === "android-phone" || saved === "android-tablet") {
        return saved;
      }
    } catch {
    }
    if (typeof window !== "undefined" && window.innerWidth < 768) {
      return "android-phone";
    }
    return "desktop";
  });
  const [androidUiStyle, setAndroidUiStyle] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_ANDROID_STYLE);
      if (saved === "material-hub" || saved === "console-launcher") {
        return saved;
      }
    } catch {
    }
    return "material-hub";
  });
  const [appearanceMode, setAppearanceMode] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_APPEARANCE);
      if (saved === "system" || saved === "dark" || saved === "amoled" || saved === "light") {
        return saved;
      }
    } catch {
    }
    return "dark";
  });
  const [themeAdaptationMode, setThemeAdaptationMode] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME_ADAPT);
      if (saved === "full-palette" || saved === "accent-tint-only" || saved === "native-material3") {
        return saved;
      }
    } catch {
    }
    return "accent-tint-only";
  });
  const [enforceContrastGuard, setEnforceContrastGuard] = reactExports.useState(true);
  const [pendingSharePayload, setPendingSharePayload] = reactExports.useState(null);
  const [syncPolicy, setSyncPolicy] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_SYNC_POLICY);
      if (saved) {
        return { ...DEFAULT_SYNC_POLICY, ...JSON.parse(saved) };
      }
    } catch {
    }
    return DEFAULT_SYNC_POLICY;
  });
  const [nextcloudConfig, setNextcloudConfig] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_NEXTCLOUD);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          serverUrl: parsed.serverUrl || "",
          username: parsed.username || "",
          appPassword: "",
          remoteFolder: parsed.remoteFolder || "PlayniteGemiZite"
        };
      }
    } catch {
    }
    return {
      serverUrl: "",
      username: "",
      appPassword: "",
      remoteFolder: "PlayniteGemiZite"
    };
  });
  const [linuxPeerUrl, setLinuxPeerUrl] = reactExports.useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_LINUX_PEER);
      if (saved) {
        return saved;
      }
    } catch {
    }
    return "";
  });
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SHELL, shellExperience);
    } catch {
    }
  }, [shellExperience]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ANDROID_STYLE, androidUiStyle);
    } catch {
    }
  }, [androidUiStyle]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_APPEARANCE, appearanceMode);
    } catch {
    }
  }, [appearanceMode]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_THEME_ADAPT, themeAdaptationMode);
    } catch {
    }
  }, [themeAdaptationMode]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SYNC_POLICY, JSON.stringify(syncPolicy));
    } catch {
    }
  }, [syncPolicy]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY_NEXTCLOUD,
        JSON.stringify({
          serverUrl: nextcloudConfig.serverUrl,
          username: nextcloudConfig.username,
          remoteFolder: nextcloudConfig.remoteFolder
        })
      );
    } catch {
    }
  }, [nextcloudConfig.serverUrl, nextcloudConfig.username, nextcloudConfig.remoteFolder]);
  reactExports.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_LINUX_PEER, linuxPeerUrl);
    } catch {
    }
  }, [linuxPeerUrl]);
  const resolvedAppearance = reactExports.useMemo(
    () => resolveAppearanceMode(appearanceMode as any),
    [appearanceMode]
  );
  reactExports.useEffect(() => {
    const applyAppearance = () => {
      const resolved = resolveAppearanceMode(appearanceMode as any);
      const htmlEl = document.documentElement;
      if (resolved === "light") {
        htmlEl.classList.remove("dark");
      } else {
        htmlEl.classList.add("dark");
      }
      const barBg = resolved === "amoled" ? "#000000" : resolved === "light" ? "#F5F7FB" : "#0B1020";
      void syncAndroidSystemBars(resolved !== "light", barBg);
    };
    applyAppearance();
    if (appearanceMode === "system" && typeof window !== "undefined" && window.matchMedia) {
      const mql = window.matchMedia("(prefers-color-scheme: dark)");
      mql.addEventListener("change", applyAppearance);
      return () => mql.removeEventListener("change", applyAppearance);
    }
  }, [appearanceMode]);
  reactExports.useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const isAndroidUa = isNativeAndroidRuntime() || /Android/i.test(navigator.userAgent || "");
    if (isAndroidUa) {
      const rootStyle = document.documentElement.style;
      if (rootStyle.getPropertyValue("--android-native-insets-applied") !== "1") {
        rootStyle.setProperty("--android-status-bar-fallback", "36px");
        rootStyle.setProperty("--android-nav-bar-fallback", "14px");
      }
    }
    if (!isNativeAndroidRuntime()) {
      return;
    }
    const handleResize = () => {
      setShellExperience(window.innerWidth >= 600 ? "android-tablet" : "android-phone");
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);
  reactExports.useEffect(() => {
    let active = true;
    let cleanup;
    checkPendingAndroidShare().then((payload) => {
      if (active && payload && payload.text) {
        setPendingSharePayload(payload);
      }
    });
    subscribeAndroidShareSheet((payload) => {
      if (active && payload && payload.text) {
        setPendingSharePayload(payload);
      }
    }).then((unsub) => {
      if (active) {
        cleanup = unsub;
      } else {
        unsub();
      }
    });
    return () => {
      active = false;
      cleanup == null ? void 0 : cleanup();
    };
  }, []);
  reactExports.useEffect(() => {
    if (isRealLinuxHost && !linuxPeerUrl && typeof window !== "undefined") {
      setLinuxPeerUrl(window.location.origin);
    }
  }, [isRealLinuxHost, linuxPeerUrl]);
  const pushNotification = (text, type = "Info") => {
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text,
        type,
        timestamp: "Just now"
      },
      ...prev
    ]);
  };
  const handleToggleAddon = (id) => {
    setAddons((prev) => {
      const target = prev.find((a) => a.id === id);
      if (!target) {
        return prev;
      }
      if (target.packageFormat === ".pthm") {
        return prev.map((a) => {
          if (a.packageFormat !== ".pthm") {
            return a;
          }
          return { ...a, enabled: a.id === id };
        });
      }
      return prev.map((a) => a.id === id ? { ...a, enabled: !a.enabled } : a);
    });
  };
  const handleSelectThemeAddon = (addonId) => {
    setAddons(
      (prev) => prev.map(
        (a) => a.packageFormat === ".pthm" ? { ...a, enabled: a.id === addonId } : a
      )
    );
  };
  const handleUploadCustomPthmOrPext = (newAddon) => {
    setAddons((prev) => {
      if (newAddon.packageFormat === ".pthm") {
        return [
          newAddon,
          ...prev.map(
            (a) => a.packageFormat === ".pthm" ? { ...a, enabled: false } : a
          )
        ];
      }
      return [newAddon, ...prev];
    });
    pushNotification(`Installed ${newAddon.name} (${newAddon.packageFormat}).`, "Info");
  };
  const handleUpdateCompletionStatus = (gameId, status) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    setGames(
      (prev) => prev.map(
        (g) => g.id === gameId ? { ...g, completionStatus: status, lastModifiedAt: nowIso } : g
      )
    );
  };
  const handleImportNintendoGames = (newGames, rawItems) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    setGames((prev) => {
      const updated = [...prev];
      const addedGames = [];
      newGames.forEach((nGame, idx) => {
        const raw = rawItems[idx];
        const normKey = (nGame.canonicalTitle || nGame.name).toLowerCase().trim();
        const existingIdx = updated.findIndex(
          (g) => (g.canonicalTitle || g.name).toLowerCase().trim() === normKey
        );
        if (existingIdx !== -1) {
          const existing = updated[existingIdx];
          const existingCopies = existing.additionalOwnedCopies || [];
          const platformLabel = (raw == null ? void 0 : raw.platform) || nGame.platforms[0] || "Nintendo Switch";
          if (!existingCopies.some(
            (c) => c.library === "Nintendo eShop" && c.platform === platformLabel
          )) {
            updated[existingIdx] = {
              ...existing,
              lastModifiedAt: nowIso,
              additionalOwnedCopies: [
                ...existingCopies,
                {
                  library: "Nintendo eShop",
                  platform: platformLabel,
                  isInstalled: nGame.isInstalled,
                  runnerType: "EmuDeck",
                  installDirectory: nGame.installDirectory
                }
              ]
            };
          }
        } else {
          addedGames.push({ ...nGame, lastModifiedAt: nowIso });
        }
      });
      const finalGames = [...addedGames, ...updated];
      if (addedGames.length > 0) {
        setSelectedGameId(addedGames[0].id);
      }
      return finalGames;
    });
    pushNotification(
      `Imported ${newGames.length} Nintendo Digital Library title(s) into PlayniteGemiZite (linked in Multi-Platform Ownership Matrix).`,
      "Info"
    );
  };
  const handleImportOcrGames = (newGames, candidates) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    setGames((prev) => {
      const updated = [...prev];
      const addedGames = [];
      newGames.forEach((ocrGame, idx) => {
        const cand = candidates[idx];
        const normKey = (ocrGame.canonicalTitle || ocrGame.name).toLowerCase().trim();
        const existingIdx = updated.findIndex(
          (g) => (g.canonicalTitle || g.name).toLowerCase().trim() === normKey
        );
        if (existingIdx !== -1) {
          const existing = updated[existingIdx];
          const existingCopies = existing.additionalOwnedCopies || [];
          const platformLabel = (cand == null ? void 0 : cand.detectedPlatform) || ocrGame.platforms[0] || "Physical / OCR";
          if (!existingCopies.some(
            (c) => c.library === ocrGame.library && c.platform === platformLabel
          )) {
            updated[existingIdx] = {
              ...existing,
              lastModifiedAt: nowIso,
              additionalOwnedCopies: [
                ...existingCopies,
                {
                  library: ocrGame.library,
                  platform: platformLabel,
                  isInstalled: ocrGame.isInstalled,
                  runnerType: ocrGame.bazziteConfig.runnerType
                }
              ]
            };
          }
        } else {
          addedGames.push({ ...ocrGame, lastModifiedAt: nowIso });
        }
      });
      const finalGames = [...addedGames, ...updated];
      if (addedGames.length > 0) {
        setSelectedGameId(addedGames[0].id);
      }
      return finalGames;
    });
    pushNotification(
      `Camera OCR imported ${newGames.length} title(s) into your library.`,
      "Info"
    );
  };
  const handleImportAndroidApps = (apps) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    let importedCount = 0;
    const newlyAddedRecords = [];
    setGames((prev) => {
      const existingByPkg = new Map(
        prev.filter((g) => Boolean(g.androidPackageName)).map((g) => [g.androidPackageName, g])
      );
      const added = [];
      let updatedPrev = [...prev];
      apps.forEach((app) => {
        const libLabel = app.isEmulator ? "EmuDeck" : "Android";
        const cleanCover = generateCleanGameCoverDataUri(app.label, libLabel, "Android", app.iconDataUrl);
        const cleanHero = app.bannerDataUrl || generateCleanGameHeroDataUri(app.label, libLabel);
        const cleanIcon = app.iconDataUrl || cleanCover;
        if (existingByPkg.has(app.packageName)) {
          updatedPrev = updatedPrev.map((existing) => {
            if (existing.androidPackageName !== app.packageName) return existing;
            const needsCoverFix = !existing.coverImage || isLegacyWrongBoxartUrl(existing.coverImage);
            return {
              ...existing,
              coverImage: needsCoverFix ? cleanCover : existing.coverImage,
              backgroundImage: (!existing.backgroundImage || isLegacyWrongBoxartUrl(existing.backgroundImage)) ? cleanHero : existing.backgroundImage,
              icon: app.iconDataUrl || ((!existing.icon || isLegacyWrongBoxartUrl(existing.icon)) ? cleanIcon : existing.icon)
            };
          });
          return;
        }
        importedCount += 1;
        const newGame = {
          id: `android-${app.packageName.replace(/[^a-zA-Z0-9]/g, "-")}-${Date.now()}-${importedCount}`,
          name: app.label,
          canonicalTitle: app.label,
          library: libLabel,
          source: app.isEmulator ? "Android Emulator" : "Android Package Manager",
          platforms: ["Android"],
          genres: [app.isEmulator ? "Emulator" : "Mobile"],
          developers: [app.packageName.split(".")[1] || "Android Developer"],
          publishers: ["Google Play"],
          releaseDate: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
          playtime: 0,
          playCount: 0,
          lastActivity: null,
          added: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
          lastModifiedAt: nowIso,
          completionStatus: "Not Played",
          isInstalled: true,
          hidden: false,
          favorite: false,
          categories: app.isEmulator ? ["Android Emulators"] : ["Android Games"],
          tags: ["Android", app.isEmulator ? "Emulator" : "Installed APK"],
          features: ["Touch & Gamepad", "Android Native"],
          series: [],
          ageRatings: [],
          regions: ["Global"],
          version: app.versionName || "1.0",
          installDirectory: `/data/app/${app.packageName}`,
          installSizeBytes: 0,
          communityScore: null,
          criticScore: null,
          userScore: null,
          description: `<p>Detected installed Android package <code>${app.packageName}</code>${app.versionName ? ` (v${app.versionName})` : ""}.</p>`,
          notes: `Package: ${app.packageName}`,
          links: [],
          coverImage: cleanCover,
          backgroundImage: cleanHero,
          icon: cleanIcon,
          androidPackageName: app.packageName,
          bazziteConfig: {
            runnerType: app.isEmulator ? "Android-Emulator" : "Android-Native",
            protonVersion: "Native Android ART",
            winePrefix: "",
            umuGameId: "",
            executablePath: app.packageName,
            launchArgs: "",
            gamescope: {
              enabled: false,
              internalWidth: 1920,
              internalHeight: 1080,
              outputWidth: 1920,
              outputHeight: 1080,
              upscaler: "linear",
              fsrSharpness: 0,
              hdrEnabled: false,
              fpsLimit: null
            },
            performance: {
              mangohudEnabled: false,
              mangohudPreset: "fps",
              gamemodeEnabled: true,
              dxvkAsync: false,
              envVars: ""
            },
            controller: {
              steamInputProfile: "Gamepad Standard",
              deckyTdpLimitWatts: null,
              protonDbTier: "Native"
            }
          }
        };
        added.push(newGame);
        newlyAddedRecords.push({ id: newGame.id, label: app.label, iconDataUrl: app.iconDataUrl });
      });
      if (added.length > 0) {
        setSelectedGameId(added[0].id);
      }
      return [...added, ...updatedPrev];
    });
    if (newlyAddedRecords.length > 0) {
      void (async () => {
        for (const item of newlyAddedRecords) {
          const onlineArt = await fetchRealGameArtworkOnline(item.label, { isAndroid: true });
          if (onlineArt.coverImage) {
            setGames((prev) =>
              prev.map((g) =>
                g.id === item.id
                  ? {
                      ...g,
                      coverImage: onlineArt.coverImage || g.coverImage,
                      backgroundImage: onlineArt.backgroundImage || g.backgroundImage,
                      icon: item.iconDataUrl || onlineArt.icon || g.icon
                    }
                  : g
              )
            );
          }
        }
      })();
    }
    pushNotification(
      importedCount > 0 ? `Added ${importedCount} installed Android app(s) with authentic package icons & boxart resolution.` : "Updated existing Android app icons and artwork.",
      "Info"
    );
  };
  const handleApplySyncedState = (result) => {
    setGames(result.games);
    if (result.games.length > 0 && !result.games.some((g) => g.id === selectedGameId)) {
      setSelectedGameId(result.games[0].id);
    }
    setAddons(result.addons);
    setEmulators(result.emulators);
    if (result.settings) {
      if (result.settings.appearanceMode) {
        setAppearanceMode(result.settings.appearanceMode);
      }
      if (result.settings.androidUiStyle) {
        setAndroidUiStyle(result.settings.androidUiStyle);
      }
      if (result.settings.themeAdaptationMode) {
        setThemeAdaptationMode(result.settings.themeAdaptationMode);
      }
      if (typeof result.settings.enforceContrastGuard === "boolean") {
        setEnforceContrastGuard(result.settings.enforceContrastGuard);
      }
    }
    if (result.syncedBackendKey && result.syncedRevisionId) {
      setSyncPolicy((prev) => ({
        ...prev,
        lastSyncAt: (/* @__PURE__ */ new Date()).toISOString(),
        lastKnownRevisions: {
          ...prev.lastKnownRevisions,
          [result.syncedBackendKey]: result.syncedRevisionId
        }
      }));
    }
    pushNotification(result.summaryText, "Update");
  };
  const [commandCopiedId, setCommandCopiedId] = reactExports.useState(null);
  const isSuccessStoryEnabled = reactExports.useMemo(
    () => addons.some((a) => a.id === "SuccessStory_PlaynitePext" && a.enabled),
    [addons]
  );
  const isHltbEnabled = reactExports.useMemo(
    () => addons.some((a) => a.id === "HowLongToBeat_PlaynitePext" && a.enabled),
    [addons]
  );
  const isDuplicateHiderEnabled = reactExports.useMemo(
    () => addons.some((a) => a.id === "DuplicateHider_PlaynitePext" && a.enabled),
    [addons]
  );
  const isLudusaviEnabled = reactExports.useMemo(
    () => addons.some((a) => a.id === "LudusaviBackup_PlaynitePext" && a.enabled),
    [addons]
  );
  const activeThemeAddon = reactExports.useMemo(
    () => addons.find((a) => a.packageFormat === ".pthm" && a.enabled) || null,
    [addons]
  );
  const activeThemePalette = (activeThemeAddon == null ? void 0 : activeThemeAddon.themePalette) || DEFAULT_PLAYNITE_PALETTE;
  const activeThemeCss = reactExports.useMemo(
    () => buildPlayniteThemeOverrideCss(activeThemePalette),
    [activeThemePalette]
  );
  const settingsPayload = reactExports.useMemo(
    () => ({
      appearanceMode,
      androidUiStyle,
      themeAdaptationMode,
      enforceContrastGuard,
      activeThemeId: (activeThemeAddon == null ? void 0 : activeThemeAddon.id) || null,
      activeThemePalette
    }),
    [
      appearanceMode,
      androidUiStyle,
      themeAdaptationMode,
      enforceContrastGuard,
      activeThemeAddon == null ? void 0 : activeThemeAddon.id,
      activeThemePalette
    ]
  );
  reactExports.useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "F11") {
        e.preventDefault();
        setMainSection((prev) => prev === "FullScreen" ? "Library" : "FullScreen");
      } else if (e.key === "F6") {
        e.preventDefault();
        handleOpenRandomGame();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  });
  const isFilterActive = reactExports.useMemo(() => {
    return filters.searchQuery.trim().length > 0 || filters.isInstalledOnly || filters.isUninstalledOnly || filters.favoriteOnly || Boolean(filters.multiPlatformOnly) || Boolean(filters.crossPlayOnly) || filters.includeHidden || filters.libraries.length > 0 || filters.runners.length > 0 || filters.platforms.length > 0 || filters.genres.length > 0 || filters.completionStatuses.length > 0 || (filters.crossPlayTiers && filters.crossPlayTiers.length > 0) || (filters.setupComplexities && filters.setupComplexities.length > 0) || selectedExplorerValue !== null;
  }, [filters, selectedExplorerValue]);
  const availableCrossPlayTiers = reactExports.useMemo(
    () => [
      "Universal Cross-Play",
      "Storefront-Locked Cross-Play",
      "OS / Anti-Cheat Caveat",
      "Cross-Save / Cross-Progression",
      "Cross-OS Netplay",
      "Single-Platform"
    ],
    []
  );
  const availableSetupComplexities = reactExports.useMemo(
    () => [
      "Simple Plug-and-Play",
      "Account / Friend Code",
      "Beta Branch / Launch Flag Required",
      "Specific Storefront Required"
    ],
    []
  );
  const availableLibraries = reactExports.useMemo(
    () => [
      "Steam",
      "Microsoft Store / Xbox Play Anywhere",
      "itch.io",
      "Epic Games Launcher",
      "Heroic",
      "Lutris",
      "Flatpak",
      "EmuDeck",
      "Waydroid",
      "Distrobox",
      "AppImage",
      "Nintendo eShop",
      "Android",
      "Google Play",
      "Physical / OCR"
    ],
    []
  );
  const availableRunners = reactExports.useMemo(() => {
    const s = /* @__PURE__ */ new Set();
    games.forEach((g) => s.add(g.bazziteConfig.runnerType));
    return Array.from(s);
  }, [games]);
  const availableGenres = reactExports.useMemo(() => {
    const s = /* @__PURE__ */ new Set();
    games.forEach((g) => g.genres.forEach((x) => s.add(x)));
    return Array.from(s).sort();
  }, [games]);
  const availableCompletionStatuses = reactExports.useMemo(
    () => [
      "Playing",
      "Completed",
      "Beaten",
      "Played",
      "Plan to Play",
      "Not Played",
      "On Hold",
      "Abandoned"
    ],
    []
  );
  const explorerItems = reactExports.useMemo(() => {
    const counts = /* @__PURE__ */ new Map();
    games.forEach((g) => {
      if (!filters.includeHidden && g.hidden) {
        return;
      }
      let values = [];
      switch (explorerField) {
        case "Library": {
          const allCopies = getAllOwnedCopiesForGame(g, games);
          values = Array.from(new Set(allCopies.map((c) => c.library)));
          break;
        }
        case "Runner":
          values = [g.bazziteConfig.runnerType];
          break;
        case "Platform":
          values = g.platforms;
          break;
        case "Genre":
          values = g.genres;
          break;
        case "Developer":
          values = g.developers;
          break;
        case "Publisher":
          values = g.publishers;
          break;
        case "Category":
          values = g.categories;
          break;
        case "Tag":
          values = g.tags;
          break;
        case "CompletionStatus":
          values = [g.completionStatus];
          break;
        case "Series":
          values = g.series;
          break;
        case "CrossPlayTier":
          values = [getCrossPlayTierMeta(resolveGameCrossPlayProfile(g, games).tier).shortLabel];
          break;
      }
      values.forEach((v) => {
        if (v) {
          counts.set(v, (counts.get(v) || 0) + 1);
        }
      });
    });
    return Array.from(counts.entries()).map(([name2, count]) => ({ name: name2, count })).sort((a, b) => a.name.localeCompare(b.name));
  }, [games, explorerField, filters.includeHidden]);
  const filteredGames = reactExports.useMemo(() => {
    return games.filter((g) => {
      if (!filters.includeHidden && g.hidden) {
        return false;
      }
      if (filters.isInstalledOnly && !g.isInstalled) {
        return false;
      }
      if (filters.isUninstalledOnly && g.isInstalled) {
        return false;
      }
      if (filters.favoriteOnly && !g.favorite) {
        return false;
      }
      if (filters.multiPlatformOnly) {
        const copies = getAllOwnedCopiesForGame(g, games);
        if (copies.length < 2) {
          return false;
        }
      }
      if (filters.crossPlayOnly && !isGameCrossPlatformCompatible(g, games)) {
        return false;
      }
      const cp = resolveGameCrossPlayProfile(g, games);
      const cpTierLabel = getCrossPlayTierMeta(cp.tier).shortLabel;
      const cpComplexityLabel = getSetupComplexityMeta(cp.specialRequirements.complexity).shortLabel;
      if (filters.crossPlayTiers && filters.crossPlayTiers.length > 0 && !filters.crossPlayTiers.includes(cpTierLabel) && !filters.crossPlayTiers.includes(cp.tier)) {
        return false;
      }
      if (filters.setupComplexities && filters.setupComplexities.length > 0 && !filters.setupComplexities.includes(cpComplexityLabel) && !filters.setupComplexities.includes(cp.specialRequirements.complexity)) {
        return false;
      }
      if (filters.searchQuery.trim()) {
        const q = filters.searchQuery.toLowerCase();
        const allCopies = getAllOwnedCopiesForGame(g, games);
        const matchName = g.name.toLowerCase().includes(q);
        const matchDev = g.developers.some((d) => d.toLowerCase().includes(q));
        const matchGenre = g.genres.some((gn) => gn.toLowerCase().includes(q));
        const matchTag = g.tags.some((t) => t.toLowerCase().includes(q));
        const matchRunner = g.bazziteConfig.runnerType.toLowerCase().includes(q);
        const matchCopies = allCopies.some((c) => c.library.toLowerCase().includes(q));
        const matchCrossPlay = cp.tierLabel.toLowerCase().includes(q) || cp.summaryHeadline.toLowerCase().includes(q) || cp.specialRequirements.headline.toLowerCase().includes(q);
        if (!matchName && !matchDev && !matchGenre && !matchTag && !matchRunner && !matchCopies && !matchCrossPlay) {
          return false;
        }
      }
      if (filters.libraries.length > 0) {
        const allCopies = getAllOwnedCopiesForGame(g, games);
        const matchesAnyLib = allCopies.some((c) => filters.libraries.includes(c.library));
        if (!matchesAnyLib) {
          return false;
        }
      }
      if (filters.runners.length > 0 && !filters.runners.includes(g.bazziteConfig.runnerType)) {
        return false;
      }
      if (filters.genres.length > 0 && !g.genres.some((gn) => filters.genres.includes(gn))) {
        return false;
      }
      if (filters.completionStatuses.length > 0 && !filters.completionStatuses.includes(g.completionStatus)) {
        return false;
      }
      if (selectedExplorerValue) {
        switch (explorerField) {
          case "Library": {
            const allCopies = getAllOwnedCopiesForGame(g, games);
            if (!allCopies.some((c) => c.library === selectedExplorerValue)) {
              return false;
            }
            break;
          }
          case "Runner":
            if (g.bazziteConfig.runnerType !== selectedExplorerValue) {
              return false;
            }
            break;
          case "Platform":
            if (!g.platforms.includes(selectedExplorerValue)) {
              return false;
            }
            break;
          case "Genre":
            if (!g.genres.includes(selectedExplorerValue)) {
              return false;
            }
            break;
          case "Developer":
            if (!g.developers.includes(selectedExplorerValue)) {
              return false;
            }
            break;
          case "Publisher":
            if (!g.publishers.includes(selectedExplorerValue)) {
              return false;
            }
            break;
          case "Category":
            if (!g.categories.includes(selectedExplorerValue)) {
              return false;
            }
            break;
          case "Tag":
            if (!g.tags.includes(selectedExplorerValue)) {
              return false;
            }
            break;
          case "CompletionStatus":
            if (g.completionStatus !== selectedExplorerValue) {
              return false;
            }
            break;
          case "Series":
            if (!g.series.includes(selectedExplorerValue)) {
              return false;
            }
            break;
          case "CrossPlayTier":
            if (cpTierLabel !== selectedExplorerValue && cp.tier !== selectedExplorerValue) {
              return false;
            }
            break;
        }
      }
      return true;
    }).sort((a, b) => {
      let cmp = 0;
      switch (sortBy) {
        case "Name":
          cmp = a.name.localeCompare(b.name);
          break;
        case "Playtime":
          cmp = a.playtime - b.playtime;
          break;
        case "LastActivity":
          cmp = (a.lastActivity || "").localeCompare(b.lastActivity || "");
          break;
        case "ReleaseDate":
          cmp = (a.releaseDate || "").localeCompare(b.releaseDate || "");
          break;
        case "CriticScore":
          cmp = (a.criticScore || 0) - (b.criticScore || 0);
          break;
        case "CommunityScore":
          cmp = (a.communityScore || 0) - (b.communityScore || 0);
          break;
        case "UserScore":
          cmp = (a.userScore || 0) - (b.userScore || 0);
          break;
        case "Added":
          cmp = (a.added || "").localeCompare(b.added || "");
          break;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [games, filters, sortBy, sortAsc, explorerField, selectedExplorerValue]);
  const groupedGames = reactExports.useMemo(() => {
    if (groupBy === "None") {
      return [{ groupName: "All Games", items: filteredGames }];
    }
    const map = /* @__PURE__ */ new Map();
    filteredGames.forEach((g) => {
      let keys = [];
      switch (groupBy) {
        case "Library":
          keys = [g.library];
          break;
        case "Runner":
          keys = [g.bazziteConfig.runnerType];
          break;
        case "CompletionStatus":
          keys = [g.completionStatus];
          break;
        case "Platform":
          keys = g.platforms.length ? g.platforms : ["None"];
          break;
        case "Genre":
          keys = g.genres.length ? g.genres : ["None"];
          break;
        case "Category":
          keys = g.categories.length ? g.categories : ["Uncategorized"];
          break;
        case "InstallationStatus":
          keys = [g.isInstalled ? "Installed" : "Not Installed"];
          break;
        case "CrossPlayTier":
          keys = [getCrossPlayTierMeta(resolveGameCrossPlayProfile(g, games).tier).shortLabel];
          break;
      }
      keys.forEach((k) => {
        const list = map.get(k) || [];
        list.push(g);
        map.set(k, list);
      });
    });
    return Array.from(map.entries()).map(([groupName, items]) => ({ groupName, items })).sort((a, b) => a.groupName.localeCompare(b.groupName));
  }, [filteredGames, groupBy, games]);
  const selectedGame = reactExports.useMemo(() => {
    return games.find((g) => g.id === selectedGameId) || filteredGames[0] || games[0] || null;
  }, [games, filteredGames, selectedGameId]);
  const handleApplyPreset = (preset) => {
    setActivePresetId(preset.id);
    setSelectedExplorerValue(null);
    setFilters((prev) => ({
      ...prev,
      isInstalledOnly: preset.settings.isInstalledOnly ?? false,
      isUninstalledOnly: preset.settings.isUninstalledOnly ?? false,
      favoriteOnly: preset.settings.favoriteOnly ?? false,
      multiPlatformOnly: preset.settings.multiPlatformOnly ?? false,
      crossPlayOnly: preset.settings.crossPlayOnly ?? false,
      libraries: preset.settings.libraries ?? [],
      runners: preset.settings.runners ?? [],
      platforms: preset.settings.platforms ?? [],
      genres: preset.settings.genres ?? [],
      completionStatuses: preset.settings.completionStatuses ?? [],
      crossPlayTiers: preset.settings.crossPlayTiers ?? [],
      setupComplexities: preset.settings.setupComplexities ?? []
    }));
    if (preset.grouping) {
      setGroupBy(preset.grouping);
    }
    if (preset.sorting) {
      setSortBy(preset.sorting);
    }
    if (preset.sortAsc !== void 0) {
      setSortAsc(preset.sortAsc);
    }
  };
  const handleClearFilters = () => {
    setActivePresetId("preset-all");
    setSelectedExplorerValue(null);
    setFilters({
      searchQuery: "",
      isInstalledOnly: false,
      isUninstalledOnly: false,
      favoriteOnly: false,
      multiPlatformOnly: false,
      crossPlayOnly: false,
      includeHidden: false,
      libraries: [],
      runners: [],
      platforms: [],
      genres: [],
      completionStatuses: [],
      categories: [],
      crossPlayTiers: [],
      setupComplexities: []
    });
  };
  const handlePlayOrInstall = (game) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    if (game.isInstalled) {
      if (game.androidPackageName && isNativeAndroidRuntime()) {
        launchAndroidApp(game.androidPackageName).catch(() => {
        });
      } else if (isRealLinuxHost) {
        const cmd = buildBazziteLaunchCommand(game);
        fetch("/api/host-launch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ command: cmd })
        }).catch(() => {
        });
      }
      setGames(
        (prev) => prev.map((g) => g.id === game.id ? { ...g, isLaunching: true } : g)
      );
      setTimeout(() => {
        const today = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
        setGames(
          (prev) => prev.map(
            (g) => g.id === game.id ? {
              ...g,
              isLaunching: false,
              playCount: g.playCount + 1,
              playtime: g.playtime + 3600,
              lastActivity: today,
              lastModifiedAt: nowIso,
              completionStatus: g.completionStatus === "Not Played" || g.completionStatus === "Plan to Play" ? "Playing" : g.completionStatus
            } : g
          )
        );
      }, 2400);
    } else {
      setGames(
        (prev) => prev.map((g) => g.id === game.id ? { ...g, isInstalling: true } : g)
      );
      setTimeout(() => {
        setGames(
          (prev) => prev.map(
            (g) => g.id === game.id ? {
              ...g,
              isInstalling: false,
              isInstalled: true,
              installDirectory: `/var/home/bazzite/Games/${g.library.replace(/\s+/g, "")}/${g.name.replace(/[^a-zA-Z0-9 ]/g, "")}`
            } : g
          )
        );
      }, 1500);
    }
  };
  const handleQuickToggleBazziteFlag = (game, flag) => {
    setGames(
      (prev) => prev.map((g) => {
        if (g.id !== game.id) {
          return g;
        }
        const cfg = g.bazziteConfig;
        if (flag === "gamescope") {
          return {
            ...g,
            bazziteConfig: {
              ...cfg,
              gamescope: { ...cfg.gamescope, enabled: !cfg.gamescope.enabled }
            }
          };
        }
        if (flag === "hdr") {
          return {
            ...g,
            bazziteConfig: {
              ...cfg,
              gamescope: {
                ...cfg.gamescope,
                enabled: true,
                hdrEnabled: !cfg.gamescope.hdrEnabled
              }
            }
          };
        }
        if (flag === "mangohud") {
          return {
            ...g,
            bazziteConfig: {
              ...cfg,
              performance: {
                ...cfg.performance,
                mangohudEnabled: !cfg.performance.mangohudEnabled
              }
            }
          };
        }
        return {
          ...g,
          bazziteConfig: {
            ...cfg,
            performance: {
              ...cfg.performance,
              gamemodeEnabled: !cfg.performance.gamemodeEnabled
            }
          }
        };
      })
    );
  };
  const handleToggleFavorite = (gameId) => {
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
    setGames(
      (prev) => prev.map(
        (g) => g.id === gameId ? { ...g, favorite: !g.favorite, lastModifiedAt: nowIso } : g
      )
    );
  };
  const handleSaveGame = (updatedGame) => {
    const stamped = { ...updatedGame, lastModifiedAt: (/* @__PURE__ */ new Date()).toISOString() };
    setGames((prev) => {
      const exists = prev.some((g) => g.id === stamped.id);
      if (exists) {
        return prev.map((g) => g.id === stamped.id ? stamped : g);
      }
      return [stamped, ...prev];
    });
    setSelectedGameId(stamped.id);
    setEditingGame(void 0);
  };
  const handleDeleteGame = (gameId) => {
    setGames((prev) => {
      const next = prev.filter((g) => g.id !== gameId);
      if (selectedGameId === gameId && next.length > 0) {
        setSelectedGameId(next[0].id);
      }
      return next;
    });
  };
  const handleImportStorefrontGames = (newGames, sourceLabel) => {
    if (!Array.isArray(newGames) || newGames.length === 0) return;
    setGames((prev) => {
      const existingIds = new Set(prev.map((g) => g.id));
      const existingNamesAndLibs = new Set(
        prev.map((g) => `${(g.name || "").toLowerCase().trim()}::${g.library}`)
      );
      const uniqueAdded = newGames
        .filter((g) => !existingIds.has(g.id) && !existingNamesAndLibs.has(`${(g.name || "").toLowerCase().trim()}::${g.library}`))
        .map((g) => sanitizeGameArtwork(g));
      if (uniqueAdded.length > 0) {
        setSelectedGameId(uniqueAdded[0].id);
      }
      return [...uniqueAdded, ...prev];
    });
    pushNotification(`Imported ${newGames.length} title(s) from ${sourceLabel}.`, "Info");
  };
  const handleRefreshAllArtwork = async () => {
    let updatedCount = 0;
    const snapshot = [...games];
    for (const game of snapshot) {
      const sanitized = sanitizeGameArtwork(game);
      const online = await fetchRealGameArtworkOnline(game.name, {
        isAndroid: game.library === "Android" || Boolean(game.androidPackageName)
      });
      if (online.coverImage || sanitized.coverImage !== game.coverImage) {
        updatedCount += 1;
        setGames((prev) =>
          prev.map((g) =>
            g.id === game.id
              ? {
                  ...g,
                  coverImage: online.coverImage || sanitized.coverImage,
                  backgroundImage: online.backgroundImage || sanitized.backgroundImage,
                  icon: online.icon || sanitized.icon
                }
              : g
          )
        );
      }
    }
    pushNotification(
      updatedCount > 0
        ? `Resolved & updated official boxart for ${updatedCount} game(s) in your library.`
        : "All library covers are already clean and up to date.",
      "Info"
    );
  };
  const handleUpdateLibrary = () => {
    setMainMenuOpen(false);
    setStorefrontModalOpen(true);
    fetch("/api/host-library").then((res) => res.ok ? res.json() : null).then((data) => {
      if (data && data.isRealLinuxHost && Array.isArray(data.games)) {
        setIsRealLinuxHost(true);
        setGames((prev) => {
          const map = /* @__PURE__ */ new Map();
          prev.forEach((g) => map.set(g.id, sanitizeGameArtwork(g)));
          data.games.forEach((g) => {
            if (!map.has(g.id)) {
              map.set(g.id, sanitizeGameArtwork(g));
            }
          });
          return Array.from(map.values());
        });
      }
    }).catch(() => {
    });
  };
  const handleOpenRandomGame = () => {
    const pool = filteredGames.length > 0 ? filteredGames : games;
    if (pool.length === 0) {
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setRandomGameCandidate(pick);
  };
  const toggleArrayFilter = (arr, item) => arr.includes(item) ? arr.filter((x) => x !== item) : [...arr, item];
  if (shellExperience !== "desktop") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        AndroidExperienceShell,
        {
          shellExperience,
          onChangeShellExperience: setShellExperience,
          androidUiStyle,
          onChangeAndroidUiStyle: setAndroidUiStyle,
          appearanceMode,
          onChangeAppearanceMode: setAppearanceMode,
          themeAdaptationMode,
          onChangeThemeAdaptationMode: setThemeAdaptationMode,
          enforceContrastGuard,
          onChangeEnforceContrastGuard: setEnforceContrastGuard,
          activeThemeId: (activeThemeAddon == null ? void 0 : activeThemeAddon.id) || null,
          activeThemePalette,
          onSelectThemeAddon: handleSelectThemeAddon,
          onUploadCustomPthmOrPext: handleUploadCustomPthmOrPext,
          games,
          addons,
          emulators,
          onToggleAddonEnabled: handleToggleAddon,
          onLaunchGame: handlePlayOrInstall,
          onToggleFavorite: handleToggleFavorite,
          onUpdateCompletionStatus: handleUpdateCompletionStatus,
          onEditGame: (g) => setEditingGame(g),
          onAddGame: () => setEditingGame(null),
          onDeleteGame: handleDeleteGame,
          onUpdateLibrary: handleUpdateLibrary,
          onOpenEmulatorsModal: () => setAddonsModalMode("Emulators"),
          onOpenExportModal: () => setExportModalOpen(true),
          showCrossPlayLabels,
          onToggleShowCrossPlayLabels: () => setShowCrossPlayLabels((prev) => !prev),
          onUpdateGameCrossPlay: (gameId, profile) => {
            setGames((prev) => prev.map((g) => g.id === gameId ? { ...g, crossPlayProfile: profile } : g));
          },
          onOpenNintendoImporter: (prefill) => {
            setNintendoPrefillText(prefill);
            setNintendoModalOpen(true);
          },
          onImportOcrGames: handleImportOcrGames,
          onImportAndroidApps: handleImportAndroidApps,
          pendingSharePayload,
          onClearPendingShare: () => setPendingSharePayload(null),
          syncPolicy,
          onUpdateSyncPolicy: setSyncPolicy,
          onApplySyncedState: handleApplySyncedState,
          nextcloudConfig,
          onUpdateNextcloudConfig: setNextcloudConfig,
          linuxPeerUrl,
          onUpdateLinuxPeerUrl: setLinuxPeerUrl,
          onNotify: pushNotification
        }
      ),
      editingGame !== void 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
        GameEditModal,
        {
          game: editingGame,
          onSave: handleSaveGame,
          onClose: () => setEditingGame(void 0)
        }
      ),
      addonsModalMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
        AddonsEmulatorsModal,
        {
          mode: addonsModalMode,
          addons,
          emulators,
          onToggleAddon: handleToggleAddon,
          onInstallPextAddon: handleUploadCustomPthmOrPext,
          onUpdateAddonXaml: (id, constantsXaml, themePalette) => setAddons(
            (prev) => prev.map((a) => {
              if (a.id === id) {
                return { ...a, constantsXaml, themePalette, enabled: true };
              }
              if (a.packageFormat === ".pthm") {
                return { ...a, enabled: false };
              }
              return a;
            })
          ),
          onAddEmulator: (emu) => setEmulators((prev) => [...prev, emu]),
          onImportEmulatedGame: (game) => {
            setGames((prev) => [game, ...prev]);
            setSelectedGameId(game.id);
          },
          onClose: () => setAddonsModalMode(null)
        }
      ),
      exportModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
        LibraryDataExportModal,
        {
          games,
          onClose: () => setExportModalOpen(false),
          onSelectGame: (id) => setSelectedGameId(id)
        }
      ),
      nintendoModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
        NintendoImportModal,
        {
          existingGames: games,
          initialEmailText: nintendoPrefillText,
          onClose: () => {
            setNintendoModalOpen(false);
            setNintendoPrefillText(void 0);
          },
          onImportNintendoGames: handleImportNintendoGames
        }
      ),
      storefrontModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
        StorefrontConnectModal,
        {
          existingGames: games,
          onImportGames: handleImportStorefrontGames,
          onScanAndroidDevice: async () => {
            const apps = await scanAndroidDeviceApps();
            handleImportAndroidApps(apps);
          },
          onRefreshAllArtwork: handleRefreshAllArtwork,
          onClose: () => setStorefrontModalOpen(false)
        }
      )
    ] });
  }
  if (mainSection === "FullScreen") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
      activeThemeCss && /* @__PURE__ */ jsxRuntimeExports.jsx("style", { children: activeThemeCss }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FullscreenModeView,
        {
          games: filteredGames,
          presets,
          activePresetId,
          onApplyPreset: handleApplyPreset,
          onPlayOrInstall: handlePlayOrInstall,
          onExitFullscreen: () => setMainSection("Library")
        }
      )
    ] });
  }
  const renderBazziteLaunchAndOwnershipSection = (game) => {
    var _a, _b, _c, _d;
    const allCopies = getAllOwnedCopiesForGame(game, games);
    const launchCmd = buildBazziteLaunchCommand(game);
    const bcfg = game.bazziteConfig;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 mb-5", children: [
      game.isLaunching && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#78ffa0] bg-[#0a0e1e] p-3 flex flex-wrap items-center justify-between gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 text-xs", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { className: "h-4 w-4 text-[#78ffa0]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-[#78ffa0]", children: [
            "Gamescope Wayland Session Active (",
            bcfg.runnerType,
            " · ",
            bcfg.protonVersion,
            ")"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-4 font-mono text-xs tabular-nums text-[#f2f2f2]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#78ffa0]", children: [
            "FPS: ",
            bcfg.gamescope.fpsLimit || 60
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Frame: 16.6ms (DXVK/VKD3D)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#55CDFF]", children: [
            "FSR: ",
            bcfg.gamescope.internalHeight,
            "p → ",
            bcfg.gamescope.outputHeight,
            "p"
          ] }),
          bcfg.controller.deckyTdpLimitWatts && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#fffca1]", children: [
              "TDP: ",
              bcfg.controller.deckyTdpLimitWatts,
              "W"
            ] })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "h-4 w-4 text-[#55CDFF] shrink-0" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: allCopies.length > 1 ? `Owned on ${allCopies.length} Platforms:` : "Platform Ownership:" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap items-center gap-1.5 font-medium text-[#f2f2f2]", children: allCopies.map((copy, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(React.Fragment, { children: [
            idx > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#55CDFF]", children: "·" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "span",
              {
                className: copy.isInstalled ? "text-[#78ffa0]" : "text-[#f2f2f2]",
                children: [
                  copy.library,
                  " (",
                  copy.platform,
                  copy.isInstalled ? " — Installed" : "",
                  ")"
                ]
              }
            )
          ] }, `${copy.library}-${idx}`)) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: () => setExportModalOpen(true),
            className: "text-[#55CDFF] hover:underline whitespace-nowrap shrink-0",
            children: "View Multi-Platform Matrix & Export"
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225]/90 p-3.5 space-y-2.5 text-xs", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { className: "h-4 w-4 text-[#55CDFF]" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#f2f2f2]", children: "Bazzite Launch Pipeline" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "·" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#55CDFF] font-medium", children: bcfg.runnerType }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "·" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: bcfg.protonVersion }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "·" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#78ffa0]", children: [
              "ProtonDB: ",
              bcfg.controller.protonDbTier
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "·" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
              "Steam Input: ",
              bcfg.controller.steamInputProfile
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => handleQuickToggleBazziteFlag(game, "gamescope"),
                className: `px-2 py-0.5 border transition-colors whitespace-nowrap shrink-0 ${bcfg.gamescope.enabled ? "border-[#55CDFF] bg-[#2C3A67] text-white" : "border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3]"}`,
                children: [
                  "Gamescope (",
                  bcfg.gamescope.upscaler.toUpperCase(),
                  ")"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => handleQuickToggleBazziteFlag(game, "hdr"),
                className: `px-2 py-0.5 border transition-colors whitespace-nowrap shrink-0 ${bcfg.gamescope.hdrEnabled ? "border-[#55CDFF] bg-[#2C3A67] text-white" : "border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3]"}`,
                children: "HDR10"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => handleQuickToggleBazziteFlag(game, "mangohud"),
                className: `px-2 py-0.5 border transition-colors whitespace-nowrap shrink-0 ${bcfg.performance.mangohudEnabled ? "border-[#55CDFF] bg-[#2C3A67] text-white" : "border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3]"}`,
                children: "MangoHud"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => handleQuickToggleBazziteFlag(game, "gamemode"),
                className: `px-2 py-0.5 border transition-colors whitespace-nowrap shrink-0 ${bcfg.performance.gamemodeEnabled ? "border-[#55CDFF] bg-[#2C3A67] text-white" : "border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3]"}`,
                children: "GameMode"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 border border-[#2C3A67] bg-[#0a0e1e] px-2.5 py-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono text-[11px] text-[#78ffa0] truncate", children: launchCmd }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => {
                  navigator.clipboard.writeText(launchCmd);
                  setCommandCopiedId(game.id);
                  setTimeout(() => setCommandCopiedId(null), 2e3);
                },
                className: "flex items-center gap-1 text-[#55CDFF] hover:text-white",
                title: "Copy Bazzite launch command",
                children: commandCopiedId === game.id ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-3.5 w-3.5 text-[#78ffa0]" }),
                  " Copied"
                ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3.5 w-3.5" }),
                  " Copy Command"
                ] })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#2C3A67]", children: "|" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => setSteamExportGame(game),
                className: "flex items-center gap-1 text-[#55CDFF] hover:text-white",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode, { className: "h-3.5 w-3.5" }),
                  " Export to Steam Gaming Mode"
                ]
              }
            )
          ] })
        ] })
      ] }),
      (isHltbEnabled || isSuccessStoryEnabled || isLudusaviEnabled) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3 text-xs", children: [
        isHltbEnabled && ((_a = game.addonData) == null ? void 0 : _a.hltbMainHours) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/60 p-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5 font-semibold text-[#55CDFF]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-3.5 w-3.5" }),
              " HowLongToBeat (.pext)"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] tabular-nums", children: [
              "Main: ",
              game.addonData.hltbMainHours,
              "h · 100%: ",
              game.addonData.hltbCompletionistHours,
              "h"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5 w-full bg-[#0a0e1e] overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "h-full bg-[#55CDFF]",
              style: {
                width: `${Math.min(
                  100,
                  Math.round(
                    game.playtime / 3600 / (game.addonData.hltbMainHours || 20) * 100
                  )
                )}%`
              }
            }
          ) })
        ] }),
        isSuccessStoryEnabled && ((_b = game.addonData) == null ? void 0 : _b.achievementsTotal) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/60 p-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5 font-semibold text-[#78ffa0]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Trophy, { className: "h-3.5 w-3.5" }),
              " SuccessStory (.pext)"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#f2f2f2] tabular-nums", children: [
              game.addonData.achievementsUnlocked,
              " / ",
              game.addonData.achievementsTotal,
              " (",
              Math.round(
                (game.addonData.achievementsUnlocked || 0) / game.addonData.achievementsTotal * 100
              ),
              "%)"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5 w-full bg-[#0a0e1e] overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "h-full bg-[#78ffa0]",
              style: {
                width: `${Math.round(
                  (game.addonData.achievementsUnlocked || 0) / game.addonData.achievementsTotal * 100
                )}%`
              }
            }
          ) })
        ] }),
        isLudusaviEnabled && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/60 p-2.5 flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "Ludusavi Save Backup (.pext)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] text-[#a3a3a3]", children: ((_c = game.addonData) == null ? void 0 : _c.ludusaviBackedUp) ? "Prefix & Linux saves backed up" : "Ready to snapshot Proton/Linux saves" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              onClick: () => {
                setGames(
                  (prev) => prev.map(
                    (g) => g.id === game.id ? {
                      ...g,
                      addonData: { ...g.addonData, ludusaviBackedUp: true }
                    } : g
                  )
                );
                setNotifications((prev) => [
                  {
                    id: `notif-ludusavi-${Date.now()}`,
                    text: `Ludusavi (.pext via pwsh-linux): Backed up save data for "${game.name}".`,
                    type: "Info",
                    timestamp: "Just now"
                  },
                  ...prev
                ]);
              },
              className: "border border-[#78ffa0]/70 bg-[#0a0e1e] px-2.5 py-1 text-[11px] font-semibold text-[#78ffa0] hover:bg-[#2C3A67] whitespace-nowrap shrink-0",
              children: ((_d = game.addonData) == null ? void 0 : _d.ludusaviBackedUp) ? "Verified ✓" : "Backup Now"
            }
          )
        ] })
      ] })
    ] });
  };
  const renderGameOverview = (game, compact = false) => {
    if (!game) {
      return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 flex items-center justify-center p-8 text-sm text-[#a3a3a3]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "max-w-lg border border-[#3e6184] bg-[#151e3d]/90 p-6 space-y-4 text-center", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-base font-bold text-[#f2f2f2]", children: games.length === 0 ? `Your Library Is Empty${isRealLinuxHost ? ` (${hostHostname})` : ""}` : "No Games Match Current Filter" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#a3a3a3] leading-relaxed", children: games.length === 0 ? "Scan your installed storefronts (Steam, Epic, GOG, itch.io, Heroic, Lutris, Flatpak, EmuDeck), add a game manually, import emulated ROMs, or sync from backup." : "Clear your active filters or search query to view your games." }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-center gap-2.5 pt-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              onClick: handleUpdateLibrary,
              className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Scan Storefronts" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              onClick: () => setEditingGame(null),
              className: "flex items-center gap-1.5 border border-[#78ffa0] bg-[#0a0e1e] px-3.5 py-1.5 text-xs font-semibold text-[#78ffa0] hover:bg-[#2C3A67]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Add Game Manually" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              onClick: () => setAddonsModalMode("Emulators"),
              className: "flex items-center gap-1.5 border border-[#55CDFF]/70 bg-[#0a0e1e] px-3.5 py-1.5 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Cpu, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Import Emulated ROMs" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              onClick: () => setBackupModalOpen(true),
              className: "flex items-center gap-1.5 border border-[#55CDFF]/70 bg-[#0a0e1e] px-3.5 py-1.5 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Cloud, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Restore / Sync Library" })
              ]
            }
          )
        ] })
      ] }) });
    }
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1 overflow-y-auto", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative h-64 md:h-72 w-full overflow-hidden select-none pointer-events-none", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src: game.backgroundImage || generateCleanGameHeroDataUri(game.name, game.library),
            alt: game.name,
            referrerPolicy: "no-referrer",
            onError: (e) => {
              e.target.src = generateCleanGameHeroDataUri(game.name, game.library);
            },
            className: "w-full h-full object-cover object-top opacity-65"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-gradient-to-b from-transparent via-[#0D1225]/65 to-[#0D1225]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-gradient-to-r from-[#0D1225] via-transparent to-[#0D1225]" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `relative z-10 -mt-32 px-6 pb-8 ${compact ? "max-w-full" : "max-w-5xl mx-auto"}`, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col md:flex-row items-start md:items-end justify-between gap-5 pb-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3 flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "img",
                {
                  src: game.icon || generateCleanGameCoverDataUri(game.name, game.library),
                  alt: "",
                  referrerPolicy: "no-referrer",
                  onError: (e) => {
                    e.target.src = generateCleanGameCoverDataUri(game.name, game.library);
                  },
                  className: "h-10 w-10 object-contain drop-shadow"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "h1",
                {
                  className: "text-2xl md:text-[28px] font-bold text-[#f2f2f2] drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] leading-tight",
                  style: { textWrap: "balance" },
                  children: game.name
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2.5 pt-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => handlePlayOrInstall(game),
                  className: "w-36 h-10 flex items-center justify-center gap-2 border border-[#55CDFF] bg-[#2C3A67] hover:bg-[#247BA0] text-white font-semibold text-sm shadow transition-colors whitespace-nowrap shrink-0",
                  children: game.isInstalled ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "h-4 w-4 fill-current" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: game.isLaunching ? "Running..." : "Play" })
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-4 w-4" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: game.isInstalling ? "Installing..." : "Install" })
                  ] })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => setEditingGame(game),
                  className: "h-10 px-4 flex items-center gap-1.5 border border-[#5555CDFF] bg-[#0a0e1e] hover:bg-[#2C3A67] text-xs text-[#f2f2f2] transition-colors whitespace-nowrap shrink-0",
                  title: "Edit Game & Bazzite Runner (F3)",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(PenLine, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Edit / Bazzite Runner" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => handleToggleFavorite(game.id),
                  className: `h-10 px-3.5 flex items-center gap-1.5 border text-xs transition-colors whitespace-nowrap shrink-0 ${game.favorite ? "border-[#fffca1] bg-[#2C3A67]/60 text-[#fffca1]" : "border-[#5555CDFF] bg-[#0a0e1e] text-[#a3a3a3] hover:text-white"}`,
                  title: "Toggle Favorite",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: `h-3.5 w-3.5 ${game.favorite ? "fill-current" : ""}` }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: game.favorite ? "Favorited" : "Favorite" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => handleDeleteGame(game.id),
                  className: "h-10 px-3 flex items-center border border-[#5555CDFF] bg-[#0a0e1e] hover:border-[#ff6b6b] text-xs text-[#a3a3a3] hover:text-[#ff6b6b] transition-colors",
                  title: "Remove Game",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-3.5 w-3.5" })
                }
              )
            ] })
          ] }),
          !compact && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "shrink-0 w-36 md:w-44 border border-[#3355CDFF] bg-[#151e3d] shadow-2xl overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: game.coverImage || generateCleanGameCoverDataUri(game.name, game.library),
              alt: game.name,
              referrerPolicy: "no-referrer",
              onError: (e) => {
                e.target.src = generateCleanGameCoverDataUri(game.name, game.library);
              },
              className: "w-full h-56 object-cover"
            }
          ) })
        ] }),
        renderBazziteLaunchAndOwnershipSection(game),
        showCrossPlayLabels && /* @__PURE__ */ jsxRuntimeExports.jsx(
          CrossPlayInspectorSection,
          {
            game,
            allGames: games,
            compact,
            onOpenCrossPlayHub: () => setMainSection("CrossPlayHub"),
            onUpdateGameCrossPlay: (gameId, profile) => {
              setGames((prev) => prev.map((g) => g.id === gameId ? { ...g, crossPlayProfile: profile } : g));
              pushNotification(`Synchronized live PCGamingWiki Cross-Play profile for "${game.name}".`, "Update");
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `grid grid-cols-1 ${compact ? " gap-4" : "md:grid-cols-12 gap-6"}`, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: compact ? "" : "md:col-span-5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#f2f2f2] pb-1 border-b border-[#662C3A67] mb-2.5", children: "Game Details" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-[125px_1fr] gap-y-1.5 gap-x-2 text-xs", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Time Played" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#f2f2f2] tabular-nums", children: formatPlaytime(game.playtime) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Last Played" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#f2f2f2] tabular-nums", children: formatLastActivity(game.lastActivity) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Play Count" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#f2f2f2] tabular-nums", children: game.playCount }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Completion Status" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => {
                    setExplorerField("CompletionStatus");
                    setSelectedExplorerValue(game.completionStatus);
                  },
                  className: "text-[#55CDFF] hover:underline text-left",
                  children: game.completionStatus
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Source Library" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => {
                    setExplorerField("Library");
                    setSelectedExplorerValue(game.library);
                  },
                  className: "text-[#55CDFF] hover:underline text-left",
                  children: game.library
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Bazzite Runner" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => {
                    setExplorerField("Runner");
                    setSelectedExplorerValue(game.bazziteConfig.runnerType);
                  },
                  className: "text-[#55CDFF] hover:underline text-left",
                  children: [
                    game.bazziteConfig.runnerType,
                    " (",
                    game.bazziteConfig.protonVersion,
                    ")"
                  ]
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Platform" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: game.platforms.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => {
                    setExplorerField("Platform");
                    setSelectedExplorerValue(p);
                  },
                  className: "text-[#55CDFF] hover:underline text-left",
                  children: p
                },
                p
              )) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Genre" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: game.genres.map((gn, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => {
                    setExplorerField("Genre");
                    setSelectedExplorerValue(gn);
                  },
                  className: "text-[#55CDFF] hover:underline text-left",
                  children: [
                    gn,
                    i < game.genres.length - 1 ? "," : ""
                  ]
                },
                gn
              )) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Developer" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: game.developers.map((dev, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => {
                    setExplorerField("Developer");
                    setSelectedExplorerValue(dev);
                  },
                  className: "text-[#55CDFF] hover:underline text-left",
                  children: [
                    dev,
                    i < game.developers.length - 1 ? "," : ""
                  ]
                },
                dev
              )) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Publisher" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: game.publishers.map((pub, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => {
                    setExplorerField("Publisher");
                    setSelectedExplorerValue(pub);
                  },
                  className: "text-[#55CDFF] hover:underline text-left",
                  children: [
                    pub,
                    i < game.publishers.length - 1 ? "," : ""
                  ]
                },
                pub
              )) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Release Date" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#f2f2f2] tabular-nums", children: game.releaseDate || "Unknown" }),
              game.categories.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Categories" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: game.categories.map((cat, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => {
                      setExplorerField("Category");
                      setSelectedExplorerValue(cat);
                    },
                    className: "text-[#55CDFF] hover:underline text-left",
                    children: [
                      cat,
                      i < game.categories.length - 1 ? "," : ""
                    ]
                  },
                  cat
                )) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Install Size" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#f2f2f2] tabular-nums", children: formatBytes(game.installSizeBytes) }),
              game.installDirectory && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Install Directory" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#55CDFF] font-mono text-[11px] truncate", title: game.installDirectory, children: game.installDirectory })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Critic Score" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `font-bold tabular-nums ${getScoreColorClass(game.criticScore)}`, children: game.criticScore ?? "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Community Score" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `font-bold tabular-nums ${getScoreColorClass(game.communityScore)}`, children: game.communityScore ?? "—" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "User Score" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `font-bold tabular-nums ${getScoreColorClass(game.userScore)}`, children: game.userScore ?? "—" }),
              game.links.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Links" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: game.links.map((lnk, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: lnk.url || "#",
                    target: "_blank",
                    rel: "noreferrer",
                    className: "inline-flex items-center gap-1 text-[#55CDFF] hover:underline",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: lnk.name }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "h-3 w-3" })
                    ]
                  },
                  idx
                )) })
              ] })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `${compact ? "" : "md:col-span-7"} space-y-4`, children: [
            game.notes && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#f2f2f2] pb-1 border-b border-[#662C3A67] mb-2", children: "Notes" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-[#f2f2f2]/90 bg-[#151e3d]/50 border border-[#2C3A67] p-2.5 leading-relaxed", children: game.notes })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#f2f2f2] pb-1 border-b border-[#662C3A67] mb-2", children: "Description" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "text-sm text-[#f2f2f2]/90 leading-relaxed space-y-2.5",
                  dangerouslySetInnerHTML: { __html: game.description }
                }
              )
            ] })
          ] })
        ] })
      ] })
    ] });
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: `flex h-screen w-screen overflow-hidden ${resolvedAppearance === "amoled" ? "bg-black text-[#f2f2f2]" : resolvedAppearance === "light" ? "bg-[#e8edf5] text-[#f2f2f2]" : "bg-gradient-to-b from-[#202b4d] via-[#0D1225] to-[#0D1225] text-[#f2f2f2]"}`,
      children: [
        activeThemeCss && /* @__PURE__ */ jsxRuntimeExports.jsx("style", { children: activeThemeCss }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("aside", { className: "w-12 shrink-0 border-r border-[#662C3A67] bg-[#0D1225]/90 flex flex-col items-center py-2.5 justify-between z-30", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setMainSection("Library"),
                className: `p-2 transition-colors ${mainSection === "Library" ? "bg-[#2C3A67] text-[#55CDFF]" : "text-[#a3a3a3] hover:text-[#55CDFF]"}`,
                title: "Library View",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setMainSection("CrossPlayHub"),
                className: `p-2 transition-colors ${mainSection === "CrossPlayHub" ? "bg-[#2C3A67] text-[#78ffa0]" : "text-[#a3a3a3] hover:text-[#78ffa0]"}`,
                title: "Cross-Play & Storefront Compatibility Hub (Steam vs. Xbox Play Anywhere, Beta Branches & Pools)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setMainSection("Statistics"),
                className: `p-2 transition-colors ${mainSection === "Statistics" ? "bg-[#2C3A67] text-[#55CDFF]" : "text-[#a3a3a3] hover:text-[#55CDFF]"}`,
                title: "Library Statistics",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChartColumn, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setBackupModalOpen(true),
                className: "p-2 text-[#a3a3a3] hover:text-[#55CDFF] transition-colors",
                title: "Backup, Restore & Cross-Device Sync (Google Drive, Nextcloud, Android / Linux LAN)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cloud, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setOcrModalOpen(true),
                className: "p-2 text-[#a3a3a3] hover:text-[#78ffa0] transition-colors",
                title: "Camera OCR Game Scanner (Console eShop Lists & Physical Box/Spine)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setExportModalOpen(true),
                className: "p-2 text-[#a3a3a3] hover:text-[#78ffa0] transition-colors",
                title: "Download Complete Library Data & Multi-Platform Matrix",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setAddonsModalMode("Addons"),
                className: "p-2 text-[#a3a3a3] hover:text-[#55CDFF] transition-colors",
                title: "Playnite Add-ons (.pext / .pthm) & Bazzite Plugins (F9)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Puzzle, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setAddonsModalMode("Emulators"),
                className: "p-2 text-[#a3a3a3] hover:text-[#55CDFF] transition-colors",
                title: "Configure EmuDeck & Linux Emulators (Ctrl+T)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cpu, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setFlatpakModalOpen(true),
                className: "p-2 text-[#a3a3a3] hover:text-[#55CDFF] transition-colors",
                title: "Install as Bazzite Desktop Flatpak (link.playnite.PlayniteBazzite)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Package, { className: "h-5 w-5" })
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setShellExperience("android-phone"),
                className: "p-2 text-[#a3a3a3] hover:text-[#78ffa0] transition-colors",
                title: "Switch to Android Phone Edition UI",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setShellExperience("android-tablet"),
                className: "p-2 text-[#a3a3a3] hover:text-[#55CDFF] transition-colors",
                title: "Switch to Android Tablet / Foldable Edition UI",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Tablet, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setEditingGame(null),
                className: "p-2 text-[#a3a3a3] hover:text-[#78ffa0] transition-colors",
                title: "Add Game Manually (Insert)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-5 w-5" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setMainSection("FullScreen"),
                className: "p-2 text-[#a3a3a3] hover:text-[#55CDFF] transition-colors",
                title: "Switch to Gamescope Handheld Fullscreen Mode (F11)",
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "h-5 w-5" })
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex flex-col min-w-0 overflow-hidden relative", children: [
          mainSection === "Statistics" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            StatisticsView,
            {
              games,
              onNavigateBack: () => setMainSection("Library"),
              onSelectGame: (id) => setSelectedGameId(id)
            }
          ) : mainSection === "CrossPlayHub" ? /* @__PURE__ */ jsxRuntimeExports.jsx(
            CrossPlayHubView,
            {
              games,
              onNavigateBack: () => setMainSection("Library"),
              onSelectGame: (id) => setSelectedGameId(id),
              onPlayOrInstall: handlePlayOrInstall,
              onOpenExportModal: () => setExportModalOpen(true),
              onUpdateGameCrossPlay: (gameId, profile) => {
                setGames((prev) => prev.map((g) => g.id === gameId ? { ...g, crossPlayProfile: profile } : g));
              }
            }
          ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "h-[52px] shrink-0 border-b border-[#662C3A67] bg-[#0D1225]/85 px-3 flex items-center justify-between gap-2 z-20", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setMainMenuOpen(!mainMenuOpen),
                      className: "flex items-center gap-1.5 px-2 py-1 hover:bg-[#2C3A67]/60 transition-colors",
                      title: "Playnite Main Menu",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: "/assets/applogo.png", alt: "Playnite", className: "h-7 w-7" })
                    }
                  ),
                  mainMenuOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute left-0 top-10 w-72 border border-[#3e6184] bg-[#1f2847] shadow-2xl py-1.5 text-xs z-50", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: handleUpdateLibrary,
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Update Bazzite Libraries (F5)" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setEditingGame(null);
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Add Game..." })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setNintendoModalOpen(true);
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left font-semibold text-[#ff6b6b]",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Import Nintendo Digital Library (Wii/DSi → Switch 2)..." })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setExportModalOpen(true);
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left font-semibold text-[#78ffa0]",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Download Complete Library & Platform Matrix..." })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setBackupModalOpen(true);
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left font-semibold text-[#55CDFF]",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Cloud, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Backup, Restore & Cross-Device Sync..." })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setOcrModalOpen(true);
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left font-semibold text-[#78ffa0]",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Camera OCR Game Scanner (Screen / Box)..." })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setFlatpakModalOpen(true);
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left font-semibold text-[#55CDFF]",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Package, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Install Bazzite Desktop Flatpak (.flatpak)..." })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "my-1 border-t border-[#3e6184]/60" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setAddonsModalMode("Addons");
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Puzzle, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Playnite Add-ons (.pext / .pthm) & Bazzite Sources" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setAddonsModalMode("Emulators");
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Cpu, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Configure EmuDeck & Linux Emulators (Ctrl+T)" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setMainSection("Statistics");
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(ChartColumn, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Library Statistics" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "my-1 border-t border-[#3e6184]/60" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setShellExperience("android-phone");
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left text-[#78ffa0] font-semibold",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Switch to Android Phone Edition UI" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setShellExperience("android-tablet");
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left text-[#55CDFF] font-semibold",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Tablet, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Switch to Android Tablet / Foldable UI" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          setMainMenuOpen(false);
                          setMainSection("FullScreen");
                        },
                        className: "w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-[#247BA0] text-left text-[#55CDFF] font-semibold",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "h-3.5 w-3.5" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Switch to Gamescope Handheld Mode (F11)" })
                        ]
                      }
                    )
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-52 md:w-64", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "h-3.5 w-3.5 text-[#a3a3a3] absolute left-2.5 top-1/2 -translate-y-1/2" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      type: "text",
                      value: filters.searchQuery,
                      onChange: (e) => setFilters({ ...filters, searchQuery: e.target.value }),
                      placeholder: "Search games, itch.io, Epic, Proton...",
                      className: "w-full border border-[#5555CDFF]/60 bg-[#0a0e1e] pl-8 pr-6 py-1 text-xs text-[#f2f2f2] placeholder-[#a3a3a3] focus:border-[#55CDFF] focus:outline-none"
                    }
                  ),
                  filters.searchQuery && /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setFilters({ ...filters, searchQuery: "" }),
                      className: "absolute right-2 top-1/2 -translate-y-1/2 text-[#a3a3a3] hover:text-white",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-3 w-3" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center border border-[#2C3A67] bg-[#0a0e1e]", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setActiveView("Details"),
                      className: `p-1.5 transition-colors ${activeView === "Details" ? "bg-[#2C3A67] text-[#55CDFF]" : "text-[#a3a3a3] hover:text-white"}`,
                      title: "Details View",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(LayoutList, { className: "h-4 w-4" })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setActiveView("Grid"),
                      className: `p-1.5 transition-colors ${activeView === "Grid" ? "bg-[#2C3A67] text-[#55CDFF]" : "text-[#a3a3a3] hover:text-white"}`,
                      title: "Grid View",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(LayoutGrid, { className: "h-4 w-4" })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setActiveView("List"),
                      className: `p-1.5 transition-colors ${activeView === "List" ? "bg-[#2C3A67] text-[#55CDFF]" : "text-[#a3a3a3] hover:text-white"}`,
                      title: "List View",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Table2, { className: "h-4 w-4" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hidden lg:flex items-center gap-1 border border-[#2C3A67] bg-[#0a0e1e] px-2 py-1 text-xs", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(FolderTree, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "select",
                    {
                      value: groupBy,
                      onChange: (e) => setGroupBy(e.target.value),
                      className: "bg-transparent text-[#f2f2f2] focus:outline-none text-xs",
                      title: "Grouping Settings",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "None", className: "bg-[#0D1225]", children: "Don't Group" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "CrossPlayTier", className: "bg-[#0D1225]", children: "Group by Cross-Play Tier" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Library", className: "bg-[#0D1225]", children: "Group by Library" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Runner", className: "bg-[#0D1225]", children: "Group by Bazzite Runner" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "CompletionStatus", className: "bg-[#0D1225]", children: "Group by Completion" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Platform", className: "bg-[#0D1225]", children: "Group by Platform" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Genre", className: "bg-[#0D1225]", children: "Group by Genre" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Category", className: "bg-[#0D1225]", children: "Group by Category" })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hidden xl:flex items-center gap-1 border border-[#2C3A67] bg-[#0a0e1e] px-2 py-1 text-xs", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setSortAsc(!sortAsc),
                      className: "text-[#55CDFF] hover:text-white",
                      title: sortAsc ? "Ascending" : "Descending",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowUpDown, { className: "h-3.5 w-3.5" })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "select",
                    {
                      value: sortBy,
                      onChange: (e) => setSortBy(e.target.value),
                      className: "bg-transparent text-[#f2f2f2] focus:outline-none text-xs",
                      title: "Sort Settings",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Name", className: "bg-[#0D1225]", children: "Sort by Name" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "LastActivity", className: "bg-[#0D1225]", children: "Sort by Last Played" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Playtime", className: "bg-[#0D1225]", children: "Sort by Time Played" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "ReleaseDate", className: "bg-[#0D1225]", children: "Sort by Release Date" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "CriticScore", className: "bg-[#0D1225]", children: "Sort by Critic Score" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "CommunityScore", className: "bg-[#0D1225]", children: "Sort by Community Score" })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "hidden md:flex items-center border border-[#2C3A67] bg-[#0a0e1e] px-2 py-1 text-xs", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "select",
                  {
                    value: activePresetId,
                    onChange: (e) => {
                      const found = presets.find((p) => p.id === e.target.value);
                      if (found) {
                        handleApplyPreset(found);
                      }
                    },
                    className: "bg-transparent text-[#55CDFF] font-medium focus:outline-none text-xs",
                    title: "Filter Presets",
                    children: presets.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs("option", { value: p.id, className: "bg-[#0D1225] text-[#f2f2f2]", children: [
                      "Preset: ",
                      p.name
                    ] }, p.id))
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: () => setExplorerPanelOpen(!explorerPanelOpen),
                    className: `p-1.5 border transition-colors ${explorerPanelOpen ? "border-[#55CDFF] bg-[#2C3A67] text-[#55CDFF]" : "border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3] hover:text-white"}`,
                    title: "Explorer Panel",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Compass, { className: "h-4 w-4" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: handleOpenRandomGame,
                    className: "p-1.5 border border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3] hover:text-[#55CDFF] transition-colors",
                    title: "Select Random Game (F6)",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Dices, { className: "h-4 w-4" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setFilterPanelOpen(!filterPanelOpen),
                    className: `flex items-center gap-1.5 px-2.5 py-1 border text-xs transition-colors whitespace-nowrap shrink-0 ${isFilterActive ? "border-[#55CDFF] bg-[#2C3A67] text-white font-semibold" : filterPanelOpen ? "border-[#55CDFF] bg-[#151e3d] text-[#55CDFF]" : "border-[#2C3A67] bg-[#0a0e1e] text-[#f2f2f2] hover:text-[#55CDFF]"}`,
                    title: "Toggle Filter Panel",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Filter, { className: "h-3.5 w-3.5" }),
                      isFilterActive && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Filter active" })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
                syncProgress.active && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hidden lg:flex items-center gap-2 border border-[#3e6184] bg-[#0a0e1e] px-3 py-1 text-xs", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-3.5 w-3.5 text-[#55CDFF] animate-spin" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate max-w-[200px]", children: syncProgress.text })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setShowCrossPlayLabels((prev) => !prev),
                    className: `flex items-center gap-1.5 border px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${showCrossPlayLabels ? "border-[#78ffa0] bg-[#2C3A67] text-[#78ffa0]" : "border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3] hover:text-white"}`,
                    title: "Toggle cross-play, cross-save, and cross-progression labels on game cards and lists (Off by default)",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: `Cross-Play Labels: ${showCrossPlayLabels ? "On" : "Off"}` })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setNintendoModalOpen(true),
                    className: "hidden 2xl:flex items-center gap-1.5 border border-[#ff6b6b]/80 bg-[#151e3d] px-2.5 py-1 text-xs font-semibold text-[#ff6b6b] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0",
                    title: "Nintendo Library Import",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Nintendo Import" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setBackupModalOpen(true),
                    className: "flex items-center gap-1.5 border border-[#55CDFF]/80 bg-[#151e3d] px-2.5 py-1 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0",
                    title: "Backup, Restore & Cross-Device Sync (Google Drive, Nextcloud, Linux Desktop & Android)",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Cloud, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Backup & Sync" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setOcrModalOpen(true),
                    className: "hidden lg:flex items-center gap-1.5 border border-[#78ffa0]/70 bg-[#151e3d] px-2.5 py-1 text-xs font-semibold text-[#78ffa0] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0",
                    title: "Camera OCR Scanner (Console eShop Lists & Physical Game Cases/Spines)",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "OCR Scan" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setMainSection("CrossPlayHub"),
                    className: "flex items-center gap-1.5 border border-[#78ffa0]/80 bg-[#151e3d] px-2.5 py-1 text-xs font-semibold text-[#78ffa0] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0",
                    title: "Open Cross-Play & Storefront Compatibility Hub (Steam vs. Xbox Play Anywhere, Beta Branches & Matchmaking Pools)",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Cross-Play Hub" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setExportModalOpen(true),
                    className: "hidden xl:flex items-center gap-1.5 border border-[#78ffa0]/80 bg-[#151e3d] px-2.5 py-1 text-xs font-semibold text-[#78ffa0] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0",
                    title: "Download complete list of game libraries and view multi-platform ownership at a glance",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Export Matrix" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(PWAInstallButton, {}),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center border border-[#2C3A67] bg-[#0a0e1e] shrink-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => setShellExperience("android-phone"),
                      className: "flex items-center gap-1 px-2 py-1 text-xs font-semibold text-[#78ffa0] hover:bg-[#2C3A67] transition-colors whitespace-nowrap",
                      title: "Preview Android Phone Edition (Material 3 Gaming Hub + Console Launcher)",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "h-3.5 w-3.5" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden md:inline", children: "Android" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setShellExperience("android-tablet"),
                      className: "p-1.5 border-l border-[#2C3A67] text-[#55CDFF] hover:bg-[#2C3A67] transition-colors",
                      title: "Preview Android Tablet & Foldable Edition (Split Pane + Navigation Rail)",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Tablet, { className: "h-3.5 w-3.5" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: () => setAppearanceMode(
                      (prev) => prev === "dark" ? "amoled" : prev === "amoled" ? "light" : "dark"
                    ),
                    className: "p-1.5 border border-[#2C3A67] bg-[#0a0e1e] text-[#55CDFF] hover:text-white transition-colors shrink-0",
                    title: `Appearance: ${appearanceMode.toUpperCase()} (click to cycle Dark / AMOLED / Light)`,
                    children: resolvedAppearance === "light" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: "h-4 w-4" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setNotificationPanelOpen(!notificationPanelOpen),
                    className: "relative p-1.5 text-[#55CDFF] hover:text-white transition-colors",
                    title: "Notifications",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Bell, { className: "h-4 w-4" }),
                      notifications.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "absolute -bottom-0.5 -right-0.5 bg-[#ff4500] text-white text-[10px] font-bold px-1 rounded-sm tabular-nums", children: notifications.length })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setMainSection("FullScreen"),
                    className: "hidden sm:flex items-center gap-1.5 border border-[#55CDFF]/70 bg-[#2C3A67] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#247BA0] transition-colors whitespace-nowrap shrink-0",
                    title: "Switch to Bazzite Gamescope Fullscreen Mode (F11)",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "h-3.5 w-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Gamescope" })
                    ]
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex min-h-0 overflow-hidden relative", children: [
              notificationPanelOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute left-0 top-0 bottom-0 w-72 border-r border-[#3e6184] bg-[#171e26] z-40 shadow-2xl flex flex-col", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#2C3A67] px-3.5 py-2.5 text-xs font-semibold", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                    "Notifications (",
                    notifications.length,
                    ")"
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                    notifications.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        onClick: () => setNotifications([]),
                        className: "text-[#55CDFF] hover:underline",
                        children: "Clear all"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: () => setNotificationPanelOpen(false), children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4 text-[#a3a3a3]" }) })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto p-3 space-y-2.5 text-xs", children: notifications.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[#a3a3a3] text-center py-6", children: "No new notifications." }) : notifications.map((n) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "border border-[#2C3A67] bg-[#151e3d] p-2.5 space-y-1",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[#f2f2f2] leading-snug", children: n.text }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-[10px] text-[#a3a3a3]", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: n.timestamp }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            onClick: () => setNotifications((prev) => prev.filter((x) => x.id !== n.id)),
                            className: "text-[#55CDFF] hover:underline",
                            children: "Dismiss"
                          }
                        )
                      ] })
                    ]
                  },
                  n.id
                )) })
              ] }),
              explorerPanelOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-52 shrink-0 border-r border-[#662C3A67] bg-[#0D1225]/70 flex flex-col text-xs", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "p-2 border-b border-[#662C3A67]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "select",
                  {
                    value: explorerField,
                    onChange: (e) => {
                      setExplorerField(e.target.value);
                      setSelectedExplorerValue(null);
                    },
                    className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1 text-xs text-[#f2f2f2] focus:border-[#55CDFF] focus:outline-none",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Library", children: "Library Source" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "CrossPlayTier", children: "Cross-Play Tier" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Runner", children: "Bazzite Runner" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Platform", children: "Platform" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Genre", children: "Genre" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "CompletionStatus", children: "Completion Status" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Developer", children: "Developer" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Publisher", children: "Publisher" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Category", children: "Category" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Tag", children: "Tag" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Series", children: "Series" })
                    ]
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto py-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => setSelectedExplorerValue(null),
                      className: `w-full flex items-center justify-between px-3 py-1.5 text-left transition-colors ${selectedExplorerValue === null ? "bg-[#2C3A67] text-[#55CDFF] font-semibold" : "text-[#f2f2f2] hover:bg-[#2C3A67]/40"}`,
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "All" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#a3a3a3] tabular-nums", children: games.length })
                      ]
                    }
                  ),
                  explorerItems.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => setSelectedExplorerValue(
                        selectedExplorerValue === item.name ? null : item.name
                      ),
                      className: `w-full flex items-center justify-between px-3 py-1.5 text-left transition-colors ${selectedExplorerValue === item.name ? "bg-[#2C3A67] text-[#55CDFF] font-semibold" : "text-[#f2f2f2] hover:bg-[#2C3A67]/40"}`,
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate pr-2", children: item.name }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#a3a3a3] shrink-0 tabular-nums", children: item.count })
                      ]
                    },
                    item.name
                  ))
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex min-w-0 overflow-hidden", children: [
                activeView === "Details" && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-72 md:w-80 shrink-0 border-r border-[#662C3A67] bg-[#0D1225]/55 flex flex-col overflow-y-auto select-none", children: [
                    groupedGames.map((grp) => {
                      const isCollapsed = collapsedGroups[grp.groupName];
                      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                        groupBy !== "None" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: () => setCollapsedGroups((prev) => ({
                              ...prev,
                              [grp.groupName]: !prev[grp.groupName]
                            })),
                            className: "w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold text-[#55CDFF] bg-gradient-to-r from-[#2C3A67]/80 to-transparent border-b border-[#2C3A67]/50",
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate", children: grp.groupName }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#f2f2f2] tabular-nums", children: grp.items.length })
                            ]
                          }
                        ),
                        !isCollapsed && grp.items.map((g) => {
                          const isSelected = (selectedGame == null ? void 0 : selectedGame.id) === g.id;
                          const allCopies = getAllOwnedCopiesForGame(g, games);
                          const cp = resolveGameCrossPlayProfile(g, games);
                          const cpBadge = getCrossPlayTierMeta(cp.tier);
                          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "button",
                            {
                              onClick: () => setSelectedGameId(g.id),
                              onDoubleClick: () => handlePlayOrInstall(g),
                              className: `w-full flex items-center gap-2.5 px-3 py-1.5 text-left text-xs border-b border-[#2C3A67]/20 transition-colors ${isSelected ? "bg-[#2C3A67] text-white font-semibold" : "hover:bg-[#2C3A67]/40 text-[#f2f2f2]"} ${!g.isInstalled ? "opacity-65" : ""}`,
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  "img",
                                  {
                                    src: g.icon || generateCleanGameCoverDataUri(g.name, g.library),
                                    alt: "",
                                    referrerPolicy: "no-referrer",
                                    onError: (e) => {
                                      e.target.src = generateCleanGameCoverDataUri(g.name, g.library);
                                    },
                                    className: "h-4 w-4 shrink-0 object-contain"
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "truncate", children: g.name }),
                                  isDuplicateHiderEnabled && allCopies.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] text-[#55CDFF] truncate font-normal", children: allCopies.map((c) => c.library).join(" · ") })
                                ] }),
                                showCrossPlayLabels && cp.tier !== "single-player" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  "span",
                                  {
                                    className: `text-[9px] font-bold px-1 py-0.5 border shrink-0 ${cpBadge.textColorClass} ${cpBadge.bgColorClass} ${cpBadge.borderColorClass}`,
                                    title: `${cp.tierLabel} · ${cp.specialRequirements.headline}`,
                                    children: cpBadge.shortLabel
                                  }
                                ),
                                g.favorite && /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "h-3 w-3 text-[#fffca1] fill-current shrink-0" })
                              ]
                            },
                            g.id
                          );
                        })
                      ] }, grp.groupName);
                    }),
                    filteredGames.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-6 text-center text-xs text-[#a3a3a3] space-y-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { children: games.length === 0 ? "Your library is empty. Add or scan games to get started." : "No games match the current filter criteria." }),
                      games.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          onClick: handleClearFilters,
                          className: "text-[#55CDFF] hover:underline",
                          children: "Clear Filters"
                        }
                      )
                    ] })
                  ] }),
                  renderGameOverview(selectedGame, false)
                ] }),
                activeView === "Grid" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex min-w-0 overflow-hidden", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex flex-col overflow-hidden", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto p-5 space-y-6", children: groupedGames.map((grp) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
                      groupBy !== "None" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 border-b border-[#2C3A67] pb-1 text-sm font-semibold text-[#55CDFF]", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: grp.groupName }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs text-[#a3a3a3] tabular-nums", children: [
                          "(",
                          grp.items.length,
                          ")"
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "grid gap-4",
                          style: {
                            gridTemplateColumns: `repeat(auto-fill, minmax(${gridZoom}px, 1fr))`
                          },
                          children: grp.items.map((g) => {
                            const isSelected = (selectedGame == null ? void 0 : selectedGame.id) === g.id;
                            const allCopies = getAllOwnedCopiesForGame(g, games);
                            const cp = resolveGameCrossPlayProfile(g, games);
                            const cpBadge = getCrossPlayTierMeta(cp.tier);
                            const complexityBadge = getSetupComplexityMeta(cp.specialRequirements.complexity);
                            return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "div",
                              {
                                onClick: () => setSelectedGameId(g.id),
                                onDoubleClick: () => handlePlayOrInstall(g),
                                className: `group cursor-pointer border bg-[#151e3d] transition-all flex flex-col overflow-hidden ${isSelected ? "border-[#55CDFF] ring-2 ring-[#55CDFF]/70 shadow-xl" : "border-[#2C3A67] hover:border-[#55CDFF]/60"}`,
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative aspect-[3/4] w-full bg-[#0D1225] overflow-hidden", children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      "img",
                                      {
                                        src: g.coverImage || generateCleanGameCoverDataUri(g.name, g.library),
                                        alt: g.name,
                                        referrerPolicy: "no-referrer",
                                        onError: (e) => {
                                          e.target.src = generateCleanGameCoverDataUri(g.name, g.library);
                                        },
                                        className: `h-full w-full object-cover transition-transform duration-200 group-hover:scale-105 ${!g.isInstalled ? "grayscale-[40%] opacity-80" : ""}`
                                      }
                                    ),
                                    showCrossPlayLabels && cp.tier !== "single-player" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      "div",
                                      {
                                        className: `absolute top-1.5 left-1.5 px-1.5 py-0.5 text-[10px] font-bold tracking-tight border backdrop-blur-sm ${cpBadge.textColorClass} ${cpBadge.bgColorClass} ${cpBadge.borderColorClass}`,
                                        title: `${cp.tierLabel} · ${cp.specialRequirements.headline} — ${cp.summaryHeadline}`,
                                        children: cpBadge.shortLabel
                                      }
                                    ),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 bg-black/65 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                                        "button",
                                        {
                                          onClick: (e) => {
                                            e.stopPropagation();
                                            handlePlayOrInstall(g);
                                          },
                                          className: "h-11 w-11 rounded-full border border-[#55CDFF] bg-[#2C3A67] hover:bg-[#247BA0] flex items-center justify-center text-white shadow-lg",
                                          title: g.isInstalled ? "Play" : "Install",
                                          children: g.isInstalled ? /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "h-5 w-5 fill-current ml-0.5" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-5 w-5" })
                                        }
                                      ),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                                        "button",
                                        {
                                          onClick: (e) => {
                                            e.stopPropagation();
                                            setEditingGame(g);
                                          },
                                          className: "h-9 w-9 rounded-full border border-[#3e6184] bg-[#0a0e1e] hover:border-[#55CDFF] flex items-center justify-center text-[#f2f2f2]",
                                          title: "Edit Game & Bazzite Runner",
                                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Ellipsis, { className: "h-4 w-4" })
                                        }
                                      )
                                    ] })
                                  ] }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-2 flex flex-col gap-0.5 bg-[#151e3d]", children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-1", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-[#f2f2f2] truncate", children: g.name }),
                                      g.favorite && /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "h-3 w-3 text-[#fffca1] fill-current shrink-0" })
                                    ] }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-1 text-[10px]", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#55CDFF] truncate", children: allCopies.map((c) => c.library).join(" · ") }),
                                      showCrossPlayLabels && cp.tier !== "single-player" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                        "span",
                                        {
                                          className: `shrink-0 font-semibold ${complexityBadge.textColorClass}`,
                                          title: cp.specialRequirements.headline,
                                          children: complexityBadge.isSimple ? "Plug&Play" : cp.specialRequirements.complexity === "beta-branch-or-flag-required" ? "Beta Branch" : "Store Split"
                                        }
                                      )
                                    ] })
                                  ] })
                                ]
                              },
                              g.id
                            );
                          })
                        }
                      )
                    ] }, grp.groupName)) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "h-8 shrink-0 border-t border-[#662C3A67] bg-[#0D1225]/90 px-4 flex items-center justify-between text-xs text-[#a3a3a3]", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "tabular-nums", children: [
                        "Showing ",
                        filteredGames.length,
                        " of ",
                        games.length,
                        " Bazzite games"
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Cover Size" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "input",
                          {
                            type: "range",
                            min: 120,
                            max: 260,
                            value: gridZoom,
                            onChange: (e) => setGridZoom(Number(e.target.value)),
                            className: "w-28 accent-[#55CDFF]"
                          }
                        )
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "hidden xl:flex w-96 shrink-0 border-l border-[#662C3A67] bg-[#0D1225]/80 flex-col overflow-hidden", children: renderGameOverview(selectedGame, true) })
                ] }),
                activeView === "List" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 flex flex-col overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { className: "sticky top-0 bg-[#151e3d] border-b border-[#662C3A67] text-[#a3a3a3] select-none z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Name" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Owned Platforms (At a Glance)" }),
                    showCrossPlayLabels && /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Cross-Play & Setup Complexity" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Bazzite Runner" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Release Date" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold text-right", children: "Time Played" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Last Played" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold", children: "Completion Status" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold text-right", children: "Critic Score" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 font-semibold text-right", children: "Actions" })
                  ] }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { className: "divide-y divide-[#2C3A67]/40", children: filteredGames.map((g) => {
                    const isSelected = (selectedGame == null ? void 0 : selectedGame.id) === g.id;
                    const allCopies = getAllOwnedCopiesForGame(g, games);
                    const cp = resolveGameCrossPlayProfile(g, games);
                    const cpBadge = getCrossPlayTierMeta(cp.tier);
                    const cxBadge = getSetupComplexityMeta(cp.specialRequirements.complexity);
                    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "tr",
                      {
                        onClick: () => setSelectedGameId(g.id),
                        onDoubleClick: () => handlePlayOrInstall(g),
                        className: `cursor-pointer transition-colors ${isSelected ? "bg-[#2C3A67] text-white" : "hover:bg-[#151e3d]/80 text-[#f2f2f2]"}`,
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("td", { className: "py-2 px-3 font-medium flex items-center gap-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "img",
                              {
                                src: g.icon || generateCleanGameCoverDataUri(g.name, g.library),
                                alt: "",
                                referrerPolicy: "no-referrer",
                                onError: (e) => {
                                  e.target.src = generateCleanGameCoverDataUri(g.name, g.library);
                                },
                                className: "h-4 w-4 object-contain shrink-0"
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate max-w-[240px]", children: g.name })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("td", { className: "py-2 px-3 text-[#55CDFF]", children: [
                            allCopies.map((c) => c.library).join(" · "),
                            allCopies.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#78ffa0] ml-1.5 font-semibold tabular-nums", children: [
                              "(",
                              allCopies.length,
                              "x)"
                            ] })
                          ] }),
                          showCrossPlayLabels && /* @__PURE__ */ jsxRuntimeExports.jsxs("td", { className: "py-2 px-3", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "span",
                              {
                                className: `font-semibold ${cpBadge.textColorClass}`,
                                title: cp.summaryHeadline,
                                children: cpBadge.shortLabel
                              }
                            ),
                            cp.tier !== "single-player" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "span",
                              {
                                className: `ml-1.5 text-[11px] ${cxBadge.textColorClass}`,
                                title: cp.specialRequirements.headline,
                                children: [
                                  "· ",
                                  cxBadge.shortLabel
                                ]
                              }
                            )
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("td", { className: "py-2 px-3 text-[#a3a3a3]", children: [
                            g.bazziteConfig.runnerType,
                            " · ",
                            g.bazziteConfig.protonVersion
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-[#a3a3a3] tabular-nums", children: g.releaseDate }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-right tabular-nums", children: formatPlaytime(g.playtime) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-[#a3a3a3] tabular-nums", children: formatLastActivity(g.lastActivity) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3", children: g.completionStatus }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "td",
                            {
                              className: `py-2 px-3 text-right font-bold tabular-nums ${getScoreColorClass(
                                g.criticScore
                              )}`,
                              children: g.criticScore ?? "—"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "button",
                            {
                              onClick: (e) => {
                                e.stopPropagation();
                                handlePlayOrInstall(g);
                              },
                              className: "border border-[#55CDFF] bg-[#0a0e1e] hover:bg-[#247BA0] px-2.5 py-0.5 text-[11px] text-[#55CDFF] hover:text-white",
                              children: g.isInstalled ? "Play" : "Install"
                            }
                          ) })
                        ]
                      },
                      g.id
                    );
                  }) })
                ] }) }) })
              ] }),
              filterPanelOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-64 shrink-0 border-l border-[#662C3A67] bg-[#0D1225]/90 flex flex-col text-xs overflow-y-auto p-3.5 space-y-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#2C3A67] pb-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-sm text-[#55CDFF]", children: "Filters" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: handleClearFilters,
                      className: "text-xs text-[#ff6b6b] hover:underline",
                      children: "Clear filters"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: showCrossPlayLabels,
                        onChange: (e) => setShowCrossPlayLabels(e.target.checked)
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#55CDFF] font-semibold", children: "Show Cross-Play / Cross-Save Labels" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: filters.isInstalledOnly,
                        onChange: (e) => setFilters({
                          ...filters,
                          isInstalledOnly: e.target.checked,
                          isUninstalledOnly: false
                        })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Installed Only" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: Boolean(filters.multiPlatformOnly),
                        onChange: (e) => setFilters({ ...filters, multiPlatformOnly: e.target.checked })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#78ffa0]", children: "Owned on Multiple Platforms" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: filters.favoriteOnly,
                        onChange: (e) => setFilters({ ...filters, favoriteOnly: e.target.checked })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Favorites Only" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: filters.includeHidden,
                        onChange: (e) => setFilters({ ...filters, includeHidden: e.target.checked })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Include Hidden Games" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-[#2C3A67] pt-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#78ffa0]", children: "Cross-Play Support Tier" }),
                  availableCrossPlayTiers.map((tier) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: (filters.crossPlayTiers || []).includes(tier),
                        onChange: () => setFilters({
                          ...filters,
                          crossPlayTiers: toggleArrayFilter(filters.crossPlayTiers || [], tier)
                        })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: tier })
                  ] }, tier))
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-[#2C3A67] pt-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "Cross-Play Setup Complexity" }),
                  availableSetupComplexities.map((cx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: (filters.setupComplexities || []).includes(cx),
                        onChange: () => setFilters({
                          ...filters,
                          setupComplexities: toggleArrayFilter(filters.setupComplexities || [], cx)
                        })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: cx })
                  ] }, cx))
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-[#2C3A67] pt-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#a3a3a3]", children: "Bazzite Library Source" }),
                  availableLibraries.map((lib) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: filters.libraries.includes(lib),
                        onChange: () => setFilters({
                          ...filters,
                          libraries: toggleArrayFilter(filters.libraries, lib)
                        })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: lib })
                  ] }, lib))
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-[#2C3A67] pt-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#a3a3a3]", children: "Linux Runner" }),
                  (availableRunners as string[]).map((runner: string) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: filters.runners.includes(runner),
                        onChange: () => setFilters({
                          ...filters,
                          runners: toggleArrayFilter(filters.runners, runner)
                        })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: runner })
                  ] }, runner))
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-[#2C3A67] pt-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#a3a3a3]", children: "Completion Status" }),
                  (availableCompletionStatuses as string[]).map((st: string) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: filters.completionStatuses.includes(st),
                        onChange: () => setFilters({
                          ...filters,
                          completionStatuses: toggleArrayFilter(
                            filters.completionStatuses,
                            st
                          )
                        })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: st })
                  ] }, st))
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 border-t border-[#2C3A67] pt-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#a3a3a3]", children: "Genre" }),
                  (availableGenres as string[]).map((gn: string) => /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: filters.genres.includes(gn),
                        onChange: () => setFilters({
                          ...filters,
                          genres: toggleArrayFilter(filters.genres, gn)
                        })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: gn })
                  ] }, gn))
                ] })
              ] })
            ] })
          ] }),
          editingGame !== void 0 && /* @__PURE__ */ jsxRuntimeExports.jsx(
            GameEditModal,
            {
              game: editingGame,
              onClose: () => setEditingGame(void 0),
              onSave: handleSaveGame
            }
          ),
          addonsModalMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
            AddonsEmulatorsModal,
            {
              mode: addonsModalMode,
              addons,
              emulators,
              onToggleAddon: handleToggleAddon,
              onInstallPextAddon: handleUploadCustomPthmOrPext,
              onUpdateAddonXaml: (id, constantsXaml, themePalette) => setAddons(
                (prev) => prev.map((a) => {
                  if (a.id === id) {
                    return { ...a, constantsXaml, themePalette, enabled: true };
                  }
                  if (a.packageFormat === ".pthm") {
                    return { ...a, enabled: false };
                  }
                  return a;
                })
              ),
              onAddEmulator: (emu) => setEmulators((prev) => [...prev, emu]),
              onImportEmulatedGame: (game) => {
                setGames((prev) => [game, ...prev]);
                setSelectedGameId(game.id);
              },
              onClose: () => setAddonsModalMode(null)
            }
          ),
          exportModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
            LibraryDataExportModal,
            {
              games,
              onClose: () => setExportModalOpen(false),
              onSelectGame: (id) => setSelectedGameId(id)
            }
          ),
          flatpakModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(FlatpakInstallerModal, { onClose: () => setFlatpakModalOpen(false) }),
          nintendoModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
            NintendoImportModal,
            {
              existingGames: games,
              initialEmailText: nintendoPrefillText,
              onClose: () => {
                setNintendoModalOpen(false);
                setNintendoPrefillText(void 0);
              },
              onImportNintendoGames: handleImportNintendoGames
            }
          ),
          backupModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
            BackupSyncCenter,
            {
              sourceDevice: isRealLinuxHost ? "linux" : "web",
              games,
              addons,
              emulators,
              settingsPayload,
              syncPolicy,
              onUpdateSyncPolicy: setSyncPolicy,
              onApplySyncedState: handleApplySyncedState,
              onNotify: pushNotification,
              onClose: () => setBackupModalOpen(false),
              nextcloudConfig,
              onUpdateNextcloudConfig: setNextcloudConfig,
              linuxPeerUrl,
              onUpdateLinuxPeerUrl: setLinuxPeerUrl
            }
          ),
          ocrModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
            CameraOcrModal,
            {
              existingGames: games,
              onImportGames: handleImportOcrGames,
              onClose: () => setOcrModalOpen(false)
            }
          ),
          storefrontModalOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
            StorefrontConnectModal,
            {
              existingGames: games,
              onImportGames: handleImportStorefrontGames,
              onScanAndroidDevice: async () => {
                const apps = await scanAndroidDeviceApps();
                handleImportAndroidApps(apps);
              },
              onRefreshAllArtwork: handleRefreshAllArtwork,
              onClose: () => setStorefrontModalOpen(false)
            }
          ),
          steamExportGame && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-2xl border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl p-5 space-y-4 text-xs", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#2C3A67] pb-2.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold text-sm text-[#55CDFF]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                  "Export to Bazzite Steam Gaming Mode & Desktop — ",
                  steamExportGame.name
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => setSteamExportGame(null),
                  className: "text-[#a3a3a3] hover:text-white",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#a3a3a3] mb-1", children: [
                "Linux XDG Desktop Entry (`~/.local/share/applications/playnite-",
                steamExportGame.id,
                ".desktop`):"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "border border-[#2C3A67] bg-[#0a0e1e] p-3 font-mono text-[11px] text-[#78ffa0] overflow-x-auto", children: buildDesktopFileEntry(steamExportGame) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[#a3a3a3] mb-1", children: "Steam Non-Steam Shortcut Entry (`~/.local/share/Steam/userdata/*/config/shortcuts.vdf`):" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "border border-[#2C3A67] bg-[#0a0e1e] p-3 font-mono text-[11px] text-[#55CDFF] overflow-x-auto", children: buildSteamShortcutsVdfPreview(steamExportGame) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-end gap-2 pt-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => {
                    triggerBrowserDownload(
                      `playnite-${steamExportGame.id}.desktop`,
                      buildDesktopFileEntry(steamExportGame),
                      "application/x-desktop"
                    );
                  },
                  className: "border border-[#55CDFF] bg-[#2C3A67] px-4 py-1.5 font-semibold text-white hover:bg-[#247BA0]",
                  children: "Download .desktop File"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => setSteamExportGame(null),
                  className: "border border-[#3e6184] bg-[#0a0e1e] px-4 py-1.5 hover:bg-[#2C3A67]",
                  children: "Close"
                }
              )
            ] })
          ] }) }),
          randomGameCandidate && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-md border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl p-5 space-y-4", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#2C3A67] pb-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 font-semibold text-sm text-[#55CDFF]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Dices, { className: "h-4 w-4" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Random Game Picker" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => setRandomGameCandidate(null),
                  className: "text-[#a3a3a3] hover:text-white",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-4 items-center", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "img",
                {
                  src: randomGameCandidate.coverImage || generateCleanGameCoverDataUri(randomGameCandidate.name, randomGameCandidate.library),
                  alt: randomGameCandidate.name,
                  referrerPolicy: "no-referrer",
                  onError: (e) => {
                    e.target.src = generateCleanGameCoverDataUri(randomGameCandidate.name, randomGameCandidate.library);
                  },
                  className: "w-28 h-40 object-cover border border-[#3355CDFF]"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 text-xs", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-base font-bold text-white", children: randomGameCandidate.name }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#55CDFF]", children: [
                  randomGameCandidate.library,
                  " · ",
                  randomGameCandidate.bazziteConfig.runnerType
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#a3a3a3]", children: [
                  "Time Played: ",
                  formatPlaytime(randomGameCandidate.playtime)
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#a3a3a3]", children: [
                  "Status: ",
                  randomGameCandidate.completionStatus
                ] })
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-end gap-2 pt-2 border-t border-[#2C3A67] text-xs", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: handleOpenRandomGame,
                  className: "border border-[#3e6184] bg-[#0a0e1e] px-3 py-1.5 hover:border-[#55CDFF]",
                  children: "Pick Another"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => {
                    setSelectedGameId(randomGameCandidate.id);
                    setRandomGameCandidate(null);
                  },
                  className: "border border-[#3e6184] bg-[#0a0e1e] px-3 py-1.5 hover:bg-[#2C3A67]",
                  children: "Navigate to Game"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => {
                    const g = randomGameCandidate;
                    setRandomGameCandidate(null);
                    setSelectedGameId(g.id);
                    handlePlayOrInstall(g);
                  },
                  className: "border border-[#55CDFF] bg-[#2C3A67] px-4 py-1.5 font-semibold text-white hover:bg-[#247BA0]",
                  children: randomGameCandidate.isInstalled ? "Play Now" : "Install"
                }
              )
            ] })
          ] }) })
        ] })
      ]
    }
  );
}

export { App };
export default App;
