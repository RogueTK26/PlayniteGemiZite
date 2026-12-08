import { formatPlaytime, formatBytes } from './formatters';
import { buildBazziteLaunchCommand } from './bazziteCommand';
import {
  getCrossPlayTierMeta,
  getSetupComplexityMeta,
  resolveGameCrossPlayProfile,
} from './crossPlayEngine';

const ALL_LIBRARY_COLUMNS = [
  'Steam',
  'itch.io',
  'Epic Games Launcher',
  'Heroic',
  'Lutris',
  'Microsoft Store / Xbox',
  'Nintendo eShop',
  'Android',
  'Google Play',
  'Physical / OCR',
  'Flatpak',
  'EmuDeck',
  'Waydroid',
  'Distrobox',
  'AppImage',
];

function normalizeTitleKey(title: string): string {
  return (title || '')
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function getAllOwnedCopiesForGame(game: any, allGames?: any[]) {
  const copies = [
    {
      library: game.library,
      platform: (game.platforms || []).join(', ') || 'Linux',
      isInstalled: Boolean(game.isInstalled),
      runnerType: game.bazziteConfig?.runnerType || 'Native-Linux',
      installDirectory: game.installDirectory,
    },
  ];
  if (game.additionalOwnedCopies) {
    game.additionalOwnedCopies.forEach((c: any) => {
      if (
        !copies.some(
          (existing) => existing.library === c.library && existing.platform === c.platform
        )
      ) {
        copies.push(c);
      }
    });
  }
  if (allGames) {
    const key = normalizeTitleKey(game.canonicalTitle || game.name);
    allGames.forEach((other: any) => {
      if (
        other.id !== game.id &&
        normalizeTitleKey(other.canonicalTitle || other.name) === key
      ) {
        if (!copies.some((existing) => existing.library === other.library)) {
          copies.push({
            library: other.library,
            platform: (other.platforms || []).join(', ') || 'Linux',
            isInstalled: Boolean(other.isInstalled),
            runnerType: other.bazziteConfig?.runnerType || 'Native-Linux',
            installDirectory: other.installDirectory,
          });
        }
      }
    });
  }
  return copies;
}

function buildMultiPlatformOwnershipMatrix(games: any[]) {
  const grouped = new Map<string, any[]>();
  games.forEach((g) => {
    const key = normalizeTitleKey(g.canonicalTitle || g.name);
    const list = grouped.get(key) || [];
    list.push(g);
    grouped.set(key, list);
  });

  const rows: any[] = [];
  grouped.forEach((groupGames) => {
    const primary = groupGames[0];
    const allCopies = getAllOwnedCopiesForGame(primary, games);
    const ownershipByLibrary: Record<string, any> = {};
    ALL_LIBRARY_COLUMNS.forEach((lib) => {
      ownershipByLibrary[lib] = allCopies.find((c) => c.library === lib) || null;
    });
    const librariesSet = new Set<string>();
    const platformsSet = new Set<string>();
    allCopies.forEach((c) => {
      librariesSet.add(c.library);
      platformsSet.add(c.platform);
    });
    const totalPlaytimeSeconds = groupGames.reduce((sum, g) => sum + (g.playtime || 0), 0);

    const crossPlayProfile = resolveGameCrossPlayProfile(primary, games);
    const tierMeta = getCrossPlayTierMeta(crossPlayProfile.tier);
    const complexityMeta = getSetupComplexityMeta(
      crossPlayProfile.specialRequirements.complexity
    );
    const crossPlayPoolsSummary = crossPlayProfile.pools
      .map((p) => `${p.poolName}: [${p.includedPlatforms.join(', ')}]`)
      .join(' | ');
    const crossPlayRecommendedVersion = crossPlayProfile.versionPointers
      .map(
        (v) =>
          `${v.targetScenario} -> Use ${v.recommendedStorefront} (${v.recommendedOSOrRunner})`
      )
      .join(' | ');
    const crossPlaySpecialRequirementsSummary = [
      complexityMeta.label,
      crossPlayProfile.specialRequirements.headline,
      crossPlayProfile.specialRequirements.betaBranchName
        ? `Beta Branch: ${crossPlayProfile.specialRequirements.betaBranchName}`
        : '',
      crossPlayProfile.specialRequirements.requiredLaunchFlags
        ? `Flags: ${crossPlayProfile.specialRequirements.requiredLaunchFlags}`
        : '',
    ]
      .filter(Boolean)
      .join(' — ');

    rows.push({
      canonicalTitle: primary.canonicalTitle || primary.name,
      primaryGame: primary,
      allCopies,
      librariesList: Array.from(librariesSet),
      platformsList: Array.from(platformsSet),
      isMultiPlatform: allCopies.length > 1,
      totalPlaytimeSeconds,
      ownershipByLibrary,
      crossPlayProfile,
      crossPlayTier: crossPlayProfile.tier,
      crossPlayTierLabel: tierMeta.fullLabel,
      crossPlayShortTierLabel: tierMeta.shortLabel,
      crossPlayComplexityLabel: complexityMeta.label,
      crossPlayShortComplexityLabel: complexityMeta.shortLabel,
      crossPlayIsSimple: complexityMeta.isSimple,
      crossPlayPoolsSummary,
      crossPlayRecommendedVersion,
      crossPlaySpecialRequirementsSummary,
      crossProgressionSummary: `${
        crossPlayProfile.crossProgression.supported ? 'YES' : 'NO'
      } (${crossPlayProfile.crossProgression.method})`,
    });
  });

  return rows.sort((a, b) => {
    if (a.isMultiPlatform !== b.isMultiPlatform) {
      return a.isMultiPlatform ? -1 : 1;
    }
    return a.canonicalTitle.localeCompare(b.canonicalTitle);
  });
}

function generateCsvOwnershipExport(games: any[]): string {
  const rows = buildMultiPlatformOwnershipMatrix(games);
  const headers = [
    'Game Title',
    'Cross-Play Compatibility Tier',
    'Cross-Play Setup Complexity (Simple vs Special Setup)',
    'Matchmaking Ecosystem Pools (Storefront & OS Splits)',
    'Special Requirements (Beta Branch / Launch Flags / Account)',
    'Recommended Compatible Storefront & Version Pointer',
    'Cross-Progression & Cloud Save Portability',
    'Multi-Platform Owned',
    'Total Copies Owned',
    'All Libraries At-a-Glance',
    'All Hardware/OS Platforms',
    ...ALL_LIBRARY_COLUMNS.map((lib) => `[${lib}]`),
    'Primary Runner',
    'Completion Status',
    'Playtime',
    'Install Size',
    'Bazzite Launch Command',
  ];

  const escapeCsv = (val: unknown) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.map(escapeCsv).join(',')];
  rows.forEach((row) => {
    const line = [
      row.canonicalTitle,
      row.crossPlayTierLabel,
      row.crossPlayComplexityLabel,
      row.crossPlayPoolsSummary,
      row.crossPlaySpecialRequirementsSummary,
      row.crossPlayRecommendedVersion,
      row.crossProgressionSummary,
      row.isMultiPlatform ? 'YES (Multi-Platform)' : 'Single Platform',
      row.allCopies.length,
      row.librariesList.join(' | '),
      row.platformsList.join(' | '),
      ...ALL_LIBRARY_COLUMNS.map((lib) => {
        const copy = row.ownershipByLibrary[lib];
        if (!copy) {
          return '-';
        }
        return `${copy.isInstalled ? 'INSTALLED' : 'OWNED'} (${copy.platform})`;
      }),
      row.primaryGame.bazziteConfig.runnerType,
      row.primaryGame.completionStatus,
      formatPlaytime(row.totalPlaytimeSeconds),
      formatBytes(row.primaryGame.installSizeBytes),
      buildBazziteLaunchCommand(row.primaryGame),
    ];
    lines.push(line.map(escapeCsv).join(','));
  });
  return lines.join('\n');
}

