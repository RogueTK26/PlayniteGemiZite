import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { Copy, Download, Filter, Globe, Image, Layers, Library, Play, Plus, RefreshCw, Sparkles, Terminal, Trash2, X } from 'lucide-react';
import { buildBazziteLaunchCommand, buildDesktopFileEntry, buildSteamShortcutsVdfPreview } from '../utils/bazziteCommand';
import { resolveGameCrossPlayProfile, fetchLiveCrossPlayIntelFromPCGamingWiki } from '../utils/crossPlayEngine';
import {
  fetchRealGameArtworkOnline,
  generateCleanGameCoverDataUri,
  generateCleanGameHeroDataUri,
  sanitizeGameArtwork
} from '../utils/coverArtResolver';

const COMPLETION_STATUSES$1 = [
  "Not Played",
  "Plan to Play",
  "Playing",
  "Played",
  "Beaten",
  "Completed",
  "On Hold",
  "Abandoned"
];
const LIBRARIES = [
  "Steam",
  "Microsoft Store / Xbox",
  "itch.io",
  "Epic Games Launcher",
  "Heroic",
  "Lutris",
  "Flatpak",
  "EmuDeck",
  "Waydroid",
  "Distrobox",
  "AppImage",
  "Playnite"
];
const RUNNER_TYPES = [
  "GE-Proton",
  "UMU-Launcher",
  "Proton-Experimental",
  "Epic-Launcher-UMU",
  "Itch-Sandbox",
  "Wine-GE",
  "Native-Linux",
  "Flatpak",
  "AppImage",
  "Waydroid",
  "Distrobox",
  "EmuDeck"
];
const PROTON_VERSIONS = [
  "GE-Proton9-20",
  "GE-Proton9-18",
  "Proton Experimental",
  "Proton 9.0-3",
  "Wine-GE-Proton8-26",
  "System Native",
  "Waydroid LineageOS 20"
];
const PROTONDB_TIERS = ["Native", "Platinum", "Gold", "Silver"];
const CROSSPLAY_TIERS = [
  { id: "full-ecosystem", label: "Full Multi-Platform Cross-Play" },
  { id: "storefront-split", label: "Storefront-Locked Cross-Play (e.g. MS Store vs Steam)" },
  { id: "os-anticheat-restricted", label: "Cross-Play With OS / Anti-Cheat Restrictions" },
  { id: "cross-progression-only", label: "Cross-Platform Save & Progression Portability" },
  { id: "same-store-only", label: "Same-Ecosystem Cross-OS Netplay" },
  { id: "single-player", label: "Single-Player / Single-Platform" }
];
const SETUP_COMPLEXITIES = [
  { id: "plug-and-play", label: "Simple (Plug-and-Play Out of the Box)" },
  { id: "account-link-required", label: "Simple Account Link / In-Game Friend Code" },
  { id: "beta-branch-or-flag-required", label: "Special Setup: Beta Branch Opt-In or Launch Flags Required" },
  { id: "storefront-switch-required", label: "Special Edition Required: Must Use Specific Storefront / Cloud Version" }
];
const GameEditModal = ({ game, onClose, onSave }) => {
  var _a;
  const isNew = !game;
  const [activeTab, setActiveTab] = reactExports.useState("General");
  const [metadataFetching, setMetadataFetching] = reactExports.useState(false);
  const [formData, setFormData] = reactExports.useState(
    () => game ? sanitizeGameArtwork({
      ...game,
      links: [...game.links],
      additionalOwnedCopies: [...game.additionalOwnedCopies || []],
      bazziteConfig: {
        ...game.bazziteConfig,
        gamescope: { ...game.bazziteConfig.gamescope },
        performance: { ...game.bazziteConfig.performance },
        controller: { ...game.bazziteConfig.controller }
      }
    }) : {
      id: `game-${Date.now()}`,
      name: "",
      canonicalTitle: "",
      coverImage: generateCleanGameCoverDataUri("New Game", "Steam", "Linux"),
      backgroundImage: generateCleanGameHeroDataUri("New Game", "Steam"),
      icon: "/assets/applogo.png",
      isInstalled: true,
      favorite: false,
      hidden: false,
      playtime: 0,
      playCount: 0,
      lastActivity: null,
      added: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
      releaseDate: "2024-01-01",
      completionStatus: "Not Played",
      library: "Steam",
      source: "Steam Linux (Proton-GE)",
      platforms: ["Linux (Proton / UMU)"],
      additionalOwnedCopies: [],
      genres: ["RPG"],
      developers: [""],
      publishers: [""],
      categories: ["Bazzite Verified"],
      tags: [],
      features: ["Single Player", "Controller Support"],
      series: [],
      ageRatings: [],
      regions: ["World"],
      version: "1.0",
      installDirectory: "/var/home/bazzite/Games/",
      installSizeBytes: 15e9,
      communityScore: 88,
      criticScore: 86,
      userScore: null,
      description: "<p>Configured for Bazzite Linux gaming.</p>",
      notes: "",
      links: [],
      bazziteConfig: {
        runnerType: "UMU-Launcher",
        protonVersion: "GE-Proton9-20",
        winePrefix: "/var/home/bazzite/.local/share/playnite/prefixes/default",
        umuGameId: "umu-0",
        executablePath: "/var/home/bazzite/Games/game.exe",
        launchArgs: "",
        gamescope: {
          enabled: true,
          internalWidth: 1280,
          internalHeight: 800,
          outputWidth: 1920,
          outputHeight: 1080,
          upscaler: "fsr",
          fsrSharpness: 3,
          hdrEnabled: false,
          fpsLimit: 60
        },
        performance: {
          mangohudEnabled: true,
          mangohudPreset: "horizontal",
          gamemodeEnabled: true,
          dxvkAsync: true,
          envVars: ""
        },
        controller: {
          steamInputProfile: "Gamepad with Gyro",
          deckyTdpLimitWatts: 15,
          protonDbTier: "Platinum"
        }
      }
    }
  );
  const resolvedCrossPlay = reactExports.useMemo(
    () => resolveGameCrossPlayProfile(formData),
    [formData]
  );
  const [genresText, setGenresText] = reactExports.useState(formData.genres.join(", "));
  const [developersText, setDevelopersText] = reactExports.useState(formData.developers.join(", "));
  const [publishersText, setPublishersText] = reactExports.useState(formData.publishers.join(", "));
  const [platformsText, setPlatformsText] = reactExports.useState(formData.platforms.join(", "));
  const [categoriesText, setCategoriesText] = reactExports.useState(formData.categories.join(", "));
  const [tagsText, setTagsText] = reactExports.useState(formData.tags.join(", "));
  const splitCsv = (val) => val.split(",").map((s) => s.trim()).filter(Boolean);
  const handleDownloadMetadata = () => {
    const title = formData.name.trim();
    if (!title) return;
    setMetadataFetching(true);
    Promise.all([
      fetchLiveCrossPlayIntelFromPCGamingWiki({ ...formData, name: title }),
      fetchRealGameArtworkOnline(title, {
        isAndroid: formData.library === "Android"
      })
    ]).then(([res, art]) => {
      setFormData((prev) => ({
        ...prev,
        name: title,
        canonicalTitle: title,
        coverImage: (art == null ? void 0 : art.coverImage) || generateCleanGameCoverDataUri(title, prev.library, prev.platforms[0] || ""),
        backgroundImage: (art == null ? void 0 : art.backgroundImage) || generateCleanGameHeroDataUri(title, prev.library),
        icon: (art == null ? void 0 : art.icon) || prev.icon || "/assets/applogo.png",
        criticScore: prev.criticScore ?? 90,
        communityScore: prev.communityScore ?? 92,
        crossPlayProfile: res.profile,
        description: `<p><strong>${title}</strong> — Metadata & official artwork synchronized via storefront catalog & PCGamingWiki Crossplay Cargo API.</p>`
      }));
      setMetadataFetching(false);
    }).catch(() => {
      setMetadataFetching(false);
    });
  };
  const handleAddOwnedCopy = () => {
    const nextCopy = {
      library: "itch.io",
      platform: "Linux Native (ELF x86_64)",
      isInstalled: false,
      runnerType: "Itch-Sandbox"
    };
    setFormData((prev) => ({
      ...prev,
      additionalOwnedCopies: [...prev.additionalOwnedCopies || [], nextCopy]
    }));
  };
  const handleSubmit = (e) => {
    var _a2;
    e.preventDefault();
    if (!formData.name.trim()) return;
    onSave({
      ...formData,
      canonicalTitle: ((_a2 = formData.canonicalTitle) == null ? void 0 : _a2.trim()) || formData.name.trim(),
      genres: splitCsv(genresText),
      developers: splitCsv(developersText),
      publishers: splitCsv(publishersText),
      platforms: splitCsv(platformsText),
      categories: splitCsv(categoriesText),
      tags: splitCsv(tagsText)
    });
  };
  const bcfg = formData.bazziteConfig;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-4xl border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl flex flex-col max-h-[90vh]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#3355CDFF] bg-[#0D1225] px-4 py-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: "/assets/applogo.png", alt: "Playnite", className: "h-5 w-5" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-sm tracking-wide", children: isNew ? "Add Game — Playnite Bazzite Edition" : `Edit Game — ${formData.name}` })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          onClick: onClose,
          className: "text-[#a3a3a3] hover:text-[#55CDFF] transition-colors p-1",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap border-b border-[#2C3A67] bg-[#151e3d] px-4 pt-2 gap-1 text-xs", children: [
      { id: "General", label: "General Metadata" },
      { id: "BazziteRunner", label: "Bazzite Runner (Proton / Gamescope / MangoHud)" },
      {
        id: "MultiPlatform",
        label: `Multi-Platform Ownership (${1 + (((_a = formData.additionalOwnedCopies) == null ? void 0 : _a.length) || 0)})`
      },
      { id: "CrossPlay", label: "Cross-Play & Storefront Pools" },
      { id: "Media", label: "Media & Artwork" },
      { id: "Links", label: "Links" }
    ].map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        type: "button",
        onClick: () => setActiveTab(tab.id),
        className: `px-3.5 py-1.5 border-t border-x transition-colors whitespace-nowrap shrink-0 ${activeTab === tab.id ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF] font-semibold" : "border-transparent text-[#a3a3a3] hover:text-[#f2f2f2]"}`,
        children: tab.label
      },
      tab.id
    )) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "flex-1 overflow-y-auto p-5 space-y-4 text-xs", children: [
      activeTab === "General" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "md:col-span-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Game Title *" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                required: true,
                value: formData.name,
                onChange: (e) => setFormData({ ...formData, name: e.target.value }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Primary Bazzite Library Source" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "select",
              {
                value: formData.library,
                onChange: (e) => setFormData({ ...formData, library: e.target.value }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]",
                children: LIBRARIES.map((lib) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: lib, children: lib }, lib))
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Completion Status" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "select",
              {
                value: formData.completionStatus,
                onChange: (e) => setFormData({
                  ...formData,
                  completionStatus: e.target.value
                }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]",
                children: COMPLETION_STATUSES$1.map((st) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: st, children: st }, st))
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Release Date" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "date",
                value: formData.releaseDate,
                onChange: (e) => setFormData({ ...formData, releaseDate: e.target.value }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Time Played (seconds)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "number",
                min: 0,
                value: formData.playtime,
                onChange: (e) => setFormData({ ...formData, playtime: Math.max(0, Number(e.target.value)) }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2] tabular-nums"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Platforms (comma-separated)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: platformsText,
                onChange: (e) => setPlatformsText(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Genres (comma-separated)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: genresText,
                onChange: (e) => setGenresText(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Developers" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: developersText,
                onChange: (e) => setDevelopersText(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Publishers" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: publishersText,
                onChange: (e) => setPublishersText(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Categories" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: categoriesText,
                onChange: (e) => setCategoriesText(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Tags" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: tagsText,
                onChange: (e) => setTagsText(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-6 pt-1", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "checkbox",
                checked: formData.favorite,
                onChange: (e) => setFormData({ ...formData, favorite: e.target.checked })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Favorite" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "checkbox",
                checked: formData.isInstalled,
                onChange: (e) => setFormData({ ...formData, isInstalled: e.target.checked })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Installed on Bazzite" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "checkbox",
                checked: formData.hidden,
                onChange: (e) => setFormData({ ...formData, hidden: e.target.checked })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Hidden" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Description (HTML)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              rows: 3,
              value: formData.description,
              onChange: (e) => setFormData({ ...formData, description: e.target.value }),
              className: "w-full border border-[#3e6184] bg-[#0a0e1e] p-2 text-[#f2f2f2] font-mono"
            }
          )
        ] })
      ] }),
      activeTab === "BazziteRunner" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#55CDFF]/60 bg-[#0a0e1e] p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[#55CDFF] font-semibold mb-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { className: "h-3.5 w-3.5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Live Bazzite Launch Pipeline Preview" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "block font-mono text-[11px] text-[#78ffa0] break-all", children: buildBazziteLaunchCommand(formData) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/60 p-3 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "1. Proton-GE, UMU-Launcher & Container Prefix" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-3 gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Linux Runner Backend" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "select",
                {
                  value: bcfg.runnerType,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      runnerType: e.target.value
                    }
                  }),
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 text-[#f2f2f2]",
                  children: RUNNER_TYPES.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: r, children: r }, r))
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Proton / Runtime Version" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "select",
                {
                  value: bcfg.protonVersion,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: { ...bcfg, protonVersion: e.target.value }
                  }),
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 text-[#f2f2f2]",
                  children: PROTON_VERSIONS.map((v) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: v, children: v }, v))
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "UMU Game ID / Epic AppName" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "text",
                  value: bcfg.umuGameId,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: { ...bcfg, umuGameId: e.target.value }
                  }),
                  placeholder: "e.g. umu-1091500 or Rosemallow",
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 font-mono text-[#f2f2f2]"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "WINEPREFIX Path" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "text",
                  value: bcfg.winePrefix,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: { ...bcfg, winePrefix: e.target.value }
                  }),
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 font-mono text-[#f2f2f2]"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Executable / App ID" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "text",
                  value: bcfg.executablePath,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: { ...bcfg, executablePath: e.target.value }
                  }),
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 font-mono text-[#f2f2f2]"
                }
              )
            ] })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/60 p-3 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#55CDFF]", children: "2. Gamescope Micro-Compositor, FSR Upscaling & HDR" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "checkbox",
                  checked: bcfg.gamescope.enabled,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      gamescope: { ...bcfg.gamescope, enabled: e.target.checked }
                    }
                  })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Enable Gamescope Wrapper" })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Internal Render (w x h)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "select",
                {
                  value: `${bcfg.gamescope.internalWidth}x${bcfg.gamescope.internalHeight}`,
                  onChange: (e) => {
                    const [w, h] = e.target.value.split("x").map(Number);
                    setFormData({
                      ...formData,
                      bazziteConfig: {
                        ...bcfg,
                        gamescope: { ...bcfg.gamescope, internalWidth: w, internalHeight: h }
                      }
                    });
                  },
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 text-[#f2f2f2]",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "1280x720", children: "1280x720 (720p)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "1280x800", children: "1280x800 (Steam Deck 16:10)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "1920x1080", children: "1920x1080 (1080p)" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Output Resolution (W x H)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "select",
                {
                  value: `${bcfg.gamescope.outputWidth}x${bcfg.gamescope.outputHeight}`,
                  onChange: (e) => {
                    const [w, h] = e.target.value.split("x").map(Number);
                    setFormData({
                      ...formData,
                      bazziteConfig: {
                        ...bcfg,
                        gamescope: { ...bcfg.gamescope, outputWidth: w, outputHeight: h }
                      }
                    });
                  },
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 text-[#f2f2f2]",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "1280x800", children: "1280x800 (Handheld Panel)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "1920x1080", children: "1920x1080 (FHD Display)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "2560x1440", children: "2560x1440 (QHD)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "3840x2160", children: "3840x2160 (4K TV)" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Upscaler Filter (-F)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "select",
                {
                  value: bcfg.gamescope.upscaler,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      gamescope: {
                        ...bcfg.gamescope,
                        upscaler: e.target.value
                      }
                    }
                  }),
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 text-[#f2f2f2]",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "fsr", children: "AMD FidelityFX Super Resolution (fsr)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "nis", children: "NVIDIA Image Scaling (nis)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "pixel", children: "Integer Pixel Scaling (pixel)" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "linear", children: "Bilinear (linear)" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Frame Rate Cap (-r)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "number",
                  value: bcfg.gamescope.fpsLimit ?? 60,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      gamescope: {
                        ...bcfg.gamescope,
                        fpsLimit: Number(e.target.value) || null
                      }
                    }
                  }),
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 text-[#f2f2f2] tabular-nums"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "checkbox",
                checked: bcfg.gamescope.hdrEnabled,
                onChange: (e) => setFormData({
                  ...formData,
                  bazziteConfig: {
                    ...bcfg,
                    gamescope: { ...bcfg.gamescope, hdrEnabled: e.target.checked }
                  }
                })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Enable Gamescope Wayland HDR10 Passthrough (--hdr-enabled)" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/60 p-3 space-y-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "3. MangoHud & Feral GameMode" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "checkbox",
                  checked: bcfg.performance.mangohudEnabled,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      performance: {
                        ...bcfg.performance,
                        mangohudEnabled: e.target.checked
                      }
                    }
                  })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Enable MangoHud Overlay" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "checkbox",
                  checked: bcfg.performance.gamemodeEnabled,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      performance: {
                        ...bcfg.performance,
                        gamemodeEnabled: e.target.checked
                      }
                    }
                  })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Enable Feral GameMode (gamemoderun)" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Custom Environment Variables" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "input",
                {
                  type: "text",
                  value: bcfg.performance.envVars,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      performance: { ...bcfg.performance, envVars: e.target.value }
                    }
                  }),
                  placeholder: "VKD3D_CONFIG=dxr11 PROTON_ENABLE_NVAPI=1",
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1 font-mono text-[#f2f2f2]"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/60 p-3 space-y-2.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "4. Steam Input & Decky PowerTools Profile" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Steam Input Controller Template" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "select",
                {
                  value: bcfg.controller.steamInputProfile,
                  onChange: (e) => setFormData({
                    ...formData,
                    bazziteConfig: {
                      ...bcfg,
                      controller: {
                        ...bcfg.controller,
                        steamInputProfile: e.target.value
                      }
                    }
                  }),
                  className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1.5 text-[#f2f2f2]",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Gamepad with Gyro", children: "Gamepad with Gyro" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Gamepad Standard", children: "Gamepad Standard" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Mouse & Trackpad", children: "Mouse & Trackpad" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Flick Stick", children: "Flick Stick" })
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Decky TDP Limit (Watts)" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    type: "number",
                    min: 4,
                    max: 30,
                    value: bcfg.controller.deckyTdpLimitWatts ?? 15,
                    onChange: (e) => setFormData({
                      ...formData,
                      bazziteConfig: {
                        ...bcfg,
                        controller: {
                          ...bcfg.controller,
                          deckyTdpLimitWatts: Number(e.target.value) || null
                        }
                      }
                    }),
                    className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1 text-[#f2f2f2] tabular-nums"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "ProtonDB Tier" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "select",
                  {
                    value: bcfg.controller.protonDbTier,
                    onChange: (e) => setFormData({
                      ...formData,
                      bazziteConfig: {
                        ...bcfg,
                        controller: {
                          ...bcfg.controller,
                          protonDbTier: e.target.value
                        }
                      }
                    }),
                    className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1 text-[#f2f2f2]",
                    children: PROTONDB_TIERS.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: t, children: t }, t))
                  }
                )
              ] })
            ] })
          ] })
        ] })
      ] }),
      activeTab === "MultiPlatform" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border border-[#3e6184] bg-[#0D1225] p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-semibold text-[#55CDFF] flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Multi-Platform & Cross-Storefront Ownership" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3] mt-0.5", children: "Record every storefront or platform where you own this title so it appears in your At-a-Glance Multi-Platform Matrix and CSV/JSON data export." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleAddOwnedCopy,
              className: "flex items-center gap-1 border border-[#55CDFF] bg-[#2C3A67] px-3 py-1.5 font-semibold text-white hover:bg-[#247BA0] whitespace-nowrap shrink-0",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
                " Add Owned Platform Copy"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/50 p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[#a3a3a3] mb-1", children: "Primary Copy:" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-semibold text-white", children: [
            formData.library,
            " · ",
            formData.platforms.join(", "),
            " (",
            formData.bazziteConfig.runnerType,
            ")"
          ] })
        ] }),
        (formData.additionalOwnedCopies || []).map((copy, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "grid grid-cols-1 md:grid-cols-4 gap-2 items-center border border-[#2C3A67] bg-[#0a0e1e] p-2.5",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[11px] text-[#a3a3a3] mb-0.5", children: "Library Storefront" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "select",
                  {
                    value: copy.library,
                    onChange: (e) => {
                      const list = [...formData.additionalOwnedCopies || []];
                      list[idx] = { ...list[idx], library: e.target.value };
                      setFormData({ ...formData, additionalOwnedCopies: list });
                    },
                    className: "w-full border border-[#3e6184] bg-[#151e3d] px-2 py-1 text-white",
                    children: LIBRARIES.map((lib) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: lib, children: lib }, lib))
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[11px] text-[#a3a3a3] mb-0.5", children: "OS / Hardware Platform" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    type: "text",
                    value: copy.platform,
                    onChange: (e) => {
                      const list = [...formData.additionalOwnedCopies || []];
                      list[idx] = { ...list[idx], platform: e.target.value };
                      setFormData({ ...formData, additionalOwnedCopies: list });
                    },
                    className: "w-full border border-[#3e6184] bg-[#151e3d] px-2 py-1 text-white"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[11px] text-[#a3a3a3] mb-0.5", children: "Runner" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "select",
                  {
                    value: copy.runnerType,
                    onChange: (e) => {
                      const list = [...formData.additionalOwnedCopies || []];
                      list[idx] = {
                        ...list[idx],
                        runnerType: e.target.value
                      };
                      setFormData({ ...formData, additionalOwnedCopies: list });
                    },
                    className: "w-full border border-[#3e6184] bg-[#151e3d] px-2 py-1 text-white",
                    children: RUNNER_TYPES.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: r, children: r }, r))
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between pt-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-1.5 cursor-pointer", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      type: "checkbox",
                      checked: copy.isInstalled,
                      onChange: (e) => {
                        const list = [...formData.additionalOwnedCopies || []];
                        list[idx] = { ...list[idx], isInstalled: e.target.checked };
                        setFormData({ ...formData, additionalOwnedCopies: list });
                      }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Installed" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: () => {
                      const list = (formData.additionalOwnedCopies || []).filter(
                        (_, i) => i !== idx
                      );
                      setFormData({ ...formData, additionalOwnedCopies: list });
                    },
                    className: "text-[#ff6b6b] hover:opacity-80 p-1",
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" })
                  }
                )
              ] })
            ]
          },
          idx
        ))
      ] }),
      activeTab === "CrossPlay" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2 border border-[#3e6184] bg-[#0D1225] p-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-semibold text-[#55CDFF] flex items-center gap-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Cross-Play, Storefront Ecosystem & Setup Complexity Intelligence" })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[#a3a3a3] mt-0.5", children: [
              "Sources: ",
              resolvedCrossPlay.sources.join(" · "),
              " (Last verified ",
              resolvedCrossPlay.lastVerified,
              ")"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: handleDownloadMetadata,
              className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-3 py-1.5 font-semibold text-white hover:bg-[#247BA0] whitespace-nowrap shrink-0",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Query Live PCGamingWiki Cargo API" })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Cross-Play Support Tier" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "select",
              {
                value: resolvedCrossPlay.tier,
                onChange: (e) => setFormData({
                  ...formData,
                  crossPlayProfile: {
                    ...resolvedCrossPlay,
                    tier: e.target.value as any
                  }
                }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]",
                children: CROSSPLAY_TIERS.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: t.id, children: t.label }, t.id))
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Cross-Play Setup Complexity (Simple vs. Special Steps)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "select",
              {
                value: resolvedCrossPlay.specialRequirements.complexity,
                onChange: (e) => setFormData({
                  ...formData,
                  crossPlayProfile: {
                    ...resolvedCrossPlay,
                    specialRequirements: {
                      ...resolvedCrossPlay.specialRequirements,
                      complexity: e.target.value as any,
                      isSimple: e.target.value === "plug-and-play" || e.target.value === "account-link-required"
                    }
                  }
                }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]",
                children: SETUP_COMPLEXITIES.map((c) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: c.id, children: c.label }, c.id))
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Summary Headline" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: resolvedCrossPlay.summaryHeadline,
                onChange: (e) => setFormData({
                  ...formData,
                  crossPlayProfile: {
                    ...resolvedCrossPlay,
                    summaryHeadline: e.target.value
                  }
                }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Setup Complexity Explanation" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: resolvedCrossPlay.specialRequirements.headline,
                onChange: (e) => setFormData({
                  ...formData,
                  crossPlayProfile: {
                    ...resolvedCrossPlay,
                    specialRequirements: {
                      ...resolvedCrossPlay.specialRequirements,
                      headline: e.target.value
                    }
                  }
                }),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Required Steam Beta Branch (if applicable)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: resolvedCrossPlay.specialRequirements.betaBranchName || "",
                onChange: (e) => setFormData({
                  ...formData,
                  crossPlayProfile: {
                    ...resolvedCrossPlay,
                    specialRequirements: {
                      ...resolvedCrossPlay.specialRequirements,
                      betaBranchName: e.target.value || void 0
                    }
                  }
                }),
                placeholder: "e.g. experimental, opengl, legacypc, or crossplay-beta",
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 font-mono text-[#fffca1]"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Required Launch Flags / Environment Override" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "text",
                value: resolvedCrossPlay.specialRequirements.requiredLaunchFlags || "",
                onChange: (e) => setFormData({
                  ...formData,
                  crossPlayProfile: {
                    ...resolvedCrossPlay,
                    specialRequirements: {
                      ...resolvedCrossPlay.specialRequirements,
                      requiredLaunchFlags: e.target.value || void 0
                    }
                  }
                }),
                placeholder: "e.g. -crossplay PROTON_USE_EAC_LINUX=1",
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 font-mono text-[#78ffa0]"
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Storefront / OS Split Warning Banner (e.g. Steam vs. Xbox Microsoft Store)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              rows: 2,
              value: resolvedCrossPlay.warningBanner || "",
              onChange: (e) => setFormData({
                ...formData,
                crossPlayProfile: {
                  ...resolvedCrossPlay,
                  warningBanner: e.target.value || void 0
                }
              }),
              placeholder: "e.g. Steam version only matches with Steam players. To play with Xbox consoles, use the Microsoft Store / PC Game Pass version.",
              className: "w-full border border-[#3e6184] bg-[#0a0e1e] p-2 text-[#f2f2f2]"
            }
          )
        ] })
      ] }),
      activeTab === "Media" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Cover Image Asset Path" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              value: formData.coverImage,
              onChange: (e) => setFormData({ ...formData, coverImage: e.target.value }),
              className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 h-48 w-36 border border-[#2C3A67] bg-[#0D1225] overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: formData.coverImage,
              alt: "Cover preview",
              referrerPolicy: "no-referrer",
              className: "h-full w-full object-cover"
            }
          ) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "block text-[#a3a3a3] mb-1", children: "Background Image Asset Path" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              value: formData.backgroundImage,
              onChange: (e) => setFormData({ ...formData, backgroundImage: e.target.value }),
              className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 text-[#f2f2f2]"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-2 h-48 w-full border border-[#2C3A67] bg-[#0D1225] overflow-hidden", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
            "img",
            {
              src: formData.backgroundImage,
              alt: "Background preview",
              referrerPolicy: "no-referrer",
              className: "h-full w-full object-cover"
            }
          ) })
        ] })
      ] }),
      activeTab === "Links" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "ProtonDB / Store / PCGamingWiki Links" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => setFormData({
                ...formData,
                links: [
                  ...formData.links,
                  { name: "ProtonDB", url: "https://www.protondb.com" }
                ]
              }),
              className: "flex items-center gap-1 border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1 hover:border-[#55CDFF]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
                " Add Link"
              ]
            }
          )
        ] }),
        formData.links.map((link, idx) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2 items-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              value: link.name,
              onChange: (e) => {
                const next = [...formData.links];
                next[idx] = { ...next[idx], name: e.target.value };
                setFormData({ ...formData, links: next });
              },
              className: "w-1/3 border border-[#3e6184] bg-[#0a0e1e] px-2 py-1"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "text",
              value: link.url,
              onChange: (e) => {
                const next = [...formData.links];
                next[idx] = { ...next[idx], url: e.target.value };
                setFormData({ ...formData, links: next });
              },
              className: "flex-1 border border-[#3e6184] bg-[#0a0e1e] px-2 py-1"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => setFormData({
                ...formData,
                links: formData.links.filter((_, i) => i !== idx)
              }),
              className: "text-[#ff6b6b] p-1",
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-4 w-4" })
            }
          )
        ] }, idx))
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-t border-[#2C3A67] pt-4 mt-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            type: "button",
            onClick: handleDownloadMetadata,
            disabled: metadataFetching,
            className: "flex items-center gap-1.5 border border-[#5555CDFF] bg-[#0a0e1e] px-3 py-1.5 text-xs text-[#55CDFF] hover:bg-[#2C3A67]",
            children: metadataFetching ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3.5 w-3.5 animate-spin" }),
              " Syncing IGDB & ProtonDB..."
            ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
              " Download IGDB & ProtonDB Metadata"
            ] })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: onClose,
              className: "border border-[#3e6184] bg-[#0a0e1e] px-4 py-1.5 text-xs hover:bg-[#2C3A67]",
              children: "Cancel"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "submit",
              className: "border border-[#55CDFF] bg-[#2C3A67] px-5 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0]",
              children: "Save Game"
            }
          )
        ] })
      ] })
    ] })
  ] }) });
};

export { GameEditModal };
export default GameEditModal;
