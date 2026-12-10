import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { ArrowLeft, Clock, Download, Filter, Gamepad2, Layers, Library, Monitor, Play, Star, Terminal } from 'lucide-react';
import { formatPlaytime, formatLastActivity } from '../utils/formatters';
import { getAllOwnedCopiesForGame, generateCsvOwnershipExport, triggerBrowserDownload } from '../utils/libraryExporter';
import { buildBazziteLaunchCommand } from '../utils/bazziteCommand';
import { generateCleanGameCoverDataUri, generateCleanGameHeroDataUri } from '../utils/coverArtResolver';

const FullscreenModeView = ({
  games,
  presets,
  activePresetId,
  onApplyPreset,
  onPlayOrInstall,
  onExitFullscreen
}) => {
  const [selectedIndex, setSelectedIndex] = reactExports.useState(0);
  const [clockText, setClockText] = reactExports.useState(
    () => (/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
  );
  reactExports.useEffect(() => {
    const timer = setInterval(() => {
      setClockText((/* @__PURE__ */ new Date()).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
    }, 3e4);
    return () => clearInterval(timer);
  }, []);
  const safeIndex = games.length > 0 ? Math.min(selectedIndex, games.length - 1) : 0;
  const activeGame = games[safeIndex] || null;
  reactExports.useEffect(() => {
    const handleKey = (e) => {
      if (e.key === "ArrowRight") {
        setSelectedIndex((i) => games.length ? (i + 1) % games.length : 0);
      } else if (e.key === "ArrowLeft") {
        setSelectedIndex((i) => games.length ? (i - 1 + games.length) % games.length : 0);
      } else if (e.key === "Enter" && activeGame) {
        onPlayOrInstall(activeGame);
      } else if (e.key === "Escape" || e.key === "F11") {
        onExitFullscreen();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [games.length, activeGame, onPlayOrInstall, onExitFullscreen]);
  const activeCopies = activeGame ? getAllOwnedCopiesForGame(activeGame, games) : [];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative h-screen w-screen overflow-hidden bg-[#0D1225] text-[#f2f2f2] flex flex-col justify-between select-none", children: [
    activeGame && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 pointer-events-none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "img",
        {
          src: activeGame.backgroundImage,
          alt: activeGame.name,
          referrerPolicy: "no-referrer",
          onError: (e) => {
            e.target.src = generateCleanGameHeroDataUri(activeGame.name, activeGame.library);
          },
          className: "h-full w-full object-cover opacity-35 transition-all duration-500 scale-105"
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 bg-gradient-to-t from-[#0D1225] via-[#0D1225]/70 to-[#0D1225]/85" })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 flex flex-wrap items-center justify-between gap-4 px-8 py-5 border-b border-[#3355CDFF]/40 bg-[#0D1225]/70 backdrop-blur-sm", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 overflow-x-auto", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "img",
          {
            src: "/assets/playnite-logo-fullscreen.svg",
            onError: (e) => {
              e.target.src = "/assets/applogo.png";
            },
            alt: "Playnite Fullscreen",
            className: "h-8 w-8 shrink-0"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-2", children: presets.map((preset) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: () => {
              onApplyPreset(preset);
              setSelectedIndex(0);
            },
            className: `px-3.5 py-1.5 text-xs font-semibold tracking-wide transition-all border whitespace-nowrap shrink-0 ${activePresetId === preset.id ? "border-[#55CDFF] bg-[#2C3A67] text-[#55CDFF] shadow-lg" : "border-transparent bg-[#151e3d]/70 text-[#a3a3a3] hover:text-white"}`,
            children: preset.name
          },
          preset.id
        )) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-4 text-xs shrink-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => {
              const csv = generateCsvOwnershipExport(games);
              triggerBrowserDownload(
                "playnite-bazzite-library-matrix.csv",
                csv,
                "text/csv;charset=utf-8;"
              );
            },
            className: "flex items-center gap-1.5 border border-[#78ffa0]/70 bg-[#151e3d] px-3 py-1.5 font-semibold text-[#78ffa0] hover:bg-[#2C3A67] whitespace-nowrap shrink-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
              " Export Library CSV"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 text-[#55CDFF]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "h-4 w-4" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Bazzite Gamescope Session" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-sm tracking-wider tabular-nums", children: clockText }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: onExitFullscreen,
            className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#0a0e1e] px-3.5 py-1.5 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67] whitespace-nowrap shrink-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { className: "h-4 w-4" }),
              " Desktop Mode (F11)"
            ]
          }
        )
      ] })
    ] }),
    activeGame ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative z-10 px-12 my-auto flex flex-col md:flex-row items-start md:items-end justify-between gap-8", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3.5 max-w-3xl", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-[#55CDFF]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold", children: activeGame.library }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          activeGame.bazziteConfig.runnerType,
          " (",
          activeGame.bazziteConfig.protonVersion,
          ")"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#78ffa0]", children: [
          "ProtonDB: ",
          activeGame.bazziteConfig.controller.protonDbTier
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "·" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: activeGame.completionStatus })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "h1",
        {
          className: "text-3xl md:text-5xl font-bold text-white drop-shadow-md",
          style: { textWrap: "balance" },
          children: activeGame.name
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2 text-xs text-[#f2f2f2]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "h-4 w-4 text-[#55CDFF]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Owned Platforms:" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#78ffa0] font-semibold", children: activeCopies.map((c) => `${c.library} (${c.platform})`).join(" · ") })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-5 text-sm text-[#a3a3a3] tabular-nums", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5 text-[#f2f2f2]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "h-4 w-4 text-[#55CDFF]" }),
          "Time Played: ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: formatPlaytime(activeGame.playtime) })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          "Last Played:",
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#f2f2f2]", children: formatLastActivity(activeGame.lastActivity) })
        ] }),
        activeGame.communityScore && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1 text-[#78ffa0]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { className: "h-4 w-4 fill-current" }),
          " ",
          activeGame.communityScore,
          "% Score"
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1 text-[#55CDFF] text-xs font-mono", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Terminal, { className: "h-3.5 w-3.5" }),
          "Gamescope ",
          activeGame.bazziteConfig.gamescope.outputWidth,
          "x",
          activeGame.bazziteConfig.gamescope.outputHeight,
          " (",
          activeGame.bazziteConfig.gamescope.upscaler.toUpperCase(),
          ")"
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "text-sm text-[#f2f2f2]/90 line-clamp-2 leading-relaxed",
          dangerouslySetInnerHTML: { __html: activeGame.description }
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-2 flex items-center gap-4", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          onClick: () => onPlayOrInstall(activeGame),
          className: "flex items-center gap-2.5 border-2 border-[#55CDFF] bg-[#2C3A67] px-8 py-3 text-base font-bold text-white hover:bg-[#247BA0] shadow-xl transition-transform active:scale-95",
          children: activeGame.isInstalled ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Play, { className: "h-5 w-5 fill-current" }),
            activeGame.isLaunching ? "RUNNING IN GAMESCOPE..." : "PLAY"
          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-5 w-5" }),
            activeGame.isInstalling ? "INSTALLING..." : "INSTALL"
          ] })
        }
      ) })
    ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative z-10 m-auto text-center text-[#a3a3a3]", children: "No games match the current Fullscreen filter preset." }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 px-10 pb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-4 overflow-x-auto py-4", children: games.map((game, idx) => {
        const isSelected = idx === safeIndex;
        const copies = getAllOwnedCopiesForGame(game, games);
        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setSelectedIndex(idx),
            onDoubleClick: () => onPlayOrInstall(game),
            className: `group relative shrink-0 w-40 h-56 transition-all duration-200 text-left overflow-hidden bg-[#151e3d] ${isSelected ? "ring-3 ring-[#55CDFF] scale-105 shadow-2xl z-10" : "opacity-70 hover:opacity-100 border border-[#2C3A67]"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "img",
                {
                  src: game.coverImage,
                  alt: game.name,
                  referrerPolicy: "no-referrer",
                  onError: (e) => {
                    e.target.src = generateCleanGameCoverDataUri(game.name, game.library, (game.platforms && game.platforms[0]) || "");
                  },
                  className: "h-full w-full object-cover"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/75 to-transparent p-2.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-white truncate", children: game.name }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] text-[#55CDFF] truncate", children: copies.map((c) => c.library).join(" · ") })
              ] })
            ]
          },
          game.id
        );
      }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-t border-[#3355CDFF]/30 pt-3 text-xs text-[#a3a3a3]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "border border-[#55CDFF] bg-[#151e3d] px-1.5 py-0.5 text-[#55CDFF] font-bold", children: "A / Enter" }),
            "Launch via Gamescope"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "border border-[#3e6184] bg-[#151e3d] px-1.5 py-0.5 text-white", children: "◀ / ▶" }),
            "Navigate Tiles"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("kbd", { className: "border border-[#3e6184] bg-[#151e3d] px-1.5 py-0.5 text-white", children: "F11 / Esc" }),
            "Return to Desktop UI"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 tabular-nums", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Filter, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
            "Showing ",
            games.length,
            " Bazzite games · Item ",
            games.length ? safeIndex + 1 : 0,
            " of",
            " ",
            games.length
          ] })
        ] })
      ] })
    ] })
  ] });
};

export { FullscreenModeView };
export default FullscreenModeView;
