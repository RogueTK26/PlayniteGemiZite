import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { Camera, ChartColumn, Check, ChevronLeft, ChevronRight, Clock, Cloud, Cpu, Download, FolderInput, Gamepad2, Globe, HardDrive, Layers, Library, Mail, Monitor, Moon, Palette, PenLine, Play, Plus, Puzzle, RefreshCw, Search, SlidersHorizontal, Smartphone, Star, Sun, Tablet, Trash2, Trophy, Upload, X } from 'lucide-react';
import { formatLastActivity, formatPlaytime } from '../utils/formatters';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import { parsePlayniteConstantsXaml } from '../utils/themeTranslator';
import { getAllOwnedCopiesForGame } from '../utils/libraryExporter';
import { computeAndroidThemeTokens, tokensToCssVariables } from '../utils/androidThemeAdapter';
import { resolveGameCrossPlayProfile, getCrossPlayTierMeta } from '../utils/crossPlayEngine';
import {
  KNOWN_ANDROID_EMULATORS,
  isNativeAndroidRuntime,
  launchAndroidApp,
  scanAndroidDeviceApps,
} from '../utils/androidNativeBridge';
import { AndroidConsoleLauncher } from './AndroidConsoleLauncher';
import { BackupSyncCenter } from './BackupSyncCenter';
import { CameraOcrModal } from './CameraOcrModal';
import { CrossPlayHubView, CrossPlayInspectorSection } from './CrossPlayHubView';
import {
  generateCleanGameCoverDataUri,
  generateCleanGameHeroDataUri,
  isLegacyWrongBoxartUrl
} from '../utils/coverArtResolver';

const COMPLETION_STATUSES = [
  "Not Played",
  "Plan to Play",
  "Playing",
  "Played",
  "Beaten",
  "Completed",
  "On Hold",
  "Abandoned"
];

