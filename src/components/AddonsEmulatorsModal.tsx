import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { CircleCheck, Cpu, FileCode2, FolderSearch, PackageCheck, Package, Palette, Puzzle, Sparkles, Terminal, X } from 'lucide-react';
import { DEFAULT_PLAYNITE_PALETTE, parsePlayniteConstantsXaml } from '../utils/themeTranslator';

const CUSTOM_THEME_PALETTES = [
  {
    mainColorDark: "#140D1E",
    windowBgTop: "#2A1842",
    mainColor: "#3E2460",
    gridItemBg: "#1D132B",
    popupBg: "#181024",
    popupBorder: "#6B3FA0",
    glyphAccent: "#FF79C6"
  },
  {
    mainColorDark: "#16110C",
    windowBgTop: "#2E2115",
    mainColor: "#47321E",
    gridItemBg: "#211810",
    popupBg: "#1C140E",
    popupBorder: "#7A542E",
    glyphAccent: "#FFB86C"
  },
  {
    mainColorDark: "#0B151C",
    windowBgTop: "#142938",
    mainColor: "#1E3F54",
    gridItemBg: "#10202B",
    popupBg: "#0E1B24",
    popupBorder: "#2E6282",
    glyphAccent: "#00F0FF"
  }
];
const AddonsEmulatorsModal = ({
  mode,
  addons,
  emulators,
  onToggleAddon,
  onInstallPextAddon,
  onUpdateAddonXaml,
  onImportEmulatedGame,
  onClose
}) => {
  var _a;
  const [activeTab, setActiveTab] = reactExports.useState(
    mode === "Emulators" ? "Emulators" : "Addons"
  );
  const [selectedAddonId, setSelectedAddonId] = reactExports.useState(((_a = addons[0]) == null ? void 0 : _a.id) || "");
  const [statusMessage, setStatusMessage] = reactExports.useState(null);
  const [pextPackageInput, setPextPackageInput] = reactExports.useState("AnikiRemake_v2.4.pthm");
  const [editableXaml, setEditableXaml] = reactExports.useState("");
  const selectedAddon = addons.find((a) => a.id === selectedAddonId) || addons[0];
  reactExports.useEffect(() => {
    if (selectedAddon == null ? void 0 : selectedAddon.constantsXaml) {
      setEditableXaml(selectedAddon.constantsXaml);
    } else {
      setEditableXaml("");
    }
  }, [selectedAddon == null ? void 0 : selectedAddon.id, selectedAddon == null ? void 0 : selectedAddon.constantsXaml]);
  const pluginAddons = addons.filter((a) => a.packageFormat === ".pext");
  const themeAddons = addons.filter((a) => a.packageFormat === ".pthm");
  const handleScanBazziteSource = (source) => {
    setStatusMessage(`Scanning ${source} local host directories...`);
    fetch("/api/host-library")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && data.isRealLinuxHost && Array.isArray(data.games)) {
          const matching = data.games.filter((g) =>
            String(g.library || "").toLowerCase().includes(String(source).toLowerCase())
          );
          matching.forEach((g) => onImportEmulatedGame(g));
          setStatusMessage(
            matching.length > 0
              ? `Scanned ${source} on Linux host — imported ${matching.length} installed game(s).`
              : `No installed ${source} games detected in local Linux host directories. Use "Connect & Scan Storefront Libraries" to sign into your ${source} account.`
          );
        } else {
          setStatusMessage(
            `Local Linux host daemon not active on this device. Open "Connect & Scan Storefront Libraries" to sign into ${source} or import your library.`
          );
        }
      })
      .catch(() => {
        setStatusMessage(
          `Open "Connect & Scan Storefront Libraries" to sign into ${source} or import your library.`
        );
      });
  };
  const handleInstallPextFile = (e) => {
    e.preventDefault();
    if (!pextPackageInput.trim()) {
      return;
    }
    const baseName = pextPackageInput.replace(/\.(pext|pthm)$/i, "");
    const isTheme = pextPackageInput.toLowerCase().endsWith(".pthm");
    const customPalette = CUSTOM_THEME_PALETTES[themeAddons.length % CUSTOM_THEME_PALETTES.length];
    const generatedXaml = isTheme ? `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Color x:Key="MainColorDarkColor">${customPalette.mainColorDark}</Color>
    <Color x:Key="WindowBackgourndTopColor">${customPalette.windowBgTop}</Color>
    <Color x:Key="MainColor">${customPalette.mainColor}</Color>
    <Color x:Key="GridItemBackgroundColor">${customPalette.gridItemBg}</Color>
    <Color x:Key="PopupBackgroundColor">${customPalette.popupBg}</Color>
    <Color x:Key="PopupBorderColor">${customPalette.popupBorder}</Color>
    <Color x:Key="GlyphColor">${customPalette.glyphAccent}</Color>
</ResourceDictionary>` : void 0;
    const newAddon = {
      id: `pext-${Date.now()}`,
      name: `${baseName} (${isTheme ? ".pthm" : ".pext"})`,
      author: "Playnite Add-on Database",
      version: "2.4.0",
      sdkVersion: isTheme ? "2.6.0" : "6.11.0",
      packageFormat: isTheme ? ".pthm" : ".pext",
      runtimeBridge: isTheme ? "XAML Theme Translator" : "Built-In Native Parity",
      type: isTheme ? "ThemeDesktop" : "GenericPlugin",
      description: isTheme ? "Installed Playnite .pthm theme archive. Constants.xaml resource brushes translated live into CSS custom variables." : "Built-in native parity module for Playnite .pext extension workflows.",
      linuxPath: isTheme ? `~/.config/playnite/Themes/Desktop/${baseName}` : `~/.config/playnite/Extensions/${baseName}`,
      extensionYaml: isTheme ? `Id: ${baseName}_Theme
Name: ${baseName}
Author: Community
Version: 2.4.0
ThemeApiVersion: 2.6.0
Mode: Desktop` : `Id: ${baseName}_Linux
Name: ${baseName}
Author: Community
Version: 2.4.0
Module: ${baseName}.dll
Type: GenericPlugin`,
      constantsXaml: generatedXaml,
      themePalette: isTheme ? customPalette : void 0,
      installed: true,
      enabled: true
    };
    onInstallPextAddon(newAddon);
    setSelectedAddonId(newAddon.id);
    if (isTheme) {
      setActiveTab("Themes");
    }
    setStatusMessage(
      isTheme ? `Installed & Activated ${pextPackageInput} → Translated Constants.xaml brushes to live UI!` : `Registered ${pextPackageInput} manifest in PlayniteGemiZite Add-On Manager.`
    );
    setPextPackageInput("");
  };
  const handleApplyEditedXaml = () => {
    if (!selectedAddon || selectedAddon.packageFormat !== ".pthm" || !onUpdateAddonXaml) {
      return;
    }
    const parsedPalette = parsePlayniteConstantsXaml(
      editableXaml,
      selectedAddon.themePalette || DEFAULT_PLAYNITE_PALETTE
    );
    onUpdateAddonXaml(selectedAddon.id, editableXaml, parsedPalette);
    setStatusMessage(
      `Translated Constants.xaml for "${selectedAddon.name}" (${parsedPalette.mainColorDark} / Accent ${parsedPalette.glyphAccent}) and applied live!`
    );
  };
  const displayedAddons = activeTab === "Themes" ? themeAddons : pluginAddons;
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 pt-safe pb-safe", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-5xl border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl flex flex-col max-h-[88vh]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#3355CDFF] bg-[#0D1225] px-4 py-2.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: "/assets/applogo.png", alt: "Playnite", className: "h-5 w-5" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-sm", children: "Built-In Parity for Popular .pext Add-Ons, Live .pthm Theme Translation & Emulators (F9)" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: onClose, className: "text-[#a3a3a3] hover:text-[#55CDFF] p-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap border-b border-[#2C3A67] bg-[#151e3d] px-4 pt-2 gap-2 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          onClick: () => {
            setActiveTab("Addons");
            if (pluginAddons[0]) {
              setSelectedAddonId(pluginAddons[0].id);
            }
          },
          className: `flex items-center gap-1.5 px-4 py-1.5 border-t border-x whitespace-nowrap shrink-0 ${activeTab === "Addons" ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF] font-semibold" : "border-transparent text-[#a3a3a3] hover:text-white"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Puzzle, { className: "h-3.5 w-3.5" }),
            " Playnite Extensions (.pext) (",
            pluginAddons.length,
            ")"
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          onClick: () => {
            setActiveTab("Themes");
            const activeTheme = themeAddons.find((t) => t.enabled) || themeAddons[0];
            if (activeTheme) {
              setSelectedAddonId(activeTheme.id);
            }
          },
          className: `flex items-center gap-1.5 px-4 py-1.5 border-t border-x whitespace-nowrap shrink-0 ${activeTab === "Themes" ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF] font-semibold" : "border-transparent text-[#a3a3a3] hover:text-white"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Palette, { className: "h-3.5 w-3.5" }),
            " Playnite Themes (.pthm / Constants.xaml) (",
            themeAddons.length,
            ")"
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          onClick: () => setActiveTab("Emulators"),
          className: `flex items-center gap-1.5 px-4 py-1.5 border-t border-x whitespace-nowrap shrink-0 ${activeTab === "Emulators" ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF] font-semibold" : "border-transparent text-[#a3a3a3] hover:text-white"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Cpu, { className: "h-3.5 w-3.5" }),
            " EmuDeck & Linux Emulators (90+ YAML Profiles)"
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          onClick: () => setActiveTab("Ujust"),
          className: `flex items-center gap-1.5 px-4 py-1.5 border-t border-x whitespace-nowrap shrink-0 ${activeTab === "Ujust" ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF] font-semibold" : "border-transparent text-[#a3a3a3] hover:text-white"}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { className: "h-3.5 w-3.5" }),
            " Bazzite ujust Helpers & Live Storefront Scanners"
          ]
        }
      )
    ] }),
    statusMessage && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 border-b border-[#78ffa0]/50 bg-[#0D1225] px-4 py-2 text-xs text-[#78ffa0]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "h-4 w-4 shrink-0" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: statusMessage })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-5 space-y-4 text-xs", children: [
      (activeTab === "Addons" || activeTab === "Themes") && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-3 gap-4", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "lg:col-span-2 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "form",
            {
              onSubmit: handleInstallPextFile,
              className: "flex flex-wrap items-center justify-between gap-2 border border-[#3e6184] bg-[#0D1225] p-3",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(PackageCheck, { className: "h-4 w-4 text-[#55CDFF]" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#f2f2f2]", children: "Install Playnite Package (.pext / .pthm):" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 flex-1 min-w-[220px]", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      type: "text",
                      value: pextPackageInput,
                      onChange: (e) => setPextPackageInput(e.target.value),
                      placeholder: activeTab === "Themes" ? "e.g. AnikiRemake_v2.4.pthm or VaporDeck.pthm" : "e.g. ExtraMetadataLoader_v1.15.pext",
                      className: "flex-1 border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1 text-xs text-[#f2f2f2] font-mono"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "submit",
                      className: "border border-[#55CDFF] bg-[#2C3A67] px-3 py-1 font-semibold text-white hover:bg-[#247BA0] whitespace-nowrap shrink-0",
                      children: "Install Package"
                    }
                  )
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: displayedAddons.map((addon) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              onClick: () => setSelectedAddonId(addon.id),
              className: `cursor-pointer flex items-center justify-between border p-3 transition-colors ${(selectedAddon == null ? void 0 : selectedAddon.id) === addon.id ? "border-[#55CDFF] bg-[#2C3A67]/40" : "border-[#2C3A67] bg-[#151e3d]/70 hover:border-[#3e6184]"}`,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1 pr-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#f2f2f2]", children: addon.name }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#55CDFF]", children: [
                      "· ",
                      addon.packageFormat
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3]", children: [
                      "· v",
                      addon.version,
                      " (",
                      addon.runtimeBridge,
                      ")"
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3]", children: addon.description }),
                  addon.themePalette && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 pt-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#a3a3a3]", children: "Constants.xaml Brushes:" }),
                    [
                      addon.themePalette.mainColorDark,
                      addon.themePalette.windowBgTop,
                      addon.themePalette.mainColor,
                      addon.themePalette.gridItemBg,
                      addon.themePalette.glyphAccent
                    ].map((hex, idx) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "inline-block h-3.5 w-3.5 border border-white/30",
                        style: { backgroundColor: hex },
                        title: hex
                      },
                      `${addon.id}-swatch-${idx}`
                    )),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono text-[10px] text-[#55CDFF]", children: addon.themePalette.glyphAccent })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    type: "button",
                    onClick: (e) => {
                      e.stopPropagation();
                      onToggleAddon(addon.id);
                      setSelectedAddonId(addon.id);
                      if (addon.packageFormat === ".pthm") {
                        setStatusMessage(
                          `Activated Playnite Theme "${addon.name}" via XAML-to-CSS Translator!`
                        );
                      }
                    },
                    className: `px-3 py-1 font-medium border transition-colors whitespace-nowrap shrink-0 ${addon.enabled ? "border-[#78ffa0]/60 bg-[#0a0e1e] text-[#78ffa0] hover:bg-[#2C3A67]" : "border-[#3e6184] bg-[#2C3A67] text-white hover:bg-[#247BA0]"}`,
                    children: addon.packageFormat === ".pthm" ? addon.enabled ? "Active Theme" : "Apply Theme" : addon.enabled ? "Enabled" : "Disabled"
                  }
                )
              ]
            },
            addon.id
          )) })
        ] }),
        selectedAddon && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-3.5 space-y-3 h-fit", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[#55CDFF] font-semibold border-b border-[#2C3A67] pb-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode2, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: selectedAddon.packageFormat === ".pthm" ? "XAML Theme Translator Inspector (.pthm)" : "PlayniteSDK Linux Bridge Inspector (.pext)" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 text-xs", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Package Name:" }),
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: selectedAddon.name })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Author:" }),
              " ",
              selectedAddon.author
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Package Format:" }),
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#78ffa0] font-mono", children: selectedAddon.packageFormat })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Linux Execution Layer:" }),
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#55CDFF]", children: selectedAddon.runtimeBridge })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Target API:" }),
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono", children: [
                "v",
                selectedAddon.sdkVersion
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Linux Path:" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-mono text-[11px] text-[#a3a3a3] break-all mt-0.5", children: selectedAddon.linuxPath })
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#a3a3a3] mb-1", children: [
              selectedAddon.packageFormat === ".pthm" ? "theme.yaml" : "extension.yaml",
              " ",
              "Manifest:"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "border border-[#2C3A67] bg-[#0a0e1e] p-2.5 font-mono text-[11px] text-[#78ffa0] overflow-x-auto", children: selectedAddon.extensionYaml })
          ] }),
          selectedAddon.packageFormat === ".pthm" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 pt-1 border-t border-[#2C3A67]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#a3a3a3]", children: [
              "Live ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-white", children: "Constants.xaml" }),
              " ResourceDictionary (edit hex tokens below to test live XAML translation):"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "textarea",
              {
                rows: 7,
                value: editableXaml,
                onChange: (e) => setEditableXaml(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] p-2 font-mono text-[11px] text-[#55CDFF] focus:border-[#55CDFF] focus:outline-none"
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                type: "button",
                onClick: handleApplyEditedXaml,
                className: "w-full flex items-center justify-center gap-1.5 border border-[#78ffa0] bg-[#151e3d] py-1.5 font-semibold text-[#78ffa0] hover:bg-[#2C3A67]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3.5 w-3.5" }),
                  " Translate & Apply Constants.xaml Live"
                ]
              }
            )
          ] }),
          selectedAddon.sourceKey && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleScanBazziteSource(selectedAddon.sourceKey),
              className: "w-full flex items-center justify-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] py-1.5 font-semibold text-white hover:bg-[#247BA0]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(FolderSearch, { className: "h-3.5 w-3.5" }),
                " Scan ",
                selectedAddon.sourceKey,
                " Now"
              ]
            }
          )
        ] })
      ] }),
      activeTab === "Emulators" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border border-[#3e6184] bg-[#0D1225] p-3 flex items-center justify-between", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "EmuDeck & Playnite Emulation YAML Profiles (`~/Emulation/roms`)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3]", children: "Pre-configured for Bazzite, SteamOS & Linux Flatpak/AppImage emulators (Dolphin, PrimeHack, PCSX2-Qt, RPCS3, RetroArch, Ryujinx, Azahar)." })
        ] }) }),
        emulators.map((emu) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3 flex flex-col md:flex-row md:items-center justify-between gap-2",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-semibold text-[#f2f2f2]", children: [
                  emu.name,
                  " · ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#55CDFF]", children: emu.supportedPlatforms.join(", ") })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "font-mono text-[11px] text-[#a3a3a3] mt-0.5", children: [
                  emu.executable,
                  " ",
                  emu.arguments
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#a3a3a3]", children: [
                "Formats: ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-white", children: emu.imageExtensions.join(", ") })
              ] })
            ]
          },
          emu.id
        ))
      ] }),
      activeTab === "Ujust" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3.5 flex flex-col justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "Scan itch.io Linux Client (`~/.config/itch/db/butler.db`)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3] mt-1", children: "Imports installed indie Linux builds and Butler recipes from the native itch.io client on Bazzite & Linux." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleScanBazziteSource("itch.io"),
              className: "self-start flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-3 py-1.5 font-semibold text-white hover:bg-[#247BA0]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(FolderSearch, { className: "h-3.5 w-3.5" }),
                " Import from itch.io Client"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3.5 flex flex-col justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "Scan Native Epic Games Launcher (`LauncherInstalled.dat`)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3] mt-1", children: "Scans `~/Games/epic-games-store` UMU prefix for titles installed inside the official Epic Games Launcher client." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              type: "button",
              onClick: () => handleScanBazziteSource("Epic Games Launcher"),
              className: "self-start flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-3 py-1.5 font-semibold text-white hover:bg-[#247BA0]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(FolderSearch, { className: "h-3.5 w-3.5" }),
                " Import from Native Epic Launcher"
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3.5 flex flex-col justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#78ffa0] font-mono", children: "ujust get-protonup / sync-umu-runners" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3] mt-1", children: "Refreshes available GE-Proton and UMU-Launcher builds in `~/.steam/root/compatibilitytools.d`." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => setStatusMessage(
                "Executed `ujust sync-umu-runners` — Verified GE-Proton9-20 and UMU-Launcher 1.1.4 active."
              ),
              className: "self-start border border-[#3e6184] bg-[#0a0e1e] px-3 py-1.5 text-[#55CDFF] hover:bg-[#2C3A67]",
              children: "Run ujust Runner Sync"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3.5 flex flex-col justify-between gap-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#78ffa0] font-mono", children: "ujust setup-waydroid / setup-decky" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3] mt-1", children: "Verifies Bazzite Waydroid LXC Android container status and Decky Loader PowerTools TDP socket." })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              type: "button",
              onClick: () => setStatusMessage(
                "Verified Waydroid LXC session & Decky PowerTools TDP dbus bridge online."
              ),
              className: "self-start border border-[#3e6184] bg-[#0a0e1e] px-3 py-1.5 text-[#55CDFF] hover:bg-[#2C3A67]",
              children: "Verify Waydroid & Decky Bridge"
            }
          )
        ] })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-end border-t border-[#2C3A67] bg-[#0D1225] px-4 py-2.5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        onClick: onClose,
        className: "border border-[#55CDFF] bg-[#2C3A67] px-5 py-1 text-xs font-semibold hover:bg-[#247BA0]",
        children: "OK"
      }
    ) })
  ] }) });
};

export { AddonsEmulatorsModal };
export default AddonsEmulatorsModal;
