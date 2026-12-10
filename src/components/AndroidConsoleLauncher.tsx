import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { Camera, Clock, Gamepad2, Info, Layers, LayoutGrid, Library, Moon, Play, Star, Sun, Trophy, X } from 'lucide-react';
import { formatPlaytime } from '../utils/formatters';
import { getAllOwnedCopiesForGame } from '../utils/libraryExporter';
import { useGamepadNavigation } from '../hooks/useGamepadNavigation';
import {
  generateCleanGameCoverDataUri,
  generateCleanGameHeroDataUri,
  isLegacyWrongBoxartUrl
} from '../utils/coverArtResolver';

const CONSOLE_SYSTEMS = [
  { id: "all", label: "All Games", subtitle: "Unified Multi-Platform Library", matcher: () => true },
  {
    id: "android",
    label: "Android",
    subtitle: "Native Android Apps & Handheld Games",
    matcher: (g) => g.library === "Android" || g.library === "Google Play" || g.platforms.some((p) => /android/i.test(p))
  },
  {
    id: "switch2",
    label: "Switch 2",
    subtitle: "Nintendo eShop & Physical",
    matcher: (g) => g.platforms.some((p) => /switch 2/i.test(p))
  },
  {
    id: "switch",
    label: "Switch",
    subtitle: "Nintendo eShop & Physical",
    matcher: (g) => g.platforms.some((p) => /nintendo switch$/i.test(p) || /switch/i.test(p) && !/switch 2/i.test(p))
  },
  {
    id: "wiiu",
    label: "Wii U",
    subtitle: "Wii U eShop & Discs",
    matcher: (g) => g.platforms.some((p) => /wii u/i.test(p))
  },
  {
    id: "n3ds",
    label: "3DS / N3DS",
    subtitle: "3DS, 2DS & New 3DS/N2DS",
    matcher: (g) => g.platforms.some((p) => /3ds|2ds/i.test(p))
  },
  {
    id: "wii-dsi",
    label: "Wii & DSi",
    subtitle: "Wii Shop Channel & Nintendo DSi Shop",
    matcher: (g) => g.platforms.some((p) => /\bwii\b|dsi/i.test(p) && !/wii u/i.test(p))
  },
  {
    id: "pc-linux",
    label: "Linux & PC",
    subtitle: "Steam, Heroic, Epic, itch.io & Lutris",
    matcher: (g) => ["Steam", "itch.io", "Epic Games Launcher", "Heroic", "Lutris", "Flatpak", "AppImage"].includes(g.library)
  },
  {
    id: "emulators",
    label: "Emulation",
    subtitle: "EmuDeck & Android Emulators",
    matcher: (g) => g.library === "EmuDeck" || Boolean(g.emulatorProfile) || Boolean(g.androidEmulatorPackage)
  }
];
function AndroidConsoleLauncher({
  games,
  allGames,
  addons,
  isTablet,
  appearanceMode,
  onCycleAppearance,
  onSwitchToMaterialHub,
  onOpenCameraOcr,
  onSelectGameDetail,
  onLaunchGame,
  onToggleFavorite
}) {
  var _a, _b;
  const [systemIdx, setSystemIdx] = reactExports.useState(0);
  const [selectedGameIdx, setSelectedGameIdx] = reactExports.useState(0);
  const coverStripRef = reactExports.useRef(null);
  const successStoryEnabled = addons.some((a) => a.id === "addon-successstory" && a.enabled);
  const hltbEnabled = addons.some((a) => a.id === "addon-hltb" && a.enabled);
  const duplicateHiderEnabled = addons.some((a) => a.id === "addon-duplicatehider" && a.enabled);
  const activeSystems = reactExports.useMemo(() => {
    return CONSOLE_SYSTEMS.filter((sys) => sys.id === "all" || games.some(sys.matcher));
  }, [games]);
  const currentSystem = activeSystems[Math.min(systemIdx, activeSystems.length - 1)] || activeSystems[0];
  const systemGames = reactExports.useMemo(() => {
    return games.filter(currentSystem.matcher);
  }, [games, currentSystem]);
  const safeGameIdx = Math.min(selectedGameIdx, Math.max(0, systemGames.length - 1));
  const focusedGame = systemGames[safeGameIdx] || null;
  const focusedCopies = reactExports.useMemo(() => {
    if (!focusedGame) return [];
    return getAllOwnedCopiesForGame(focusedGame, allGames);
  }, [focusedGame, allGames]);
  const scrollCoverIntoView = (idx) => {
    const container = coverStripRef.current;
    if (!container) return;
    const child = container.children[idx];
    child == null ? void 0 : child.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  };
  const controller = useGamepadNavigation({
    enabled: true,
    enableKeyboardArrows: true,
    onAction: (action) => {
      if (action === "left") {
        setSelectedGameIdx((prev) => {
          const next = Math.max(0, prev - 1);
          scrollCoverIntoView(next);
          return next;
        });
      } else if (action === "right") {
        setSelectedGameIdx((prev) => {
          const next = Math.min(Math.max(0, systemGames.length - 1), prev + 1);
          scrollCoverIntoView(next);
          return next;
        });
      } else if (action === "prevSection" || action === "up") {
        setSystemIdx((prev) => (prev - 1 + activeSystems.length) % activeSystems.length);
        setSelectedGameIdx(0);
      } else if (action === "nextSection" || action === "down") {
        setSystemIdx((prev) => (prev + 1) % activeSystems.length);
        setSelectedGameIdx(0);
      } else if (action === "confirm" && focusedGame) {
        onSelectGameDetail(focusedGame);
      } else if (action === "actionX") {
        onOpenCameraOcr();
      } else if (action === "actionY") {
        onSwitchToMaterialHub();
      }
    }
  });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "relative flex flex-col h-full w-full overflow-hidden select-none",
      style: { backgroundColor: "var(--android-bg)", color: "var(--android-text)" },
      children: [
        focusedGame && (!isLegacyWrongBoxartUrl(focusedGame.backgroundImage) || !isLegacyWrongBoxartUrl(focusedGame.coverImage)) ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src: !isLegacyWrongBoxartUrl(focusedGame.backgroundImage) ? focusedGame.backgroundImage : focusedGame.coverImage,
            alt: "",
            "aria-hidden": "true",
            referrerPolicy: "no-referrer",
            onError: (e) => {
              (e.target as HTMLImageElement).src = generateCleanGameHeroDataUri(focusedGame.name, focusedGame.library);
            },
            className: "absolute inset-0 w-full h-full object-cover opacity-40 scale-105 transition-opacity duration-300 pointer-events-none"
          }
        ) : null,
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 pointer-events-none",
            style: {
              background: "linear-gradient(180deg, var(--android-scrim-top) 0%, var(--android-scrim-mid) 52%, var(--android-scrim-bottom) 100%)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("header", { className: "relative z-10 flex items-center justify-between gap-2 px-4 pt-safe min-h-[56px] py-2 shrink-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "w-5 h-5 shrink-0", style: { color: "var(--android-accent)" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-display font-bold text-sm sm:text-base tracking-tight truncate", children: "Console Launcher" }),
            controller.connected && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[11px] opacity-75 truncate hidden sm:inline", children: [
              "· ",
              controller.name
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: onCycleAppearance,
                className: "min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl border transition-colors",
                style: {
                  backgroundColor: "var(--android-surface-1)",
                  borderColor: "var(--android-border)"
                },
                title: `Appearance: ${appearanceMode}`,
                "aria-label": "Toggle Dark / Light Mode",
                children: appearanceMode === "light" ? /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { className: "w-4 h-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: "w-4 h-4" })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: onOpenCameraOcr,
                className: "min-h-[44px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap",
                style: {
                  backgroundColor: "var(--android-surface-1)",
                  borderColor: "var(--android-border)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "w-4 h-4" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "hidden sm:inline", children: "OCR Scan" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: onSwitchToMaterialHub,
                className: "min-h-[44px] px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap",
                style: {
                  backgroundColor: "var(--android-accent)",
                  color: "var(--android-accent-fg)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(LayoutGrid, { className: "w-4 h-4" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Hub Mode" })
                ]
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "nav",
          {
            "aria-label": "Console systems",
            className: "relative z-10 px-4 py-2 overflow-x-auto flex items-center gap-2 shrink-0 no-scrollbar",
            children: activeSystems.map((sys, idx) => {
              const active = idx === systemIdx;
              const count = games.filter(sys.matcher).length;
              return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => {
                    setSystemIdx(idx);
                    setSelectedGameIdx(0);
                  },
                  className: "min-h-[44px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-transform active:scale-95",
                  style: {
                    backgroundColor: active ? "var(--android-accent)" : "var(--android-surface-1)",
                    color: active ? "var(--android-accent-fg)" : "var(--android-text)",
                    borderColor: active ? "transparent" : "var(--android-border)"
                  },
                  children: [
                    sys.label,
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono-tabular opacity-75 ml-1", children: count })
                  ]
                },
                sys.id
              );
            })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("main", { className: "relative z-10 flex-1 min-h-0 flex flex-col justify-between px-4 py-2 overflow-hidden", children: [
          focusedGame ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `flex flex-col ${isTablet ? "sm:flex-row sm:items-end justify-between gap-6" : "gap-3"} pt-1`, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 max-w-2xl", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs font-medium opacity-75", children: [
                currentSystem.label,
                " · ",
                focusedGame.source || focusedGame.library
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("h1", { className: "font-display text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight line-clamp-2", children: focusedGame.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs opacity-85 font-mono-tabular", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: focusedGame.platforms.join(" / ") || focusedGame.library }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: focusedGame.completionStatus }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: formatPlaytime(focusedGame.playtime) }),
                hltbEnabled && ((_a = focusedGame.addonData) == null ? void 0 : _a.hltbMainHours) && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "w-3.5 h-3.5" }),
                    "HLTB ",
                    focusedGame.addonData.hltbMainHours,
                    "h"
                  ] })
                ] }),
                successStoryEnabled && ((_b = focusedGame.addonData) == null ? void 0 : _b.achievementsTotal) ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Trophy, { className: "w-3.5 h-3.5" }),
                    focusedGame.addonData.achievementsUnlocked || 0,
                    "/",
                    focusedGame.addonData.achievementsTotal
                  ] })
                ] }) : null,
                duplicateHiderEnabled && focusedCopies.length > 1 && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "w-3.5 h-3.5" }),
                    focusedCopies.length,
                    " owned copies"
                  ] })
                ] })
              ] }),
              focusedGame.description && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs sm:text-sm opacity-75 line-clamp-2 max-w-xl leading-relaxed", dangerouslySetInnerHTML: { __html: focusedGame.description } })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => onLaunchGame(focusedGame),
                  className: "min-h-[48px] px-5 rounded-2xl text-sm font-bold flex items-center gap-2 shadow-lg active:scale-95 transition-transform",
                  style: {
                    backgroundColor: "var(--android-accent)",
                    color: "var(--android-accent-fg)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "w-4 h-4 fill-current" }),
                    focusedGame.isInstalled ? "Play Now" : "Launch / Details"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => onSelectGameDetail(focusedGame),
                  className: "min-h-[48px] px-4 rounded-2xl border text-xs font-semibold flex items-center gap-1.5",
                  style: {
                    backgroundColor: "var(--android-surface-1)",
                    borderColor: "var(--android-border)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { className: "w-4 h-4" }),
                    "Details"
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => onToggleFavorite(focusedGame.id),
                  className: "min-w-[48px] min-h-[48px] rounded-2xl border flex items-center justify-center",
                  style: {
                    backgroundColor: "var(--android-surface-1)",
                    borderColor: "var(--android-border)"
                  },
                  "aria-label": "Toggle favorite",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: `w-4 h-4 ${focusedGame.favorite ? "fill-amber-400 text-amber-400" : ""}` })
                }
              )
            ] })
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex flex-col items-center justify-center text-center gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm opacity-75", children: [
              "No games in ",
              currentSystem.label,
              " yet."
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: onOpenCameraOcr,
                className: "min-h-[44px] px-4 rounded-xl text-xs font-semibold",
                style: {
                  backgroundColor: "var(--android-accent)",
                  color: "var(--android-accent-fg)"
                },
                children: "Scan Games with Camera OCR"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              ref: coverStripRef,
              className: "flex items-end gap-3.5 overflow-x-auto py-3 px-1 shrink-0 snap-x snap-mandatory",
              children: systemGames.map((game, idx) => {
                const focused = idx === safeGameIdx;
                return /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: () => {
                      if (focused) {
                        onSelectGameDetail(game);
                      } else {
                        setSelectedGameIdx(idx);
                        scrollCoverIntoView(idx);
                      }
                    },
                    className: `snap-center shrink-0 rounded-2xl overflow-hidden text-left transition-transform duration-200 focus:outline-none ${focused ? "scale-105" : "opacity-75 hover:opacity-95"}`,
                    style: {
                      width: isTablet ? focused ? "164px" : "142px" : focused ? "138px" : "116px",
                      height: isTablet ? focused ? "220px" : "190px" : focused ? "186px" : "158px",
                      backgroundColor: "var(--android-surface-2)",
                      boxShadow: focused ? "0 0 0 3px var(--android-accent), 0 14px 28px rgba(0,0,0,0.45)" : "none"
                    },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "img",
                      {
                        src: !isLegacyWrongBoxartUrl(game.coverImage)
                          ? game.coverImage
                          : generateCleanGameCoverDataUri(game.name, game.library, game.platforms[0] || "", !isLegacyWrongBoxartUrl(game.icon) ? game.icon : undefined),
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
                        className: "w-full h-full object-cover"
                      }
                    )
                  },
                  game.id
                );
              })
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "footer",
          {
            className: "relative z-10 px-4 py-2 pb-safe border-t flex items-center justify-between gap-3 text-[11px] opacity-80 shrink-0",
            style: {
              backgroundColor: "var(--android-surface-1)",
              borderColor: "var(--android-border)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tabular", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "[A] Details" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "[LB/RB] System" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "[X] OCR Scan" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "[Y] Hub Mode" })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono-tabular shrink-0", children: systemGames.length > 0 ? `${safeGameIdx + 1} / ${systemGames.length}` : "0 / 0" })
            ]
          }
        )
      ]
    }
  );
}

export { AndroidConsoleLauncher };
export default AndroidConsoleLauncher;