function AndroidExperienceShell({
  shellExperience,
  onChangeShellExperience,
  androidUiStyle,
  onChangeAndroidUiStyle,
  appearanceMode,
  onChangeAppearanceMode,
  themeAdaptationMode,
  onChangeThemeAdaptationMode,
  enforceContrastGuard,
  onChangeEnforceContrastGuard,
  activeThemeId,
  activeThemePalette,
  onSelectThemeAddon,
  onUploadCustomPthmOrPext,
  games,
  addons,
  emulators,
  onToggleAddonEnabled,
  onLaunchGame,
  onToggleFavorite,
  onUpdateCompletionStatus,
  onEditGame,
  onAddGame,
  onDeleteGame,
  onUpdateLibrary,
  onOpenEmulatorsModal,
  onOpenExportModal,
  showCrossPlayLabels = false,
  onToggleShowCrossPlayLabels,
  onUpdateGameCrossPlay,
  onOpenNintendoImporter,
  onImportOcrGames,
  onImportAndroidApps,
  pendingSharePayload,
  onClearPendingShare,
  syncPolicy,
  onUpdateSyncPolicy,
  onApplySyncedState,
  nextcloudConfig,
  onUpdateNextcloudConfig,
  linuxPeerUrl,
  onUpdateLinuxPeerUrl,
  onNotify
}) {
  var _a;
  const isTablet = shellExperience === "android-tablet";
  const [activeTab, setActiveTab] = reactExports.useState("library");
  const [moreSubView, setMoreSubView] = reactExports.useState("menu");
  const [importSubView, setImportSubView] = reactExports.useState("hub");
  const [searchQuery, setSearchQuery] = reactExports.useState("");
  const [quickFilter, setQuickFilter] = reactExports.useState("all");
  const [platformDrillFilter, setPlatformDrillFilter] = reactExports.useState(null);
  const [selectedGameId, setSelectedGameId] = reactExports.useState(((_a = games[0]) == null ? void 0 : _a.id) || null);
  const [phoneSheetOpen, setPhoneSheetOpen] = reactExports.useState(false);
  const [scannedApps, setScannedApps] = reactExports.useState([]);
  const [scanningDevice, setScanningDevice] = reactExports.useState(false);
  const addonUploadRef = reactExports.useRef(null);

  const successStoryEnabled = addons.some(
    (a) => (a.id === "SuccessStory_PlaynitePext" || a.id === "addon-successstory") && a.enabled
  );
  const hltbEnabled = addons.some(
    (a) => (a.id === "HowLongToBeat_PlaynitePext" || a.id === "addon-hltb") && a.enabled
  );
  const duplicateHiderEnabled = addons.some(
    (a) => (a.id === "DuplicateHider_PlaynitePext" || a.id === "addon-duplicatehider") && a.enabled
  );
  const ludusaviEnabled = addons.some(
    (a) => (a.id === "LudusaviBackup_PlaynitePext" || a.id === "addon-ludusavi") && a.enabled
  );

  const themeTokens = reactExports.useMemo(
    () => computeAndroidThemeTokens(
      appearanceMode,
      activeThemePalette,
      themeAdaptationMode,
      enforceContrastGuard
    ),
    [appearanceMode, activeThemePalette, themeAdaptationMode, enforceContrastGuard]
  );
  const cssVars = reactExports.useMemo(() => tokensToCssVariables(themeTokens), [themeTokens]);

  const visibleGames = reactExports.useMemo(() => {
    let list = games.filter((g) => !g.hidden);
    if (duplicateHiderEnabled) {
      const seenCanonical = /* @__PURE__ */ new Set();
      list = list.filter((g) => {
        const key = (g.canonicalTitle || g.name).toLowerCase().replace(/[^a-z0-9]+/g, "");
        if (seenCanonical.has(key)) return false;
        seenCanonical.add(key);
        return true;
      });
    }
    if (platformDrillFilter) {
      list = list.filter(
        (g) => g.platforms.some((p) => p.toLowerCase().includes(platformDrillFilter.toLowerCase())) || g.library.toLowerCase().includes(platformDrillFilter.toLowerCase())
      );
    }
    if (quickFilter === "installed") list = list.filter((g) => g.isInstalled);
    else if (quickFilter === "favorites") list = list.filter((g) => g.favorite);
    else if (quickFilter === "android") {
      list = list.filter(
        (g) => g.library === "Android" || g.library === "Google Play" || g.platforms.some((p) => /android/i.test(p))
      );
    } else if (quickFilter === "nintendo") {
      list = list.filter(
        (g) => g.library === "Nintendo eShop" || g.platforms.some((p) => /switch|wii|3ds|2ds|dsi/i.test(p))
      );
    } else if (quickFilter === "pc") {
      list = list.filter(
        (g) => ["Steam", "itch.io", "Epic Games Launcher", "Heroic", "Lutris", "Flatpak", "AppImage"].includes(g.library)
      );
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (g) => g.name.toLowerCase().includes(q) || g.platforms.join(" ").toLowerCase().includes(q) || g.library.toLowerCase().includes(q) || g.tags.join(" ").toLowerCase().includes(q)
      );
    }
    return list;
  }, [games, duplicateHiderEnabled, platformDrillFilter, quickFilter, searchQuery]);

  const selectedGame = reactExports.useMemo(() => {
    return games.find((g) => g.id === selectedGameId) || visibleGames[0] || null;
  }, [games, selectedGameId, visibleGames]);

  const themeAddons = reactExports.useMemo(() => addons.filter((a) => a.packageFormat === ".pthm"), [addons]);
  const pextAddons = reactExports.useMemo(() => addons.filter((a) => a.packageFormat === ".pext"), [addons]);

  const settingsPayload = reactExports.useMemo(
    () => ({
      appearanceMode,
      androidUiStyle,
      themeAdaptationMode,
      enforceContrastGuard,
      activeThemeId,
      activeThemePalette
    }),
    [appearanceMode, androidUiStyle, themeAdaptationMode, enforceContrastGuard, activeThemeId, activeThemePalette]
  );

  const cycleAppearanceMode = () => {
    const order = ["dark", "amoled", "light", "system"];
    const idx = order.indexOf(appearanceMode);
    onChangeAppearanceMode(order[(idx + 1) % order.length]);
  };

  const controllerInfo = useGamepadNavigation({
    enabled: androidUiStyle === "material-hub",
    enableKeyboardArrows: false,
    onAction: (action) => {
      const tabs = ["library", "crossplay", "platforms", "import", "more"];
      if (action === "actionY") {
        onChangeAndroidUiStyle("console-launcher");
      } else if (action === "prevSection") {
        setActiveTab((prev) => tabs[(tabs.indexOf(prev) - 1 + tabs.length) % tabs.length]);
      } else if (action === "nextSection") {
        setActiveTab((prev) => tabs[(tabs.indexOf(prev) + 1) % tabs.length]);
      } else if (action === "back") {
        if (phoneSheetOpen) setPhoneSheetOpen(false);
        else if (activeTab === "more" && moreSubView !== "menu") setMoreSubView("menu");
        else if (activeTab === "import" && importSubView !== "hub") setImportSubView("hub");
      }
    }
  });

  const handleRunAndroidDeviceScan = async () => {
    setScanningDevice(true);
    try {
      const res = await scanAndroidDeviceApps(false);
      setScannedApps(res.apps);
      if (res.apps.length === 0) {
        onNotify(
          res.isNativeScan
            ? "No new installed Android games or emulators found on this device."
            : "Android package scanning requires the installed Android app.",
          "Info"
        );
      } else {
        onNotify(`Discovered ${res.apps.length} installed Android game(s) and emulator(s).`, "Update");
      }
    } finally {
      setScanningDevice(false);
    }
  };

  const handleUploadCustomAddonFile = (e) => {
    var _a2;
    const file = (_a2 = e.target.files) == null ? void 0 : _a2[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || "");
      const isTheme = /\.pthm$|\.xaml$/i.test(file.name);
      if (isTheme) {
        const parsedPalette = parsePlayniteConstantsXaml(content, activeThemePalette);
        const newTheme = {
          id: `theme-custom-${Date.now()}`,
          name: file.name.replace(/\.(pthm|xaml)$/i, ""),
          author: "Custom Theme",
          version: "1.0.0",
          sdkVersion: "Playnite 10",
          packageFormat: ".pthm",
          runtimeBridge: "XAML Theme Translator",
          type: "ThemeDesktop",
          description: "Custom Playnite .pthm theme.",
          linuxPath: `/storage/emulated/0/PlayniteGemiZite/Themes/${file.name}`,
          extensionYaml: `Id: CustomTheme_${Date.now()}\nName: ${file.name}\nVersion: 1.0.0`,
          constantsXaml: content,
          themePalette: parsedPalette,
          installed: true,
          enabled: true
        };
        onUploadCustomPthmOrPext(newTheme);
        onSelectThemeAddon(newTheme.id);
        onNotify(`Imported and applied .pthm theme "${newTheme.name}".`, "Update");
      } else {
        const newPext = {
          id: `pext-custom-${Date.now()}`,
          name: file.name.replace(/\.(pext|yaml|yml)$/i, ""),
          author: "Custom Add-on",
          version: "1.0.0",
          sdkVersion: "PlayniteSDK 6.11",
          packageFormat: ".pext",
          runtimeBridge: "PlayniteSDK .NET/Mono Shim",
          type: "GenericPlugin",
          description: "Custom Playnite .pext extension.",
          linuxPath: `/storage/emulated/0/PlayniteGemiZite/Extensions/${file.name}`,
          extensionYaml: content.slice(0, 800) || `Name: ${file.name}`,
          installed: true,
          enabled: true
        };
        onUploadCustomPthmOrPext(newPext);
        onNotify(`Installed .pext add-on "${newPext.name}".`, "Update");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const renderGameDetailContent = (game) => {
    var _a2, _b, _c, _d;
    const copies = getAllOwnedCopiesForGame(game, games);
    const achUnlocked = ((_a2 = game.addonData) == null ? void 0 : _a2.achievementsUnlocked) || 0;
    const achTotal = ((_b = game.addonData) == null ? void 0 : _b.achievementsTotal) || 0;
    const achPct = achTotal > 0 ? Math.round(achUnlocked / achTotal * 100) : 0;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative rounded-2xl overflow-hidden aspect-[16/9] border", style: { borderColor: "var(--android-border)", backgroundColor: "var(--android-surface-2)" }, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src: !isLegacyWrongBoxartUrl(game.backgroundImage)
              ? game.backgroundImage
              : !isLegacyWrongBoxartUrl(game.coverImage)
              ? game.coverImage
              : generateCleanGameHeroDataUri(game.name, game.library),
            alt: game.name,
            referrerPolicy: "no-referrer",
            onError: (e) => {
              (e.target as HTMLImageElement).src = generateCleanGameHeroDataUri(game.name, game.library);
            },
            className: "w-full h-full object-cover"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0",
            style: {
              background: "linear-gradient(180deg, transparent 20%, rgba(0,0,0,0.78) 100%)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute bottom-3 left-3.5 right-3.5 text-white", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px] opacity-85", children: [
            game.source || game.library,
            " · ",
            game.platforms.join(" / ")
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-extrabold leading-tight mt-0.5", children: game.name })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: async () => {
              if (game.androidPackageName) {
                const res = await launchAndroidApp(game.androidPackageName, game.romPath);
                onNotify(res.message, res.launched ? "Update" : "Info");
              } else {
                onLaunchGame(game);
              }
            },
            className: "flex-1 min-h-[46px] px-4 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] transition-transform",
            style: {
              backgroundColor: "var(--android-accent)",
              color: "var(--android-accent-fg)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "w-4 h-4 fill-current" }),
              game.androidPackageName ? "Launch App" : game.isInstalled ? "Play" : "Install / Configure"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: () => onToggleFavorite(game.id),
            className: "min-w-[46px] min-h-[46px] rounded-2xl border flex items-center justify-center",
            style: { backgroundColor: "var(--android-surface-2)", borderColor: "var(--android-border)" },
            "aria-label": "Toggle favorite",
            title: "Favorite",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: `w-5 h-5 ${game.favorite ? "fill-amber-400 text-amber-400" : ""}` })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: () => onEditGame(game),
            className: "min-w-[46px] min-h-[46px] rounded-2xl border flex items-center justify-center",
            style: { backgroundColor: "var(--android-surface-2)", borderColor: "var(--android-border)" },
            "aria-label": "Edit game",
            title: "Edit Game",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(PenLine, { className: "w-4 h-4" })
          }
        ),
        onDeleteGame && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: () => onDeleteGame(game.id),
            className: "min-w-[46px] min-h-[46px] rounded-2xl border flex items-center justify-center text-rose-400",
            style: { backgroundColor: "var(--android-surface-2)", borderColor: "var(--android-border)" },
            "aria-label": "Delete game",
            title: "Remove Game",
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "w-4 h-4" })
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "grid grid-cols-3 gap-2 p-3 rounded-2xl border text-center",
          style: { backgroundColor: "var(--android-surface-2)", borderColor: "var(--android-border)" },
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-70", children: "Playtime" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-mono-tabular text-sm font-bold mt-0.5", children: formatPlaytime(game.playtime) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-70", children: "Last Played" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold mt-1 truncate", children: formatLastActivity(game.lastActivity) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-70", children: "Score" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-mono-tabular text-sm font-bold mt-0.5", children: game.criticScore ?? game.communityScore ?? "—" })
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block space-y-1", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium opacity-75", children: "Completion Status" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "select",
          {
            value: game.completionStatus,
            onChange: (e) => onUpdateCompletionStatus(game.id, e.target.value),
            className: "w-full min-h-[42px] px-3 rounded-xl border text-xs font-medium",
            style: {
              backgroundColor: "var(--android-surface-2)",
              borderColor: "var(--android-border)",
              color: "var(--android-text)"
            },
            children: COMPLETION_STATUSES.map((st) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: st, className: "bg-slate-900 text-white", children: st }, st))
          }
        )
      ] }),
      showCrossPlayLabels && /* @__PURE__ */ jsxRuntimeExports.jsx(
        CrossPlayInspectorSection,
        {
          game,
          allGames: games,
          compact: true,
          onOpenCrossPlayHub: () => setActiveTab("crossplay"),
          onOpenExportModal,
          onUpdateGameCrossPlay
        }
      ),
      (successStoryEnabled || hltbEnabled || ludusaviEnabled || duplicateHiderEnabled && copies.length > 1) && /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "p-3.5 rounded-2xl border space-y-3",
          style: { backgroundColor: "var(--android-surface-1)", borderColor: "var(--android-border)" },
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold opacity-80", children: "Add-on Data" }),
            successStoryEnabled && achTotal > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-xs", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 font-medium", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Trophy, { className: "w-3.5 h-3.5 text-amber-400" }),
                  "Achievements"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono-tabular", children: [
                  achUnlocked,
                  " / ",
                  achTotal,
                  " (",
                  achPct,
                  "%)"
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 rounded-full overflow-hidden", style: { backgroundColor: "var(--android-surface-3)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "h-full rounded-full transition-all",
                  style: { width: `${achPct}%`, backgroundColor: "var(--android-accent)" }
                }
              ) })
            ] }),
            hltbEnabled && ((_c = game.addonData) == null ? void 0 : _c.hltbMainHours) ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-xs pt-1 border-t", style: { borderColor: "var(--android-border)" }, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 font-medium", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "w-3.5 h-3.5", style: { color: "var(--android-accent)" } }),
                "HowLongToBeat"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono-tabular", children: [
                "Main ",
                game.addonData.hltbMainHours,
                "h · 100% ",
                game.addonData.hltbCompletionistHours || "—",
                "h"
              ] })
            ] }) : null,
            duplicateHiderEnabled && copies.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 pt-1 border-t", style: { borderColor: "var(--android-border)" }, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs font-medium inline-flex items-center gap-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "w-3.5 h-3.5 text-emerald-400" }),
                copies.length,
                " Owned Copies"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: copies.map((copy, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "text-xs px-2.5 py-1.5 rounded-xl flex items-center justify-between",
                  style: { backgroundColor: "var(--android-surface-2)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-medium truncate", children: [
                      copy.library,
                      " · ",
                      copy.platform
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] opacity-75 shrink-0", children: copy.isInstalled ? "Installed" : "Owned" })
                  ]
                },
                `${copy.library}-${copy.platform}-${i}`
              )) })
            ] }),
            ludusaviEnabled && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-xs pt-1 border-t", style: { borderColor: "var(--android-border)" }, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1.5 font-medium", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(HardDrive, { className: "w-3.5 h-3.5 opacity-80" }),
                "Ludusavi Save Backup"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] opacity-80", children: ((_d = game.addonData) == null ? void 0 : _d.ludusaviBackedUp) ? "Backed up" : "Ready" })
            ] })
          ]
        }
      ),
      game.description && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold opacity-75", children: "About" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "text-xs opacity-90 leading-relaxed space-y-2",
            dangerouslySetInnerHTML: { __html: game.description }
          }
        )
      ] })
    ] });
  };

  if (androidUiStyle === "console-launcher") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: `h-screen w-screen overflow-hidden flex flex-col ${themeTokens.resolvedAppearance === "light" ? "android-theme-light" : themeTokens.resolvedAppearance === "amoled" ? "android-theme-amoled" : ""}`,
        style: cssVars,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            AndroidConsoleLauncher,
            {
              games: visibleGames,
              allGames: games,
              addons,
              isTablet,
              appearanceMode,
              onCycleAppearance: cycleAppearanceMode,
              onSwitchToMaterialHub: () => onChangeAndroidUiStyle("material-hub"),
              onOpenCameraOcr: () => {
                onChangeAndroidUiStyle("material-hub");
                setActiveTab("import");
                setImportSubView("ocr");
              },
              onSelectGameDetail: (game) => {
                setSelectedGameId(game.id);
                setPhoneSheetOpen(true);
              },
              onLaunchGame,
              onToggleFavorite
            }
          ),
          phoneSheetOpen && selectedGame && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4",
              onClick: () => setPhoneSheetOpen(false),
              children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "w-full max-w-lg max-h-[86vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-4 pb-safe border",
                  style: {
                    backgroundColor: "var(--android-surface-1)",
                    borderColor: "var(--android-border)",
                    color: "var(--android-text)"
                  },
                  onClick: (e) => e.stopPropagation(),
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-1.5 rounded-full mx-auto mb-3 opacity-30 bg-current" }),
                    renderGameDetailContent(selectedGame)
                  ]
                }
              )
            }
          )
        ]
      }
    );
  }

  const navDestinations = [
    { id: "library", label: "Library", icon: Library },
    { id: "crossplay", label: "Cross-Play", icon: Globe },
    { id: "platforms", label: "Platforms", icon: Gamepad2 },
    { id: "import", label: "Add & Import", icon: FolderInput },
    { id: "more", label: "Settings", icon: SlidersHorizontal }
  ];

  const platformShelfCatalog = [
    { id: "Steam", title: "Steam & Linux PC", subtitle: "Steam, Bazzite & Desktop Libraries" },
    { id: "Epic", title: "Epic & GOG / Heroic", subtitle: "Epic Games, GOG & Heroic Launcher" },
    { id: "Android", title: "Android Games", subtitle: "Installed APKs & Google Play" },
    { id: "Switch 2", title: "Nintendo Switch 2", subtitle: "Nintendo eShop & Nintendo Store" },
    { id: "Switch", title: "Nintendo Switch", subtitle: "Nintendo eShop & Cartridges" },
    { id: "Wii U", title: "Wii U", subtitle: "Wii U eShop & Discs" },
    { id: "New Nintendo 3DS", title: "New 3DS / N2DS", subtitle: "N3DS Exclusives & Virtual Console" },
    { id: "3DS", title: "Nintendo 3DS / 2DS", subtitle: "3DS eShop & Cartridges" },
    { id: "Wii", title: "Nintendo Wii", subtitle: "Wii Shop Channel & Discs" },
    { id: "DSi", title: "Nintendo DSi", subtitle: "Nintendo DSi Shop & DSiWare" }
  ];

  const shellContent = /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: `flex flex-col h-full w-full overflow-hidden ${themeTokens.resolvedAppearance === "light" ? "android-theme-light" : themeTokens.resolvedAppearance === "amoled" ? "android-theme-amoled" : ""}`,
      style: {
        ...cssVars,
        backgroundColor: "var(--android-bg)",
        color: "var(--android-text)"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "header",
          {
            className: "flex items-center justify-between gap-2 px-3 sm:px-4 min-h-[56px] pb-2 pt-safe border-b shrink-0",
            style: {
              backgroundColor: "var(--android-surface-1)",
              borderColor: "var(--android-border)",
              paddingTop: "max(env(safe-area-inset-top, 0px), var(--android-status-bar-fallback, 8px))"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: "/assets/applogo.png", alt: "", className: "w-6 h-6 object-contain shrink-0" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display font-extrabold text-sm sm:text-base tracking-tight truncate", children: "PlayniteGemiZite" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0 flex-wrap justify-end", children: [
                onAddGame && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: onAddGame,
                    className: "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap",
                    style: {
                      backgroundColor: "var(--android-surface-2)",
                      borderColor: "var(--android-border)",
                      color: "var(--android-text)"
                    },
                    title: "Add Game Manually",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "w-3.5 h-3.5", style: { color: "var(--android-accent)" } }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: "Add Game" })
                    ]
                  }
                ),
                onUpdateLibrary && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: onUpdateLibrary,
                    className: "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap",
                    style: {
                      backgroundColor: "var(--android-surface-2)",
                      borderColor: "var(--android-border)",
                      color: "var(--android-text)"
                    },
                    title: "Scan & Update Storefront Libraries",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "w-3.5 h-3.5", style: { color: "var(--android-accent)" } }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden md:inline", children: "Scan Libraries" })
                    ]
                  }
                ),
                onToggleShowCrossPlayLabels && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: onToggleShowCrossPlayLabels,
                    className: "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap",
                    style: {
                      backgroundColor: showCrossPlayLabels ? "var(--android-accent-soft)" : "var(--android-surface-2)",
                      borderColor: showCrossPlayLabels ? "var(--android-accent)" : "var(--android-border)",
                      color: showCrossPlayLabels ? "var(--android-accent)" : "var(--android-text-muted)"
                    },
                    title: "Toggle Cross-Play & Cross-Save Labels (Off by default)",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "w-3.5 h-3.5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "hidden lg:inline", children: [
                        "Cross-Play Labels: ",
                        showCrossPlayLabels ? "On" : "Off"
                      ] })
                    ]
                  }
                ),
                onOpenExportModal && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: onOpenExportModal,
                    className: "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap",
                    style: {
                      backgroundColor: "var(--android-surface-2)",
                      borderColor: "var(--android-border)",
                      color: "var(--android-text)"
                    },
                    title: "Export Library & Cross-Play Matrix",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "w-3.5 h-3.5", style: { color: "var(--android-accent)" } }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden md:inline", children: "Export" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: cycleAppearanceMode,
                    className: "min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl border hover:bg-current/5 transition-colors",
                    style: {
                      backgroundColor: "var(--android-surface-2)",
                      borderColor: "var(--android-border)"
                    },
                    title: `Appearance: ${appearanceMode}`,
                    "aria-label": "Switch Appearance Mode",
                    children: themeTokens.resolvedAppearance === "light" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: "w-4 h-4" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => onChangeAndroidUiStyle("console-launcher"),
                    className: "min-h-[38px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border whitespace-nowrap",
                    style: {
                      backgroundColor: "var(--android-accent-soft)",
                      borderColor: "var(--android-border)",
                      color: "var(--android-accent)"
                    },
                    title: "Switch to Fullscreen Console Launcher",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "w-4 h-4" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: "Launcher" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-center p-0.5 rounded-xl border",
                    style: {
                      backgroundColor: "var(--android-surface-2)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          onClick: () => onChangeShellExperience("android-phone"),
                          className: "min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center",
                          style: {
                            backgroundColor: shellExperience === "android-phone" ? "var(--android-accent)" : "transparent",
                            color: shellExperience === "android-phone" ? "var(--android-accent-fg)" : "inherit"
                          },
                          title: "Phone Layout",
                          "aria-label": "Phone Layout",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "w-3.5 h-3.5" })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          onClick: () => onChangeShellExperience("android-tablet"),
                          className: "min-w-[32px] min-h-[32px] rounded-lg flex items-center justify-center",
                          style: {
                            backgroundColor: shellExperience === "android-tablet" ? "var(--android-accent)" : "transparent",
                            color: shellExperience === "android-tablet" ? "var(--android-accent-fg)" : "inherit"
                          },
                          title: "Tablet Split-Pane Layout",
                          "aria-label": "Tablet Layout",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Tablet, { className: "w-3.5 h-3.5" })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          onClick: () => onChangeShellExperience("desktop"),
                          className: "min-h-[32px] px-2 rounded-lg flex items-center justify-center gap-1 text-[11px] font-semibold",
                          title: "Switch to Full Desktop Playnite Interface",
                          "aria-label": "Full Desktop View",
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { className: "w-3.5 h-3.5" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden xl:inline", children: "Desktop UI" })
                          ]
                        }
                      )
                    ]
                  }
                )
              ] })
            ]
          }
        ),
        pendingSharePayload && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "px-4 py-2.5 border-b flex items-center justify-between gap-3 shrink-0",
            style: {
              backgroundColor: "var(--android-accent-soft)",
              borderColor: "var(--android-accent)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 text-xs", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-bold", children: "Shared Nintendo Receipt Received" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "opacity-80 ml-1.5 truncate", children: pendingSharePayload.subject || pendingSharePayload.fileName || "Ready to import" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: () => {
                      onOpenNintendoImporter(pendingSharePayload.text || "");
                      onClearPendingShare();
                    },
                    className: "min-h-[36px] px-3 rounded-lg text-xs font-bold",
                    style: { backgroundColor: "var(--android-accent)", color: "var(--android-accent-fg)" },
                    children: "Import Now"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: onClearPendingShare,
                    className: "min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg",
                    "aria-label": "Dismiss shared item",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "w-4 h-4" })
                  }
                )
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-h-0 flex overflow-hidden", children: [
          isTablet && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "aside",
            {
              className: "w-[88px] border-r flex flex-col items-center py-3 gap-2 shrink-0",
              style: {
                backgroundColor: "var(--android-surface-1)",
                borderColor: "var(--android-border)"
              },
              children: navDestinations.map((dest) => {
                const Icon2 = dest.icon;
                const active = activeTab === dest.id;
                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => {
                      setActiveTab(dest.id);
                      if (dest.id === "more") setMoreSubView("menu");
                      if (dest.id === "import") setImportSubView("hub");
                    },
                    className: "w-18 px-2 py-2.5 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors",
                    style: {
                      backgroundColor: active ? "var(--android-accent-soft)" : "transparent",
                      color: active ? "var(--android-accent)" : "var(--android-text-muted)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Icon2, { className: "w-5 h-5" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-semibold text-center leading-tight", children: dest.label })
                    ]
                  },
                  dest.id
                );
              })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 min-h-0 flex overflow-hidden", children: [
            activeTab === "library" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 flex overflow-hidden", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 flex flex-col overflow-hidden", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3.5 pt-3 pb-2 space-y-2.5 shrink-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Search, { className: "w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 opacity-60 pointer-events-none" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "search",
                        value: searchQuery,
                        onChange: (e) => setSearchQuery(e.target.value),
                        placeholder: `Search ${visibleGames.length} games, platforms, storefronts...`,
                        className: "w-full min-h-[44px] pl-10 pr-4 rounded-2xl border text-sm outline-none",
                        style: {
                          backgroundColor: "var(--android-surface-1)",
                          borderColor: "var(--android-border)",
                          color: "var(--android-text)"
                        }
                      }
                    )
                  ] }),
                  platformDrillFilter && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between text-xs px-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold", children: [
                      "Showing platform: ",
                      platformDrillFilter
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        onClick: () => setPlatformDrillFilter(null),
                        className: "underline font-medium",
                        style: { color: "var(--android-accent)" },
                        children: "Clear filter"
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar", children: [
                    { id: "all", label: "All" },
                    { id: "installed", label: "Installed" },
                    { id: "favorites", label: "Favorites" },
                    { id: "pc", label: "PC / Linux" },
                    { id: "android", label: "Android" },
                    { id: "nintendo", label: "Nintendo" }
                  ].map((f) => {
                    const active = quickFilter === f.id;
                    return /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        onClick: () => setQuickFilter(f.id),
                        className: "min-h-[38px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors",
                        style: {
                          backgroundColor: active ? "var(--android-accent)" : "var(--android-surface-1)",
                          color: active ? "var(--android-accent-fg)" : "var(--android-text)",
                          borderColor: active ? "transparent" : "var(--android-border)"
                        },
                        children: f.label
                      },
                      f.id
                    );
                  }) })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-y-auto px-3.5 pb-4", children: visibleGames.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "mt-6 p-6 rounded-3xl border text-center space-y-3 max-w-xl mx-auto",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-base font-bold", children: games.length === 0 ? "Your Game Library Is Empty" : "No Matching Games" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-75 leading-relaxed", children: games.length === 0 ? "Add games manually, scan your storefront libraries (Steam, Epic, GOG, itch.io, Heroic, Lutris), import emulated ROMs, scan installed Android apps, or restore a backup." : "Clear your search or filter above to see your games." }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-center gap-2 pt-1", children: [
                        onAddGame && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: onAddGame,
                            className: "min-h-[42px] px-4 rounded-xl text-xs font-bold flex items-center gap-1.5",
                            style: {
                              backgroundColor: "var(--android-accent)",
                              color: "var(--android-accent-fg)"
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "w-4 h-4" }),
                              "Add Game Manually"
                            ]
                          }
                        ),
                        onUpdateLibrary && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: onUpdateLibrary,
                            className: "min-h-[42px] px-4 rounded-xl text-xs font-semibold border flex items-center gap-1.5",
                            style: {
                              backgroundColor: "var(--android-surface-2)",
                              borderColor: "var(--android-border)"
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "w-3.5 h-3.5" }),
                              "Scan Storefront Libraries"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            onClick: () => setActiveTab("import"),
                            className: "min-h-[42px] px-4 rounded-xl text-xs font-semibold border",
                            style: {
                              backgroundColor: "var(--android-surface-2)",
                              borderColor: "var(--android-border)"
                            },
                            children: "All Import Options"
                          }
                        )
                      ] })
                    ]
                  }
                ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: `grid gap-3 ${isTablet ? "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" : "grid-cols-2"}`,
                    children: visibleGames.map((game) => {
                      const isSelected = (selectedGame == null ? void 0 : selectedGame.id) === game.id;
                      const copiesCount = duplicateHiderEnabled ? getAllOwnedCopiesForGame(game, games).length : 1;
                      const cp = showCrossPlayLabels ? resolveGameCrossPlayProfile(game, games) : null;
                      const cpBadge = cp ? getCrossPlayTierMeta(cp.tier) : null;
                      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          onClick: () => {
                            setSelectedGameId(game.id);
                            if (!isTablet) setPhoneSheetOpen(true);
                          },
                          className: "android-card-perf group text-left rounded-2xl overflow-hidden border transition-transform active:scale-[0.98] flex flex-col",
                          style: {
                            backgroundColor: "var(--android-surface-1)",
                            borderColor: isTablet && isSelected ? "var(--android-accent)" : "var(--android-border)",
                            boxShadow: isTablet && isSelected ? "0 0 0 1px var(--android-accent)" : "none"
                          },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "div",
                              {
                                className: "relative aspect-[3/4] w-full overflow-hidden",
                                style: { backgroundColor: "var(--android-surface-2)" },
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "img",
                                    {
                                      src: !isLegacyWrongBoxartUrl(game.coverImage)
                                        ? game.coverImage
                                        : generateCleanGameCoverDataUri(
                                            game.name,
                                            game.library,
                                            game.platforms[0] || "",
                                            !isLegacyWrongBoxartUrl(game.icon) ? game.icon : undefined
                                          ),
                                      alt: game.name,
                                      loading: "lazy",
                                      decoding: "async",
                                      referrerPolicy: "no-referrer",
                                      onError: (e) => {
                                        (e.target as HTMLImageElement).src = generateCleanGameCoverDataUri(
                                          game.name,
                                          game.library,
                                          game.platforms[0] || "",
                                          !isLegacyWrongBoxartUrl(game.icon) ? game.icon : undefined
                                        );
                                      },
                                      className: "w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                                    }
                                  ),
                                  showCrossPlayLabels && cp && cp.tier !== "single-player" && cpBadge && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "span",
                                    {
                                      className: `absolute top-2 left-2 px-1.5 py-0.5 rounded text-[10px] font-bold border backdrop-blur-sm ${cpBadge.textColorClass} ${cpBadge.bgColorClass} ${cpBadge.borderColorClass}`,
                                      children: cpBadge.shortLabel
                                    }
                                  ),
                                  game.favorite && /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "w-4 h-4 fill-amber-400 text-amber-400 absolute top-2 right-2 drop-shadow" })
                                ]
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-2.5 space-y-1", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-xs font-bold leading-snug line-clamp-1", children: game.name }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                "div",
                                {
                                  className: "text-[11px] truncate font-mono-tabular",
                                  style: { color: "var(--android-text-muted)" },
                                  children: [
                                    game.platforms[0] || game.library,
                                    " · ",
                                    formatPlaytime(game.playtime),
                                    copiesCount > 1 ? ` · ${copiesCount}x` : ""
                                  ]
                                }
                              )
                            ] })
                          ]
                        },
                        game.id
                      );
                    })
                  }
                ) })
              ] }),
              isTablet && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "aside",
                {
                  className: "w-[350px] lg:w-[400px] border-l overflow-y-auto p-4 shrink-0",
                  style: {
                    backgroundColor: "var(--android-surface-1)",
                    borderColor: "var(--android-border)"
                  },
                  children: selectedGame ? renderGameDetailContent(selectedGame) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full flex items-center justify-center text-xs opacity-65 text-center px-4", children: "Select a game to view details, launch options, and metadata." })
                }
              )
            ] }),
            activeTab === "crossplay" && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-w-0 flex overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              CrossPlayHubView,
              {
                games,
                onNavigateBack: () => setActiveTab("library"),
                onSelectGame: (id) => {
                  setSelectedGameId(id);
                  setActiveTab("library");
                },
                onPlayOrInstall: onLaunchGame,
                onOpenExportModal: () => {
                  if (onOpenExportModal) onOpenExportModal();
                },
                onUpdateGameCrossPlay: (gameId, profile, summaryNote) => {
                  if (onUpdateGameCrossPlay) onUpdateGameCrossPlay(gameId, profile, summaryNote);
                }
              }
            ) }),
            activeTab === "platforms" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold", children: "Platforms & Storefronts" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-75 mt-0.5", children: "Filter your library by platform or launch an emulator." })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: `grid gap-3 ${isTablet ? "grid-cols-3" : "grid-cols-2"}`, children: platformShelfCatalog.map((shelf) => {
                const count = games.filter(
                  (g) => g.platforms.some((p) => p.toLowerCase().includes(shelf.id.toLowerCase())) || g.library.toLowerCase().includes(shelf.id.toLowerCase())
                ).length;
                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => {
                      setPlatformDrillFilter(shelf.id);
                      setQuickFilter("all");
                      setActiveTab("library");
                    },
                    className: "p-3.5 rounded-2xl border text-left space-y-1.5 active:scale-[0.98] transition-transform",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display text-sm font-bold truncate", children: shelf.title }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono-tabular text-xs font-bold", style: { color: "var(--android-accent)" }, children: count })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-70 truncate", children: shelf.subtitle })
                    ]
                  },
                  shelf.id
                );
              }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5 pt-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "font-display text-sm font-bold", children: "Emulators" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2.5", children: KNOWN_ANDROID_EMULATORS.slice(0, 8).map((emu) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-3 rounded-2xl border flex items-center justify-between gap-3",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold truncate", children: emu.label }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-70 truncate", children: emu.systems.join(" · ") })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          onClick: async () => {
                            const res = await launchAndroidApp(emu.packageName);
                            onNotify(res.message, res.launched ? "Update" : "Info");
                          },
                          className: "min-h-[38px] px-3 rounded-xl text-xs font-semibold border shrink-0",
                          style: {
                            backgroundColor: "var(--android-surface-2)",
                            borderColor: "var(--android-border)"
                          },
                          children: "Open"
                        }
                      )
                    ]
                  },
                  emu.packageName
                )) })
              ] })
            ] }),
            activeTab === "import" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-h-0 flex flex-col overflow-hidden", children: [
              importSubView === "hub" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold", children: "Add & Import Games" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `grid gap-3 ${isTablet ? "grid-cols-2" : "grid-cols-1"}`, children: [
                  onAddGame && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: onAddGame,
                      className: "p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
                              style: { backgroundColor: "var(--android-accent-soft)", color: "var(--android-accent)" },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "w-5 h-5" })
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Add Game Manually" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 mt-0.5", children: "Create a game entry with custom platform, runner, executable, or ROM path." })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    }
                  ),
                  onUpdateLibrary && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => {
                        onUpdateLibrary();
                      },
                      className: "p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
                              style: { backgroundColor: "var(--android-accent-soft)", color: "var(--android-accent)" },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "w-5 h-5" })
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Connect & Scan Storefront Libraries" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 mt-0.5", children: "Sign into GOG.com, Steam, Epic Games, or itch.io and scan your libraries." })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    }
                  ),
                  onOpenEmulatorsModal && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: onOpenEmulatorsModal,
                      className: "p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-purple-500/15 text-purple-400",
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cpu, { className: "w-5 h-5" })
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Emulators & ROM Import" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 mt-0.5", children: "Configure emulators and import ROM files into your library." })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => setImportSubView("device-scan"),
                      className: "p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-emerald-500/15 text-emerald-400", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { className: "w-5 h-5" }) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Scan Installed Android Apps" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 mt-0.5", children: "Detect installed Android games and emulators on this device." })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => onOpenNintendoImporter(),
                      className: "p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 bg-rose-500/15 text-rose-400", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "w-5 h-5" }) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Nintendo Library Import" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 mt-0.5", children: "Import Nintendo eShop, Nintendo Store, Wii Shop Channel, and DSi Shop games." })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => setImportSubView("ocr"),
                      className: "p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
                              style: { backgroundColor: "var(--android-accent-soft)", color: "var(--android-accent)" },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "w-5 h-5" })
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Camera OCR Scanner" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 mt-0.5", children: "Scan console download screens or physical game covers and shelf spines." })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => {
                        setActiveTab("more");
                        setMoreSubView("backup");
                      },
                      className: "p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-11 h-11 rounded-2xl flex items-center justify-center shrink-0",
                              style: { backgroundColor: "var(--android-accent-soft)", color: "var(--android-accent)" },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Cloud, { className: "w-5 h-5" })
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Import Backup or Cloud Sync" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 mt-0.5", children: "Restore a Playnite backup JSON or sync with Linux Desktop, Google Drive, or Nextcloud." })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    }
                  )
                ] })
              ] }),
              importSubView === "ocr" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-h-0 flex flex-col", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "px-3 py-2 border-b flex items-center gap-2 shrink-0",
                    style: { borderColor: "var(--android-border)" },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => setImportSubView("hub"),
                        className: "min-h-[40px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1 hover:bg-current/5",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "w-4 h-4" }),
                          "Back to Add & Import"
                        ]
                      }
                    )
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-h-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  CameraOcrModal,
                  {
                    embedded: true,
                    existingGames: games,
                    onImportGames: (newGames, cands) => {
                      onImportOcrGames(newGames, cands);
                      setImportSubView("hub");
                      setActiveTab("library");
                    }
                  }
                ) })
              ] }),
              importSubView === "device-scan" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setImportSubView("hub"),
                    className: "min-h-[40px] px-2.5 -ml-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "w-4 h-4" }),
                      "Back to Add & Import"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-4 rounded-2xl border space-y-3",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-base font-bold", children: "Installed Android Games & Emulators" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-75 leading-relaxed", children: "Scans installed Android games and emulator apps (RetroArch, Dolphin, Lime3DS/Azahar, melonDS, PPSSPP, NetherSX2, DuckStation) on this device." }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "button",
                        {
                          onClick: handleRunAndroidDeviceScan,
                          disabled: scanningDevice,
                          className: "min-h-[44px] px-4 rounded-xl text-xs font-bold flex items-center gap-2",
                          style: {
                            backgroundColor: "var(--android-accent)",
                            color: "var(--android-accent-fg)"
                          },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: `w-4 h-4 ${scanningDevice ? "animate-spin" : ""}` }),
                            "Scan This Device"
                          ]
                        }
                      ) })
                    ]
                  }
                ),
                scannedApps.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-bold", children: [
                      "Discovered Apps (",
                      scannedApps.length,
                      ")"
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: () => {
                          onImportAndroidApps(scannedApps);
                          setActiveTab("library");
                        },
                        className: "min-h-[40px] px-3.5 rounded-xl text-xs font-bold",
                        style: {
                          backgroundColor: "var(--android-accent)",
                          color: "var(--android-accent-fg)"
                        },
                        children: [
                          "Import All (",
                          scannedApps.length,
                          ")"
                        ]
                      }
                    )
                  ] }),
                  scannedApps.map((app) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "p-3 rounded-2xl border flex items-center justify-between gap-3",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-semibold truncate", children: app.label }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px] opacity-70 font-mono-tabular truncate", children: [
                            app.packageName,
                            " · ",
                            app.isEmulator ? "Emulator" : "Android Game"
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            onClick: () => onImportAndroidApps([app]),
                            className: "min-h-[40px] px-3 rounded-xl text-xs font-semibold border shrink-0",
                            style: { borderColor: "var(--android-border)" },
                            children: "Add"
                          }
                        )
                      ]
                    },
                    app.packageName
                  ))
                ] })
              ] })
            ] }),
            activeTab === "more" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-h-0 flex flex-col overflow-hidden", children: [
              moreSubView === "menu" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-2.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pb-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-lg font-bold", children: "Settings, Add-ons & Sync" }) }),
                onToggleShowCrossPlayLabels && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "w-full p-4 rounded-2xl border flex items-center justify-between gap-3",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                            style: { backgroundColor: "var(--android-accent-soft)", color: "var(--android-accent)" },
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "w-5 h-5" })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold truncate", children: "Cross-Play & Cross-Save Labels" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-70 truncate mt-0.5", children: "Show cross-play, cross-save, and cross-progression badges on game cards" })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          onClick: onToggleShowCrossPlayLabels,
                          className: "min-h-[38px] px-4 rounded-xl text-xs font-bold border shrink-0",
                          style: {
                            backgroundColor: showCrossPlayLabels ? "var(--android-accent)" : "var(--android-surface-2)",
                            color: showCrossPlayLabels ? "var(--android-accent-fg)" : "var(--android-text)",
                            borderColor: showCrossPlayLabels ? "transparent" : "var(--android-border)"
                          },
                          children: showCrossPlayLabels ? "On" : "Off"
                        }
                      )
                    ]
                  }
                ),
                [
                  {
                    id: "backup",
                    title: "Backup, Restore & Cross-Device Sync",
                    subtitle: `Google Drive · Nextcloud WebDAV · Linux Desktop`,
                    icon: Cloud
                  },
                  {
                    id: "addons",
                    title: "Add-ons & Extensions",
                    subtitle: `${pextAddons.filter((a) => a.enabled).length} active extensions`,
                    icon: Puzzle
                  },
                  {
                    id: "appearance",
                    title: "Appearance & Themes",
                    subtitle: `Theme: ${appearanceMode} · Adapter: ${themeAdaptationMode}`,
                    icon: Palette
                  },
                  {
                    id: "stats",
                    title: "Library Statistics",
                    subtitle: `${games.length} total games · ${formatPlaytime(games.reduce((s, g) => s + g.playtime, 0))} logged`,
                    icon: ChartColumn
                  },
                  {
                    id: "controller",
                    title: "Controller & Gamepad",
                    subtitle: controllerInfo.connected ? controllerInfo.name : "Gamepad navigation & button mapping",
                    icon: Gamepad2
                  }
                ].map((item) => {
                  const Icon2 = item.icon;
                  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => setMoreSubView(item.id),
                      className: "w-full p-4 rounded-2xl border text-left flex items-center justify-between gap-3 active:scale-[0.99] transition-transform",
                      style: {
                        backgroundColor: "var(--android-surface-1)",
                        borderColor: "var(--android-border)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3.5 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                              style: { backgroundColor: "var(--android-accent-soft)", color: "var(--android-accent)" },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon2, { className: "w-5 h-5" })
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold truncate", children: item.title }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-70 truncate mt-0.5", children: item.subtitle })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "w-5 h-5 opacity-50 shrink-0" })
                      ]
                    },
                    item.id
                  );
                })
              ] }),
              moreSubView === "backup" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-h-0 flex flex-col", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-3 py-2 border-b shrink-0", style: { borderColor: "var(--android-border)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setMoreSubView("menu"),
                    className: "min-h-[40px] px-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "w-4 h-4" }),
                      "Back to Settings"
                    ]
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-h-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  BackupSyncCenter,
                  {
                    embedded: true,
                    sourceDevice: "android",
                    games,
                    addons,
                    emulators,
                    settingsPayload,
                    syncPolicy,
                    onUpdateSyncPolicy,
                    onApplySyncedState,
                    onNotify,
                    nextcloudConfig,
                    onUpdateNextcloudConfig,
                    linuxPeerUrl,
                    onUpdateLinuxPeerUrl
                  }
                ) })
              ] }),
              moreSubView === "addons" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => setMoreSubView("menu"),
                      className: "min-h-[40px] px-2.5 -ml-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "w-4 h-4" }),
                        "Back to Settings"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => {
                        var _a2;
                        return (_a2 = addonUploadRef.current) == null ? void 0 : _a2.click();
                      },
                      className: "min-h-[40px] px-3.5 rounded-xl text-xs font-bold flex items-center gap-1.5",
                      style: { backgroundColor: "var(--android-accent)", color: "var(--android-accent-fg)" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { className: "w-3.5 h-3.5" }),
                        "Import .pext / .pthm"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      ref: addonUploadRef,
                      type: "file",
                      accept: ".pext,.pthm,.yaml,.yml,.xaml",
                      onChange: handleUploadCustomAddonFile,
                      className: "hidden"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "font-display text-base font-bold", children: [
                    "Add-ons & Extensions (",
                    pextAddons.length,
                    ")"
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2.5", children: pextAddons.map((addon) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-3.5 rounded-2xl border flex items-start justify-between gap-3",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0 space-y-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-sm font-bold", children: [
                          addon.name,
                          " ",
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono-tabular text-[11px] font-normal opacity-65", children: [
                            "v",
                            addon.version
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-75 leading-relaxed", children: addon.description }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px] opacity-60 font-mono-tabular", children: [
                          addon.packageFormat,
                          " · ",
                          addon.author
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          onClick: () => onToggleAddonEnabled(addon.id),
                          className: "min-h-[40px] px-3.5 rounded-xl text-xs font-bold shrink-0 border",
                          style: {
                            backgroundColor: addon.enabled ? "var(--android-accent)" : "transparent",
                            color: addon.enabled ? "var(--android-accent-fg)" : "var(--android-text)",
                            borderColor: addon.enabled ? "transparent" : "var(--android-border)"
                          },
                          children: addon.enabled ? "Enabled" : "Disabled"
                        }
                      )
                    ]
                  },
                  addon.id
                )) })
              ] }),
              moreSubView === "appearance" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setMoreSubView("menu"),
                    className: "min-h-[40px] px-2.5 -ml-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "w-4 h-4" }),
                      "Back to Settings"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-4 rounded-2xl border space-y-3",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Appearance Mode" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2", children: [
                        { id: "system", label: "Follow System" },
                        { id: "dark", label: "Dark Mode" },
                        { id: "amoled", label: "AMOLED Black" },
                        { id: "light", label: "Light Mode" }
                      ].map((opt) => {
                        const active = appearanceMode === opt.id;
                        return /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            onClick: () => onChangeAppearanceMode(opt.id),
                            className: "min-h-[44px] px-3 rounded-xl text-xs font-semibold border",
                            style: {
                              backgroundColor: active ? "var(--android-accent)" : "transparent",
                              color: active ? "var(--android-accent-fg)" : "inherit",
                              borderColor: active ? "transparent" : "var(--android-border)"
                            },
                            children: opt.label
                          },
                          opt.id
                        );
                      }) })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-4 rounded-2xl border space-y-3",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Interface Layout" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: () => onChangeAndroidUiStyle("material-hub"),
                            className: "min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left",
                            style: {
                              backgroundColor: androidUiStyle === "material-hub" ? "var(--android-accent-soft)" : "transparent",
                              borderColor: androidUiStyle === "material-hub" ? "var(--android-accent)" : "var(--android-border)"
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold", children: "Tablet / Phone Hub" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-75", children: "Touch & split-pane view" })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: () => onChangeAndroidUiStyle("console-launcher"),
                            className: "min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left",
                            style: {
                              backgroundColor: androidUiStyle === "console-launcher" ? "var(--android-accent-soft)" : "transparent",
                              borderColor: androidUiStyle === "console-launcher" ? "var(--android-accent)" : "var(--android-border)"
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold", children: "Console Launcher" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-75", children: "Gamepad carousel mode" })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: () => onChangeShellExperience("desktop"),
                            className: "min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left",
                            style: {
                              backgroundColor: "transparent",
                              borderColor: "var(--android-border)"
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold", children: "Full Desktop UI" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-75", children: "Classic multi-column Playnite layout" })
                            ]
                          }
                        )
                      ] })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-4 rounded-2xl border space-y-3",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Playnite Themes (.pthm)" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            onClick: () => {
                              var _a2;
                              return (_a2 = addonUploadRef.current) == null ? void 0 : _a2.click();
                            },
                            className: "min-h-[38px] px-3 rounded-xl border text-xs font-semibold shrink-0",
                            style: { borderColor: "var(--android-border)" },
                            children: "Import .pthm"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "input",
                          {
                            ref: addonUploadRef,
                            type: "file",
                            accept: ".pthm,.xaml",
                            onChange: handleUploadCustomAddonFile,
                            className: "hidden"
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-2", children: [
                        {
                          id: "full-palette",
                          title: "Full Palette",
                          desc: "Maps .pthm surfaces, borders & accent"
                        },
                        {
                          id: "accent-tint-only",
                          title: "Accent & Tint Only",
                          desc: "Keeps Dark/AMOLED/Light canvas intact"
                        },
                        {
                          id: "native-material3",
                          title: "Native Material 3",
                          desc: "Standard Material 3 colors"
                        }
                      ].map((mode) => {
                        const active = themeAdaptationMode === mode.id;
                        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: () => onChangeThemeAdaptationMode(mode.id),
                            className: "p-3 rounded-xl border text-left",
                            style: {
                              backgroundColor: active ? "var(--android-accent-soft)" : "transparent",
                              borderColor: active ? "var(--android-accent)" : "var(--android-border)"
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold", children: mode.title }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-75 mt-0.5", children: mode.desc })
                            ]
                          },
                          mode.id
                        );
                      }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "label",
                        {
                          className: "flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer",
                          style: { borderColor: "var(--android-border)", backgroundColor: "var(--android-surface-2)" },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold", children: "Automatic Contrast Guard" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "opacity-75 font-mono-tabular mt-0.5", children: [
                                "Accent Contrast: ",
                                themeTokens.contrastRatioAccentOnSurface,
                                ":1"
                              ] })
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "input",
                              {
                                type: "checkbox",
                                checked: enforceContrastGuard,
                                onChange: (e) => onChangeEnforceContrastGuard(e.target.checked),
                                className: "w-5 h-5 accent-sky-400"
                              }
                            )
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 pt-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold opacity-80", children: "Installed Themes" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2", children: themeAddons.map((t) => {
                          const isActive = activeThemeId === t.id || !activeThemeId && t.enabled;
                          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "button",
                            {
                              onClick: () => onSelectThemeAddon(t.id),
                              className: "p-3 rounded-xl border text-left flex items-center justify-between gap-2",
                              style: {
                                backgroundColor: isActive ? "var(--android-accent-soft)" : "transparent",
                                borderColor: isActive ? "var(--android-accent)" : "var(--android-border)"
                              },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold truncate", children: t.name }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-70 truncate", children: t.author })
                                ] }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 shrink-0", children: [
                                  t.themePalette && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      "span",
                                      {
                                        className: "w-4 h-4 rounded-full border border-white/25",
                                        style: { backgroundColor: t.themePalette.mainColorDark }
                                      }
                                    ),
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      "span",
                                      {
                                        className: "w-4 h-4 rounded-full border border-white/25",
                                        style: { backgroundColor: t.themePalette.glyphAccent }
                                      }
                                    )
                                  ] }),
                                  isActive && /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "w-4 h-4 ml-1", style: { color: "var(--android-accent)" } })
                                ] })
                              ]
                            },
                            t.id
                          );
                        }) })
                      ] })
                    ]
                  }
                )
              ] }),
              moreSubView === "stats" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setMoreSubView("menu"),
                    className: "min-h-[40px] px-2.5 -ml-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "w-4 h-4" }),
                      "Back to Settings"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-3", children: [
                  { label: "Total Games", val: String(games.length) },
                  { label: "Installed", val: String(games.filter((g) => g.isInstalled).length) },
                  { label: "Favorites", val: String(games.filter((g) => g.favorite).length) },
                  { label: "Total Playtime", val: formatPlaytime(games.reduce((s, g) => s + g.playtime, 0)) }
                ].map((stat) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-3.5 rounded-2xl border",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] opacity-70", children: stat.label }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-mono-tabular text-xl font-bold mt-1", children: stat.val })
                    ]
                  },
                  stat.label
                )) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-4 rounded-2xl border space-y-2.5",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Breakdown by Storefront / Library" }),
                      games.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-70", children: "No games in library yet." }) : Object.entries(
                        (games as any[]).reduce((acc: Record<string, number>, g: any) => {
                          acc[g.library] = (acc[g.library] || 0) + 1;
                          return acc;
                        }, {} as Record<string, number>)
                      ).sort((a: any, b: any) => b[1] - a[1]).map(([lib, count]: [string, any]) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between text-xs", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: lib }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono-tabular font-semibold", children: count })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5 rounded-full overflow-hidden", style: { backgroundColor: "var(--android-surface-3)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "h-full rounded-full",
                            style: {
                              width: `${Math.round(count / Math.max(1, games.length) * 100)}%`,
                              backgroundColor: "var(--android-accent)"
                            }
                          }
                        ) })
                      ] }, lib))
                    ]
                  }
                )
              ] }),
              moreSubView === "controller" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-4 space-y-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => setMoreSubView("menu"),
                    className: "min-h-[40px] px-2.5 -ml-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronLeft, { className: "w-4 h-4" }),
                      "Back to Settings"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-4 rounded-2xl border space-y-2",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Controller Status" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-80", children: controllerInfo.connected ? `Connected: ${controllerInfo.name} (${controllerInfo.buttonCount} buttons) · Last input: ${controllerInfo.lastAction || "Press any button"}` : "No gamepad detected. Pair a Bluetooth or USB controller (Xbox, DualSense, Switch Pro, 8BitDo, Backbone) and press any button." })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "p-4 rounded-2xl border space-y-2",
                    style: {
                      backgroundColor: "var(--android-surface-1)",
                      borderColor: "var(--android-border)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-display text-sm font-bold", children: "Gamepad Shortcuts" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs", children: [
                        ["A / Cross", "Select or Launch Game"],
                        ["B / Circle", "Back / Close Sheet"],
                        ["Y / Triangle", "Switch to Console Launcher Mode"],
                        ["L1 / R1", "Previous / Next Navigation Section"]
                      ].map(([k, v]) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "flex items-center justify-between gap-2 p-2.5 rounded-xl border",
                          style: { borderColor: "var(--android-border)", backgroundColor: "var(--android-surface-2)" },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono-tabular font-bold", style: { color: "var(--android-accent)" }, children: k }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "opacity-80", children: v })
                          ]
                        },
                        k
                      )) })
                    ]
                  }
                )
              ] })
            ] })
          ] })
        ] }),
        !isTablet && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "nav",
          {
            "aria-label": "Primary Android Navigation",
            className: "min-h-[60px] py-1 pb-safe border-t grid grid-cols-5 items-center shrink-0",
            style: {
              backgroundColor: "var(--android-surface-1)",
              borderColor: "var(--android-border)"
            },
            children: navDestinations.map((dest) => {
              const Icon2 = dest.icon;
              const active = activeTab === dest.id;
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => {
                    setActiveTab(dest.id);
                    if (dest.id === "more") setMoreSubView("menu");
                    if (dest.id === "import") setImportSubView("hub");
                  },
                  className: "min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors",
                  style: {
                    color: active ? "var(--android-accent)" : "var(--android-text-muted)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon2, { className: "w-5 h-5" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-semibold tracking-tight", children: dest.label })
                  ]
                },
                dest.id
              );
            })
          }
        ),
        !isTablet && phoneSheetOpen && selectedGame && /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center",
            onClick: () => setPhoneSheetOpen(false),
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "w-full max-w-lg max-h-[86vh] overflow-y-auto rounded-t-3xl p-4 pb-safe border-t shadow-2xl",
                style: {
                  backgroundColor: "var(--android-surface-1)",
                  borderColor: "var(--android-border)",
                  color: "var(--android-text)"
                },
                onClick: (e) => e.stopPropagation(),
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-10 h-1.5 rounded-full mx-auto mb-3 opacity-30 bg-current" }),
                  renderGameDetailContent(selectedGame)
                ]
              }
            )
          }
        )
      ]
    }
  );

  const isWideDesktopBrowser = typeof window !== "undefined" && window.innerWidth >= 900 && !isNativeAndroidRuntime();
  if (shellExperience === "android-phone" && isWideDesktopBrowser) {
    return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-screen w-screen bg-[#060912] flex items-center justify-center p-4 overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "w-[412px] h-[860px] max-h-[94vh] rounded-[36px] overflow-hidden border-[6px] border-slate-800 shadow-2xl relative",
        children: shellContent
      }
    ) });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-screen w-screen overflow-hidden", children: shellContent });
}

export { AndroidExperienceShell };
export default AndroidExperienceShell;

