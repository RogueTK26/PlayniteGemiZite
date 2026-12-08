import { formatPlaytime, formatBytes } from "./formatters";
import { buildBazziteLaunchCommand } from "./bazziteCommand";
import { Library, Play } from 'lucide-react';

const ALL_LIBRARY_COLUMNS = [
  "Steam",
  "itch.io",
  "Epic Games Launcher",
  "Heroic",
  "Lutris",
  "Nintendo eShop",
  "Android",
  "Google Play",
  "Physical / OCR",
  "Flatpak",
  "EmuDeck",
  "Waydroid",
  "Distrobox",
  "AppImage"
];
function normalizeTitleKey(title) {
  return title.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function getAllOwnedCopiesForGame(game, allGames) {
  const copies = [
    {
      library: game.library,
      platform: game.platforms.join(", ") || "Linux",
      isInstalled: game.isInstalled,
      runnerType: game.bazziteConfig.runnerType,
      installDirectory: game.installDirectory
    }
  ];
  if (game.additionalOwnedCopies) {
    game.additionalOwnedCopies.forEach((c) => {
      if (!copies.some((existing) => existing.library === c.library && existing.platform === c.platform)) {
        copies.push(c);
      }
    });
  }
  if (allGames) {
    const key = normalizeTitleKey(game.canonicalTitle || game.name);
    allGames.forEach((other) => {
      if (other.id !== game.id && normalizeTitleKey(other.canonicalTitle || other.name) === key) {
        if (!copies.some((existing) => existing.library === other.library)) {
          copies.push({
            library: other.library,
            platform: other.platforms.join(", ") || "Linux",
            isInstalled: other.isInstalled,
            runnerType: other.bazziteConfig.runnerType,
            installDirectory: other.installDirectory
          });
        }
      }
    });
  }
  return copies;
}
function buildMultiPlatformOwnershipMatrix(games) {
  const grouped = /* @__PURE__ */ new Map();
  games.forEach((g) => {
    const key = normalizeTitleKey(g.canonicalTitle || g.name);
    const list = grouped.get(key) || [];
    list.push(g);
    grouped.set(key, list);
  });
  const rows = [];
  grouped.forEach((groupGames) => {
    const primary = groupGames[0];
    const allCopies = getAllOwnedCopiesForGame(primary, games);
    const ownershipByLibrary = {};
    ALL_LIBRARY_COLUMNS.forEach((lib) => {
      ownershipByLibrary[lib] = allCopies.find((c) => c.library === lib) || null;
    });
    const librariesSet = /* @__PURE__ */ new Set();
    const platformsSet = /* @__PURE__ */ new Set();
    allCopies.forEach((c) => {
      librariesSet.add(c.library);
      platformsSet.add(c.platform);
    });
    const totalPlaytimeSeconds = groupGames.reduce((sum, g) => sum + g.playtime, 0);
    rows.push({
      canonicalTitle: primary.canonicalTitle || primary.name,
      primaryGame: primary,
      allCopies,
      librariesList: Array.from(librariesSet),
      platformsList: Array.from(platformsSet),
      isMultiPlatform: allCopies.length > 1,
      totalPlaytimeSeconds,
      ownershipByLibrary
    });
  });
  return rows.sort((a, b) => {
    if (a.isMultiPlatform !== b.isMultiPlatform) {
      return a.isMultiPlatform ? -1 : 1;
    }
    return a.canonicalTitle.localeCompare(b.canonicalTitle);
  });
}
function generateCsvOwnershipExport(games) {
  const rows = buildMultiPlatformOwnershipMatrix(games);
  const headers = [
    "Game Title",
    "Multi-Platform Owned",
    "Total Copies Owned",
    "All Libraries At-a-Glance",
    "All Hardware/OS Platforms",
    ...ALL_LIBRARY_COLUMNS.map((lib) => `[${lib}]`),
    "Primary Runner",
    "Completion Status",
    "Playtime",
    "Install Size",
    "Bazzite Launch Command"
  ];
  const escapeCsv = (val) => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const lines = [headers.map(escapeCsv).join(",")];
  rows.forEach((row) => {
    const line = [
      row.canonicalTitle,
      row.isMultiPlatform ? "YES (Multi-Platform)" : "Single Platform",
      row.allCopies.length,
      row.librariesList.join(" | "),
      row.platformsList.join(" | "),
      ...ALL_LIBRARY_COLUMNS.map((lib) => {
        const copy = row.ownershipByLibrary[lib];
        if (!copy) {
          return "-";
        }
        return `${copy.isInstalled ? "INSTALLED" : "OWNED"} (${copy.platform})`;
      }),
      row.primaryGame.bazziteConfig.runnerType,
      row.primaryGame.completionStatus,
      formatPlaytime(row.totalPlaytimeSeconds),
      formatBytes(row.primaryGame.installSizeBytes),
      buildBazziteLaunchCommand(row.primaryGame)
    ];
    lines.push(line.map(escapeCsv).join(","));
  });
  return lines.join("\n");
}
function generateJsonOwnershipExport(games) {
  const rows = buildMultiPlatformOwnershipMatrix(games);
  const payload = {
    exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
    client: "Playnite for Linux & Bazzite Edition",
    summary: {
      totalUniqueGames: rows.length,
      totalCrossPlatformCopies: rows.reduce((acc, r) => acc + r.allCopies.length, 0),
      multiPlatformGamesCount: rows.filter((r) => r.isMultiPlatform).length,
      librariesCovered: Array.from(new Set(rows.flatMap((r) => r.librariesList)))
    },
    multiPlatformAtAGlanceMatrix: rows.map((r) => ({
      title: r.canonicalTitle,
      ownedOnMultiplePlatforms: r.isMultiPlatform,
      copyCount: r.allCopies.length,
      atAGlanceLibraries: r.librariesList.join(" · "),
      atAGlancePlatforms: r.platformsList.join(" · "),
      platformMatrix: Object.fromEntries(
        ALL_LIBRARY_COLUMNS.map((lib) => [
          lib,
          r.ownershipByLibrary[lib] ? {
            owned: true,
            installed: r.ownershipByLibrary[lib].isInstalled,
            platform: r.ownershipByLibrary[lib].platform,
            runner: r.ownershipByLibrary[lib].runnerType
          } : { owned: false }
        ])
      ),
      playtimeFormatted: formatPlaytime(r.totalPlaytimeSeconds),
      completionStatus: r.primaryGame.completionStatus,
      bazziteLaunchCommand: buildBazziteLaunchCommand(r.primaryGame),
      fullGameRecord: r.primaryGame
    }))
  };
  return JSON.stringify(payload, null, 2);
}
function generateMarkdownOwnershipExport(games) {
  const rows = buildMultiPlatformOwnershipMatrix(games);
  const multiCount = rows.filter((r) => r.isMultiPlatform).length;
  const totalCopies = rows.reduce((acc, r) => acc + r.allCopies.length, 0);
  let md = `# Playnite Bazzite — Complete Game Library & Multi-Platform Ownership Report

`;
  md += `- **Export Date**: ${(/* @__PURE__ */ new Date()).toISOString().split("T")[0]}
`;
  md += `- **Unique Titles**: ${rows.length}
`;
  md += `- **Total Platform Copies Owned**: ${totalCopies}
`;
  md += `- **Games Owned on Multiple Platforms**: ${multiCount}

`;
  md += `## At-a-Glance Multi-Platform Ownership Matrix

`;
  md += `| Game Title | Copies | Owned Libraries (At-a-Glance) | Steam | itch.io | Epic Native | Heroic | Lutris | Nintendo eShop | Flatpak | EmuDeck | Waydroid | Playtime |
`;
  md += `| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
`;
  rows.forEach((r) => {
    const cell = (lib) => {
      const c = r.ownershipByLibrary[lib];
      if (!c) {
        return "·";
      }
      return c.isInstalled ? "✓ (Installed)" : "✓ (Owned)";
    };
    md += `| **${r.canonicalTitle}** | ${r.allCopies.length} | ${r.librariesList.join(", ")} | ${cell("Steam")} | ${cell("itch.io")} | ${cell("Epic Games Launcher")} | ${cell("Heroic")} | ${cell("Lutris")} | ${cell("Nintendo eShop")} | ${cell("Flatpak")} | ${cell("EmuDeck")} | ${cell("Waydroid")} | ${formatPlaytime(r.totalPlaytimeSeconds)} |
`;
  });
  return md;
}
function triggerBrowserDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export { ALL_LIBRARY_COLUMNS, getAllOwnedCopiesForGame, buildMultiPlatformOwnershipMatrix, generateCsvOwnershipExport, generateJsonOwnershipExport, generateMarkdownOwnershipExport, triggerBrowserDownload };