function generateJsonOwnershipExport(games: any[]): string {
  const rows = buildMultiPlatformOwnershipMatrix(games);
  const payload = {
    exportedAt: new Date().toISOString(),
    client: 'PlayniteGemiZite (Bazzite Linux, macOS arm64/x86_64 & Android Edition)',
    summary: {
      totalUniqueGames: rows.length,
      totalCrossPlatformCopies: rows.reduce((acc, r) => acc + r.allCopies.length, 0),
      multiPlatformGamesCount: rows.filter((r) => r.isMultiPlatform).length,
      storefrontSplitCrossPlayCount: rows.filter((r) => r.crossPlayTier === 'storefront-split')
        .length,
      betaBranchOrSpecialSetupCount: rows.filter((r) => !r.crossPlayIsSimple).length,
      librariesCovered: Array.from(new Set(rows.flatMap((r) => r.librariesList))),
    },
    multiPlatformAtAGlanceMatrix: rows.map((r) => ({
      title: r.canonicalTitle,
      ownedOnMultiplePlatforms: r.isMultiPlatform,
      copyCount: r.allCopies.length,
      atAGlanceLibraries: r.librariesList.join(' · '),
      atAGlancePlatforms: r.platformsList.join(' · '),
      crossPlayIntelligence: {
        tier: r.crossPlayTier,
        tierLabel: r.crossPlayTierLabel,
        setupComplexity: r.crossPlayProfile.specialRequirements.complexity,
        setupComplexityLabel: r.crossPlayComplexityLabel,
        isSimplePlugAndPlay: r.crossPlayIsSimple,
        summaryHeadline: r.crossPlayProfile.summaryHeadline,
        warningBanner: r.crossPlayProfile.warningBanner || null,
        betaBranchRequired: r.crossPlayProfile.specialRequirements.betaBranchName || null,
        requiredLaunchFlags: r.crossPlayProfile.specialRequirements.requiredLaunchFlags || null,
        stepByStepSetupGuide: r.crossPlayProfile.specialRequirements.stepByStepGuide,
        matchmakingPools: r.crossPlayProfile.pools,
        compatibleVersionPointers: r.crossPlayProfile.versionPointers,
        crossProgression: r.crossPlayProfile.crossProgression,
        linuxAntiCheat: r.crossPlayProfile.linuxAntiCheat,
        sources: r.crossPlayProfile.sources,
      },
      platformMatrix: Object.fromEntries(
        ALL_LIBRARY_COLUMNS.map((lib) => [
          lib,
          r.ownershipByLibrary[lib]
            ? {
                owned: true,
                installed: r.ownershipByLibrary[lib].isInstalled,
                platform: r.ownershipByLibrary[lib].platform,
                runner: r.ownershipByLibrary[lib].runnerType,
              }
            : { owned: false },
        ])
      ),
      playtimeFormatted: formatPlaytime(r.totalPlaytimeSeconds),
      completionStatus: r.primaryGame.completionStatus,
      bazziteLaunchCommand: buildBazziteLaunchCommand(r.primaryGame),
      fullGameRecord: r.primaryGame,
    })),
  };
  return JSON.stringify(payload, null, 2);
}

