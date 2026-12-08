import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { ArrowLeft, ChevronDown, ChevronRight, Filter, Library } from 'lucide-react';
import { formatPlaytime, formatBytes } from '../utils/formatters';

const StatisticsView = ({
  games,
  onNavigateBack,
  onSelectGame
}) => {
  const [includeHidden, setIncludeHidden] = reactExports.useState(false);
  const [globalExpanded, setGlobalExpanded] = reactExports.useState(true);
  const [filteredExpanded, setFilteredExpanded] = reactExports.useState(true);
  const [filterDimension, setFilterDimension] = reactExports.useState("Library");
  const [selectedDimensionValue, setSelectedDimensionValue] = reactExports.useState("Steam");
  const activeGames = reactExports.useMemo(
    () => includeHidden ? games : games.filter((g) => !g.hidden),
    [games, includeHidden]
  );
  const dimensionValues = reactExports.useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    activeGames.forEach((g) => {
      if (filterDimension === "Library") {
        set.add(g.library);
      }
      if (filterDimension === "Genre") {
        g.genres.forEach((x) => set.add(x));
      }
      if (filterDimension === "Platform") {
        g.platforms.forEach((x) => set.add(x));
      }
    });
    return Array.from(set).sort();
  }, [activeGames, filterDimension]);
  const effectiveSelectedValue = dimensionValues.includes(selectedDimensionValue) ? selectedDimensionValue : dimensionValues[0] || "";
  const filteredGames = reactExports.useMemo(() => {
    if (!effectiveSelectedValue) {
      return activeGames;
    }
    return activeGames.filter((g) => {
      if (filterDimension === "Library") {
        return g.library === effectiveSelectedValue;
      }
      if (filterDimension === "Genre") {
        return g.genres.includes(effectiveSelectedValue);
      }
      return g.platforms.includes(effectiveSelectedValue);
    });
  }, [activeGames, filterDimension, effectiveSelectedValue]);
  const computeStats = (list) => {
    const totalCount = list.length;
    const pct = (n) => totalCount > 0 ? Math.round(n / totalCount * 100) : 0;
    const installed = list.filter((g) => g.isInstalled).length;
    const notInstalled = totalCount - installed;
    const hidden = list.filter((g) => g.hidden).length;
    const favorite = list.filter((g) => g.favorite).length;
    const totalPlayTime = list.reduce((acc, g) => acc + g.playtime, 0);
    const averagePlayTime = totalCount > 0 ? Math.round(totalPlayTime / totalCount) : 0;
    const totalInstallSize = list.filter((g) => g.isInstalled).reduce((acc, g) => acc + g.installSizeBytes, 0);
    const topPlayed = [...list].sort((a, b) => b.playtime - a.playtime).slice(0, 8).map((g) => ({
      game: g,
      name: g.name,
      value: g.playtime,
      percentage: totalPlayTime > 0 ? Math.round(g.playtime / totalPlayTime * 100) : 0
    }));
    const completionCounts = /* @__PURE__ */ new Map();
    list.forEach((g) => {
      completionCounts.set(
        g.completionStatus,
        (completionCounts.get(g.completionStatus) || 0) + 1
      );
    });
    const completionStates = Array.from(completionCounts.entries()).map(([name2, value]) => ({ name: name2, value, percentage: pct(value) })).sort((a, b) => b.value - a.value);
    const providerCounts = /* @__PURE__ */ new Map();
    list.forEach((g) => {
      providerCounts.set(g.library, (providerCounts.get(g.library) || 0) + 1);
    });
    const gameProviders = Array.from(providerCounts.entries()).map(([name2, value]) => ({ name: name2, value, percentage: pct(value) })).sort((a, b) => b.value - a.value);
    return {
      totalCount,
      installed: { value: installed, percentage: pct(installed) },
      notInstalled: { value: notInstalled, percentage: pct(notInstalled) },
      hidden: { value: hidden, percentage: pct(hidden) },
      favorite: { value: favorite, percentage: pct(favorite) },
      totalPlayTime,
      averagePlayTime,
      totalInstallSize,
      topPlayed,
      completionStates,
      gameProviders
    };
  };
  const globalStats = reactExports.useMemo(() => computeStats(activeGames), [activeGames]);
  const subStats = reactExports.useMemo(() => computeStats(filteredGames), [filteredGames]);
  const renderOverallBox = (stats) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3 min-w-[250px] flex-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#55CDFF] border-b border-[#2C3A67] pb-1.5 mb-2 uppercase tracking-wider", children: "Overview" }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "All" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold", children: stats.totalCount })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Installed" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          stats.installed.value,
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] ml-2", children: [
            "(",
            stats.installed.percentage,
            "%)"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Not Installed" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          stats.notInstalled.value,
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] ml-2", children: [
            "(",
            stats.notInstalled.percentage,
            "%)"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Hidden" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          stats.hidden.value,
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] ml-2", children: [
            "(",
            stats.hidden.percentage,
            "%)"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Favorite" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
          stats.favorite.value,
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] ml-2", children: [
            "(",
            stats.favorite.percentage,
            "%)"
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t border-[#2C3A67]/60 pt-1.5 mt-1.5 flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Total Time Played" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#78ffa0] font-medium", children: formatPlaytime(stats.totalPlayTime, true) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Average Time Played" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: formatPlaytime(stats.averagePlayTime, true) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-t border-[#2C3A67]/60 pt-1.5 mt-1.5 flex justify-between", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Total Install Size" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: formatBytes(stats.totalInstallSize) })
      ] })
    ] })
  ] });
  const renderCompletionBox = (stats) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3 min-w-[230px] flex-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#55CDFF] border-b border-[#2C3A67] pb-1.5 mb-2 uppercase tracking-wider", children: "Completion Status" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5 text-xs", children: stats.completionStates.map((st) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate pr-2", children: st.name }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 shrink-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: st.value }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] w-9 text-right", children: [
          st.percentage,
          "%"
        ] })
      ] })
    ] }, st.name)) })
  ] });
  const renderTopPlayedBox = (stats) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3 min-w-[300px] flex-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#55CDFF] border-b border-[#2C3A67] pb-1.5 mb-2 uppercase tracking-wider", children: "Most Played Games" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5 text-xs", children: stats.topPlayed.map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          onClick: () => {
            onSelectGame(item.game.id);
            onNavigateBack();
          },
          className: "text-left text-[#55CDFF] hover:underline truncate max-w-[190px]",
          title: item.name,
          children: item.name
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 shrink-0", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: formatPlaytime(item.value, false) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] w-9 text-right", children: [
          item.percentage,
          "%"
        ] })
      ] })
    ] }, item.game.id)) })
  ] });
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 flex flex-col h-full overflow-hidden", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-6 px-5 py-3 border-b border-[#662C3A67]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          onClick: onNavigateBack,
          className: "flex items-center gap-2 text-[#55CDFF] hover:text-white transition-colors",
          title: "Back to Library",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowLeft, { className: "h-5 w-5" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-medium text-[#f2f2f2]", children: "Statistics" })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 text-xs text-[#f2f2f2] cursor-pointer ml-6", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "input",
          {
            type: "checkbox",
            checked: includeHidden,
            onChange: (e) => setIncludeHidden(e.target.checked)
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Include hidden games" })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-5 space-y-5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225]/60", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setGlobalExpanded(!globalExpanded),
            className: "w-full flex items-center gap-2 px-4 py-2.5 text-left font-semibold text-sm bg-gradient-to-r from-[#2C3A67] to-transparent",
            children: [
              globalExpanded ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Global Statistics" })
            ]
          }
        ),
        globalExpanded && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-wrap gap-4", children: [
          renderOverallBox(globalStats),
          renderCompletionBox(globalStats),
          renderTopPlayedBox(globalStats),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3 min-w-[230px] flex-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#55CDFF] border-b border-[#2C3A67] pb-1.5 mb-2 uppercase tracking-wider", children: "Source Library" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5 text-xs", children: globalStats.gameProviders.map((prov) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate pr-2", children: prov.name }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 shrink-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: prov.value }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#a3a3a3] w-9 text-right", children: [
                  prov.percentage,
                  "%"
                ] })
              ] })
            ] }, prov.name)) })
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225]/60", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setFilteredExpanded(!filteredExpanded),
            className: "w-full flex items-center gap-2 px-4 py-2.5 text-left font-semibold text-sm bg-gradient-to-r from-[#2C3A67] to-transparent",
            children: [
              filteredExpanded ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { className: "h-4 w-4" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronRight, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Filtered Statistics" })
            ]
          }
        ),
        filteredExpanded && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 flex flex-wrap gap-4", children: [
          renderOverallBox(subStats),
          renderCompletionBox(subStats),
          renderTopPlayedBox(subStats),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#151e3d]/70 p-3 min-w-[220px]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-semibold text-[#55CDFF] border-b border-[#2C3A67] pb-1.5 mb-2 uppercase tracking-wider", children: "Filter By" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "select",
              {
                value: filterDimension,
                onChange: (e) => setFilterDimension(e.target.value),
                className: "w-full border border-[#3e6184] bg-[#0a0e1e] px-2 py-1 text-xs text-[#f2f2f2] mb-2",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Library", children: "Source Library" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Genre", children: "Genre" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: "Platform", children: "Platform" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-40 overflow-y-auto space-y-1", children: (dimensionValues as string[]).map((val: string) => /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => setSelectedDimensionValue(val),
                className: `w-full text-left px-2 py-1 text-xs transition-colors ${effectiveSelectedValue === val ? "bg-[#2C3A67] text-[#55CDFF] font-semibold" : "text-[#f2f2f2] hover:bg-[#2C3A67]/40"}`,
                children: val
              },
              val
            )) })
          ] })
        ] })
      ] })
    ] })
  ] });
};

export { StatisticsView };
export default StatisticsView;