function generateMarkdownOwnershipExport(games: any[]): string {
  const rows = buildMultiPlatformOwnershipMatrix(games);
  const multiCount = rows.filter((r) => r.isMultiPlatform).length;
  const totalCopies = rows.reduce((acc, r) => acc + r.allCopies.length, 0);
  const storefrontSplitCount = rows.filter((r) => r.crossPlayTier === 'storefront-split').length;

  let md = `# PlayniteGemiZite — Complete Game Library, Cross-Play Ecosystem & Multi-Platform Ownership Report\n\n`;
  md += `- **Export Date**: ${new Date().toISOString().split('T')[0]}\n`;
  md += `- **Unique Titles**: ${rows.length}\n`;
  md += `- **Total Platform Copies Owned**: ${totalCopies}\n`;
  md += `- **Games Owned on Multiple Platforms**: ${multiCount}\n`;
  md += `- **Storefront-Split Cross-Play Games (e.g. Windows Store + Xbox vs. Steam)**: ${storefrontSplitCount}\n\n`;

  md += `## 1. Cross-Play Ecosystem Pools, Setup Complexity & Compatible Version Pointers\n\n`;
  md += `| Game Title | Cross-Play Tier | Setup Complexity (Simple vs. Special) | Matchmaking Pools & Storefront Splits | Special Setup / Beta Branch / Recommended Version |\n`;
  md += `| :--- | :--- | :--- | :--- | :--- |\n`;
  rows.forEach((r) => {
    md += `| **${r.canonicalTitle}** | ${r.crossPlayShortTierLabel} | ${r.crossPlayShortComplexityLabel} | ${r.crossPlayPoolsSummary} | ${r.crossPlaySpecialRequirementsSummary} ${
      r.crossPlayRecommendedVersion ? `(${r.crossPlayRecommendedVersion})` : ''
    } |\n`;
  });

  md += `\n## 2. At-a-Glance Multi-Platform Ownership Matrix\n\n`;
  md += `| Game Title | Copies | Owned Libraries (At-a-Glance) | Steam | MS Store / Xbox | itch.io | Epic Native | Heroic | Lutris | Nintendo eShop | Flatpak | EmuDeck | Waydroid | Playtime |\n`;
  md += `| :--- | :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |\n`;
  rows.forEach((r) => {
    const cell = (lib: string) => {
      const c = r.ownershipByLibrary[lib];
      if (!c) {
        return '·';
      }
      return c.isInstalled ? '✓ (Installed)' : '✓ (Owned)';
    };
    md += `| **${r.canonicalTitle}** | ${r.allCopies.length} | ${r.librariesList.join(', ')} | ${cell(
      'Steam'
    )} | ${cell('Microsoft Store / Xbox')} | ${cell('itch.io')} | ${cell(
      'Epic Games Launcher'
    )} | ${cell('Heroic')} | ${cell('Lutris')} | ${cell('Nintendo eShop')} | ${cell(
      'Flatpak'
    )} | ${cell('EmuDeck')} | ${cell('Waydroid')} | ${formatPlaytime(r.totalPlaytimeSeconds)} |\n`;
  });
  return md;
}

function generateHtmlOwnershipExport(games: any[]): string {
  const rows = buildMultiPlatformOwnershipMatrix(games);
  const exportDate = new Date().toISOString().split('T')[0];
  const esc = (s: unknown) =>
    String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const trs = rows
    .map(
      (r) => `
      <tr>
        <td><strong>${esc(r.canonicalTitle)}</strong></td>
        <td>${esc(r.crossPlayTierLabel)}</td>
        <td>${esc(r.crossPlayComplexityLabel)}</td>
        <td>${esc(r.librariesList.join(' · '))} (${r.allCopies.length}x)</td>
        <td>${esc(r.crossPlayPoolsSummary)}</td>
        <td>${esc(r.crossPlaySpecialRequirementsSummary)}</td>
        <td>${esc(r.crossPlayRecommendedVersion)}</td>
        <td>${esc(formatPlaytime(r.totalPlaytimeSeconds))}</td>
      </tr>`
    )
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>PlayniteGemiZite — Cross-Play & Multi-Platform Ownership Report (${exportDate})</title>
  <style>
    body { background: #0D1225; color: #f2f2f2; font-family: system-ui, -apple-system, sans-serif; padding: 24px; }
    h1 { color: #55CDFF; font-size: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 16px; }
    th, td { border: 1px solid #2C3A67; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #151e3d; color: #55CDFF; }
    tr:nth-child(even) { background: #111830; }
  </style>
</head>
<body>
  <h1>PlayniteGemiZite — Cross-Play Ecosystem, Setup Complexity & Ownership Report (${exportDate})</h1>
  <table>
    <thead>
      <tr>
        <th>Game Title</th>
        <th>Cross-Play Tier</th>
        <th>Setup Complexity (Simple vs Beta/Storefront)</th>
        <th>Owned Copies</th>
        <th>Matchmaking Pools</th>
        <th>Special Setup / Beta Branch Guide</th>
        <th>Compatible Version Pointers</th>
        <th>Playtime</th>
      </tr>
    </thead>
    <tbody>
      ${trs}
    </tbody>
  </table>
</body>
</html>`;
}

function triggerBrowserDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export {
  ALL_LIBRARY_COLUMNS,
  getAllOwnedCopiesForGame,
  buildMultiPlatformOwnershipMatrix,
  generateCsvOwnershipExport,
  generateJsonOwnershipExport,
  generateMarkdownOwnershipExport,
  generateHtmlOwnershipExport,
  triggerBrowserDownload,
};
