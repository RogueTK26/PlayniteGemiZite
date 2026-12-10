import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  Globe,
  Info,
  Layers,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import type { CrossPlayProfile, Game } from '../types/playnite';
import {
  fetchLiveCrossPlayIntelFromPCGamingWiki,
  getCrossPlayTierMeta,
  getSetupComplexityMeta,
  isGameCrossPlatformCompatible,
  resolveGameCrossPlayProfile,
} from '../utils/crossPlayEngine';
import { getAllOwnedCopiesForGame } from '../utils/libraryExporter';
import { generateCleanGameCoverDataUri } from '../utils/coverArtResolver';

interface CrossPlayInspectorSectionProps {
  game: Game;
  allGames: Game[];
  onUpdateGameCrossPlay?: (gameId: string, profile: CrossPlayProfile, summaryNote: string) => void;
  onOpenExportModal?: () => void;
  onOpenCrossPlayHub?: () => void;
  compact?: boolean;
}

/**
 * Embedded Cross-Play, Storefront Pool Matrix & Setup Complexity Inspector for Game Details View.
 */
export const CrossPlayInspectorSection: React.FC<CrossPlayInspectorSectionProps> = ({
  game,
  allGames,
  onUpdateGameCrossPlay,
  onOpenExportModal,
  onOpenCrossPlayHub,
  compact = false,
}) => {
  const [showDeepDive, setShowDeepDive] = useState(true);
  const [syncingLive, setSyncingLive] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const profile = useMemo(() => resolveGameCrossPlayProfile(game, allGames), [game, allGames]);
  const tierMeta = useMemo(() => getCrossPlayTierMeta(profile.tier), [profile.tier]);
  const complexityMeta = useMemo(
    () => getSetupComplexityMeta(profile.specialRequirements.complexity),
    [profile.specialRequirements.complexity]
  );
  const ownedCopies = useMemo(() => getAllOwnedCopiesForGame(game, allGames), [game, allGames]);

  const handleCopyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedToken(label);
    setTimeout(() => setCopiedToken(null), 2200);
  };

  const handleLiveSync = async () => {
    setSyncingLive(true);
    try {
      const { profile: updatedProfile, sourceSummary } = await fetchLiveCrossPlayIntelFromPCGamingWiki(
        game,
        allGames
      );
      if (onUpdateGameCrossPlay) {
        onUpdateGameCrossPlay(game.id, updatedProfile, sourceSummary);
      }
    } finally {
      setSyncingLive(false);
    }
  };

  return (
    <div className="border border-[#2C3A67] bg-[#0D1225]/95 p-4 space-y-3.5 text-xs mb-5">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2C3A67] pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Globe className="h-4 w-4 text-[#55CDFF] shrink-0" />
          <span className="font-semibold text-[#f2f2f2]">
            Cross-Play, Storefront Pools & Setup Complexity
          </span>
          <span className="text-[#a3a3a3]">·</span>
          <span className={`font-semibold ${tierMeta.textColorClass}`}>{tierMeta.fullLabel}</span>
          <span className="text-[#a3a3a3]">·</span>
          <span className={`font-medium ${complexityMeta.textColorClass}`}>
            {complexityMeta.shortLabel}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleLiveSync}
            disabled={syncingLive}
            className="flex items-center gap-1.5 border border-[#55CDFF]/70 bg-[#151e3d] px-2.5 py-1 text-[11px] font-semibold text-[#55CDFF] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0"
            title="Query live PCGamingWiki Cargo API & ProtonDB cross-play metadata"
          >
            <RefreshCw className={`h-3 w-3 ${syncingLive ? 'animate-spin' : ''}`} />
            <span>{syncingLive ? 'Syncing PCGamingWiki...' : 'Sync PCGamingWiki Intel'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowDeepDive(!showDeepDive)}
            className="border border-[#2C3A67] bg-[#0a0e1e] px-2.5 py-1 text-[11px] text-[#f2f2f2] hover:border-[#55CDFF] transition-colors whitespace-nowrap shrink-0"
          >
            {showDeepDive ? 'Collapse Detailed Guide' : 'Expand Detailed Setup & Pools'}
          </button>
          {onOpenCrossPlayHub && (
            <button
              type="button"
              onClick={onOpenCrossPlayHub}
              className="text-[#55CDFF] hover:underline text-[11px] whitespace-nowrap shrink-0"
            >
              Open Cross-Play Hub →
            </button>
          )}
        </div>
      </div>

      {/* Summary Headline */}
      <p className="text-[#f2f2f2] leading-relaxed">{profile.summaryHeadline}</p>

      {/* Storefront / OS / Beta Branch Warning Banner */}
      {profile.warningBanner && (
        <div className="border border-[#fffca1]/70 bg-[#2b240a]/70 p-3 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-[#fffca1] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-semibold text-[#fffca1]">
              Storefront, Launcher & Version Compatibility Notice
            </div>
            <p className="text-[#f2f2f2]/95 leading-relaxed">{profile.warningBanner}</p>
          </div>
        </div>
      )}

      {/* Detailed Setup Complexity & Ecosystem Matrix */}
      {showDeepDive && (
        <div className="space-y-3.5 pt-1">
          {/* 1. Setup Complexity: Simple Plug-and-Play vs. Special Action (Beta Branch / Launch Flag / Storefront Switch) */}
          <div className="border border-[#2C3A67] bg-[#151e3d]/60 p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {profile.specialRequirements.isSimple ? (
                  <ShieldCheck className="h-4 w-4 text-[#78ffa0] shrink-0" />
                ) : (
                  <Wrench className="h-4 w-4 text-[#c084fc] shrink-0" />
                )}
                <span className="font-semibold text-[#f2f2f2]">
                  Setup Complexity:{' '}
                  <span className={complexityMeta.textColorClass}>{complexityMeta.label}</span>
                </span>
              </div>
              <span className="text-[11px] text-[#a3a3a3] tabular-nums">
                Verified: {profile.lastVerified}
              </span>
            </div>

            <div className="text-[#55CDFF] font-medium">
              {profile.specialRequirements.headline}
            </div>

            {/* Beta Branch / Launch Flags / Required Service Callouts */}
            {(profile.specialRequirements.betaBranchName ||
              profile.specialRequirements.requiredLaunchFlags ||
              profile.specialRequirements.requiredAccountOrService) && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-1">
                {profile.specialRequirements.betaBranchName && (
                  <div className="border border-[#c084fc]/50 bg-[#0a0e1e] p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#c084fc] font-semibold">
                      <span className="flex items-center gap-1">
                        <GitBranch className="h-3.5 w-3.5" />
                        Required Beta / Patch Branch
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            profile.specialRequirements.betaBranchName || '',
                            'beta-branch'
                          )
                        }
                        className="text-[#55CDFF] hover:underline flex items-center gap-0.5"
                      >
                        {copiedToken === 'beta-branch' ? (
                          <>
                            <Check className="h-3 w-3 text-[#78ffa0]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <code className="block font-mono text-[11px] text-[#f2f2f2] break-words">
                      {profile.specialRequirements.betaBranchName}
                    </code>
                  </div>
                )}

                {profile.specialRequirements.requiredLaunchFlags && (
                  <div className="border border-[#55CDFF]/50 bg-[#0a0e1e] p-2.5 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-[#55CDFF] font-semibold">
                      <span className="flex items-center gap-1">
                        <Terminal className="h-3.5 w-3.5" />
                        Required Launch / Runner Flags
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            profile.specialRequirements.requiredLaunchFlags || '',
                            'launch-flags'
                          )
                        }
                        className="text-[#55CDFF] hover:underline flex items-center gap-0.5"
                      >
                        {copiedToken === 'launch-flags' ? (
                          <>
                            <Check className="h-3 w-3 text-[#78ffa0]" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <code className="block font-mono text-[11px] text-[#78ffa0] break-words">
                      {profile.specialRequirements.requiredLaunchFlags}
                    </code>
                  </div>
                )}

                {profile.specialRequirements.requiredAccountOrService && (
                  <div className="border border-[#2C3A67] bg-[#0a0e1e] p-2.5 space-y-1">
                    <div className="text-[11px] text-[#a3a3a3] font-semibold">
                      Network / Account Service
                    </div>
                    <div className="text-[11px] text-[#f2f2f2] font-medium">
                      {profile.specialRequirements.requiredAccountOrService}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Step-by-Step How-To Guide */}
            <div className="space-y-1 pt-1">
              <div className="text-[11px] font-semibold text-[#a3a3a3]">
                Step-by-Step Cross-Play & Version Setup Instructions:
              </div>
              <div className="space-y-1 border border-[#2C3A67] bg-[#0a0e1e] p-2.5">
                {profile.specialRequirements.stepByStepGuide.map((step, i) => (
                  <div key={i} className="text-[#f2f2f2]/95 leading-relaxed">
                    {step}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 2. Storefront & Platform Matchmaking Pool Matrix */}
          <div className="space-y-2">
            <div className="font-semibold text-[#55CDFF] flex items-center justify-between">
              <span>Matchmaking Ecosystem Pools (Which Versions Can Play Together)</span>
              <span className="text-[11px] text-[#a3a3a3] tabular-nums">
                {profile.pools.length} Ecosystem Pool{profile.pools.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className={`grid grid-cols-1 ${compact ? '' : 'md:grid-cols-2'} gap-2.5`}>
              {profile.pools.map((pool) => {
                const matchingOwnedCopies = ownedCopies.filter((c) =>
                  pool.compatibleStorefronts.some(
                    (sf) =>
                      sf.toLowerCase().includes(c.library.toLowerCase()) ||
                      c.library.toLowerCase().includes(sf.toLowerCase())
                  )
                );

                return (
                  <div
                    key={pool.id}
                    className={`border p-3 space-y-2 ${
                      matchingOwnedCopies.length > 0
                        ? 'border-[#55CDFF] bg-[#151e3d]/80'
                        : 'border-[#2C3A67] bg-[#0a0e1e]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-semibold text-[#f2f2f2]">{pool.poolName}</span>
                      {matchingOwnedCopies.length > 0 && (
                        <span className="text-[11px] font-semibold text-[#78ffa0]">
                          ✓ You Own: {matchingOwnedCopies.map((c) => c.library).join(' · ')}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 text-[11px]">
                      <div>
                        <span className="text-[#a3a3a3]">Can Play Together: </span>
                        <span className="text-[#78ffa0] font-medium">
                          {pool.includedPlatforms.join(' · ')}
                        </span>
                      </div>
                      {pool.excludedPlatforms.length > 0 && (
                        <div>
                          <span className="text-[#a3a3a3]">Cannot Connect With: </span>
                          <span className="text-[#ff6b6b]">
                            {pool.excludedPlatforms.join(' · ')}
                          </span>
                        </div>
                      )}
                      <div>
                        <span className="text-[#a3a3a3]">Bazzite Linux / Proton Status: </span>
                        <span
                          className={
                            pool.linuxProtonStatus === 'supported'
                              ? 'text-[#78ffa0] font-semibold'
                              : pool.linuxProtonStatus === 'cloud-only'
                              ? 'text-[#fffca1] font-semibold'
                              : 'text-[#ff6b6b] font-semibold'
                          }
                        >
                          {pool.linuxProtonStatus === 'supported'
                            ? 'Native / Proton-GE Compatible'
                            : pool.linuxProtonStatus === 'cloud-only'
                            ? 'Cloud / Windows Store Only (UWP Blocked in Proton)'
                            : 'Isolated Console / Anti-Cheat Restricted'}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#a3a3a3] leading-relaxed">{pool.notes}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Actionable Compatible Version Pointers */}
          {profile.versionPointers.length > 0 && (
            <div className="space-y-2">
              <div className="font-semibold text-[#78ffa0]">
                Recommended Compatible Versions & Storefront Pointers
              </div>
              <div className="space-y-2">
                {profile.versionPointers.map((ptr, idx) => (
                  <div
                    key={idx}
                    className="border border-[#78ffa0]/40 bg-[#0a1914]/70 p-3 flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="font-semibold text-[#78ffa0]">
                        Goal: {ptr.targetScenario}
                      </div>
                      <div className="text-[#f2f2f2]">
                        <span className="text-[#a3a3a3]">Use Storefront: </span>
                        <strong>{ptr.recommendedStorefront}</strong>
                        <span className="text-[#a3a3a3]"> · Runner / OS: </span>
                        <span className="text-[#55CDFF]">{ptr.recommendedOSOrRunner}</span>
                      </div>
                      {ptr.whyCurrentVersionFails && (
                        <div className="text-[11px] text-[#fffca1]">
                          Why other builds fail: {ptr.whyCurrentVersionFails}
                        </div>
                      )}
                      {ptr.saveTransferNote && (
                        <div className="text-[11px] text-[#a3a3a3]">
                          Save Migration: {ptr.saveTransferNote}
                        </div>
                      )}
                    </div>

                    {ptr.storeUrl && (
                      <a
                        href={ptr.storeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] hover:bg-[#247BA0] px-3 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Open Compatible Store Version</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Cross-Progression & Sources Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2C3A67] pt-2.5 text-[11px] text-[#a3a3a3]">
            <div>
              <strong className="text-[#f2f2f2]">Cross-Progression / Save Sync: </strong>
              <span className="text-[#55CDFF]">{profile.crossProgression.method}</span>
              <span> — {profile.crossProgression.notes}</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Sources: {profile.sources.join(' · ')}</span>
              {profile.pcGamingWikiUrl && (
                <a
                  href={profile.pcGamingWikiUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#55CDFF] hover:underline whitespace-nowrap"
                >
                  <span>PCGamingWiki</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {onOpenExportModal && (
                <button
                  type="button"
                  onClick={onOpenExportModal}
                  className="text-[#78ffa0] hover:underline whitespace-nowrap"
                >
                  Export Cross-Play Matrix
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface CrossPlayHubViewProps {
  games: Game[];
  onNavigateBack: () => void;
  onSelectGame: (gameId: string) => void;
  onPlayOrInstall: (game: Game) => void;
  onOpenExportModal: () => void;
  onUpdateGameCrossPlay: (gameId: string, profile: CrossPlayProfile, summaryNote: string) => void;
}

const PARTNER_FILTERS = [
  { id: 'all', label: 'All Platforms' },
  { id: 'xbox', label: 'Xbox Series X|S & Windows Store' },
  { id: 'steam-linux', label: 'Steam PC & Bazzite Linux' },
  { id: 'playstation', label: 'PlayStation 5 / PS4' },
  { id: 'switch', label: 'Nintendo Switch / Switch 2' },
  { id: 'macos', label: 'macOS (arm64 Apple Silicon & Intel x86_64)' },
  { id: 'android', label: 'Android & Waydroid' },
];

const COMPLEXITY_FILTERS = [
  { id: 'all', label: 'All Setup Types' },
  { id: 'simple', label: 'Simple Plug-and-Play / Account Link' },
  { id: 'beta-flag', label: 'Requires Beta Branch / Launch Flag' },
  { id: 'storefront-split', label: 'Storefront-Locked (e.g. Windows Store vs. Steam)' },
];

/**
 * Dedicated Top-Level View showing all owned and synced games that are cross-platform compatible,
 * with interactive filtering by target co-op partner platform, setup complexity (simple vs. beta branch),
 * and full deep-dive setup instructions.
 */
export const CrossPlayHubView: React.FC<CrossPlayHubViewProps> = ({
  games,
  onNavigateBack,
  onSelectGame,
  onPlayOrInstall,
  onOpenExportModal,
  onUpdateGameCrossPlay,
}) => {
  const [partnerFilter, setPartnerFilter] = useState<string>('all');
  const [complexityFilter, setComplexityFilter] = useState<string>('all');
  const [onlyMultiCopyOwned, setOnlyMultiCopyOwned] = useState<boolean>(false);
  const [expandedGameId, setExpandedGameId] = useState<string | null>(
    games.find((g) => g.id === 'monster-hunter-rise-sunbreak')?.id || games[0]?.id || null
  );

  const enrichedGames = useMemo(() => {
    return games
      .filter((g) => isGameCrossPlatformCompatible(g, games))
      .map((g) => {
        const profile = resolveGameCrossPlayProfile(g, games);
        const ownedCopies = getAllOwnedCopiesForGame(g, games);
        return {
          game: g,
          profile,
          ownedCopies,
          tierMeta: getCrossPlayTierMeta(profile.tier),
          complexityMeta: getSetupComplexityMeta(profile.specialRequirements.complexity),
        };
      });
  }, [games]);

  const filteredItems = useMemo(() => {
    return enrichedGames.filter(({ profile, ownedCopies }) => {
      if (onlyMultiCopyOwned && ownedCopies.length < 2) {
        return false;
      }

      if (complexityFilter === 'simple' && !profile.specialRequirements.isSimple) {
        return false;
      }
      if (
        complexityFilter === 'beta-flag' &&
        profile.specialRequirements.complexity !== 'beta-branch-or-flag-required'
      ) {
        return false;
      }
      if (
        complexityFilter === 'storefront-split' &&
        profile.tier !== 'storefront-split' &&
        profile.specialRequirements.complexity !== 'storefront-switch-required'
      ) {
        return false;
      }

      if (partnerFilter !== 'all') {
        const allIncludedText = profile.pools
          .flatMap((p) => [...p.includedPlatforms, ...p.compatibleStorefronts])
          .join(' ')
          .toLowerCase();
        if (partnerFilter === 'xbox' && !/xbox|microsoft store|game pass/.test(allIncludedText)) {
          return false;
        }
        if (partnerFilter === 'steam-linux' && !/steam|bazzite|linux|proton/.test(allIncludedText)) {
          return false;
        }
        if (partnerFilter === 'playstation' && !/playstation|ps5|ps4/.test(allIncludedText)) {
          return false;
        }
        if (partnerFilter === 'switch' && !/switch|nintendo/.test(allIncludedText)) {
          return false;
        }
        if (partnerFilter === 'macos' && !/macos|apple silicon|arm64/.test(allIncludedText)) {
          return false;
        }
        if (partnerFilter === 'android' && !/android|waydroid/.test(allIncludedText)) {
          return false;
        }
      }

      return true;
    });
  }, [enrichedGames, partnerFilter, complexityFilter, onlyMultiCopyOwned]);

  const kpis = useMemo(() => {
    const totalCrossPlatform = enrichedGames.length;
    const storefrontSplitCount = enrichedGames.filter(
      (x) => x.profile.tier === 'storefront-split'
    ).length;
    const betaOrFlagCount = enrichedGames.filter(
      (x) => x.profile.specialRequirements.complexity === 'beta-branch-or-flag-required'
    ).length;
    const simplePlugAndPlayCount = enrichedGames.filter(
      (x) => x.profile.specialRequirements.isSimple
    ).length;
    return {
      totalCrossPlatform,
      storefrontSplitCount,
      betaOrFlagCount,
      simplePlugAndPlayCount,
    };
  }, [enrichedGames]);

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-[#0D1225] text-[#f2f2f2]">
      {/* Top Bar */}
      <div className="border-b border-[#2C3A67] bg-[#151e3d] px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onNavigateBack}
            className="flex items-center gap-1.5 border border-[#3e6184] bg-[#0a0e1e] px-3 py-1.5 text-xs text-[#f2f2f2] hover:border-[#55CDFF] transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#55CDFF]" />
            <span>Back to Library</span>
          </button>
          <div>
            <h1 className="text-base font-bold text-white flex items-center gap-2">
              <Globe className="h-4 w-4 text-[#55CDFF]" />
              <span>
                Owned & Synced Cross-Platform Compatibility Hub (Storefront Pools & Beta Setup Guide)
              </span>
            </h1>
            <p className="text-xs text-[#a3a3a3]">
              Inspect which of your owned & synced games support cross-play or cross-progression, which
              storefronts are locked to specific pools (like Windows Store + Xbox vs. Steam), and whether
              special beta branches or launch flags are required.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenExportModal}
          className="flex items-center gap-1.5 border border-[#78ffa0] bg-[#2C3A67] hover:bg-[#247BA0] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="h-3.5 w-3.5 text-[#78ffa0]" />
          <span>Export Cross-Play & Ownership Matrix (.csv / .json / .md / .html)</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 px-6 py-3.5 border-b border-[#2C3A67] bg-[#0a0e1e]">
        <div className="border border-[#2C3A67] bg-[#151e3d]/70 p-3">
          <div className="text-xs text-[#a3a3a3]">Owned Cross-Platform Games</div>
          <div className="text-xl font-bold text-[#55CDFF] tabular-nums mt-0.5">
            {kpis.totalCrossPlatform}
          </div>
          <div className="text-[11px] text-[#a3a3a3] mt-0.5">
            Synced across Linux, macOS, Windows, Console & Android
          </div>
        </div>

        <div className="border border-[#2C3A67] bg-[#151e3d]/70 p-3">
          <div className="text-xs text-[#a3a3a3]">Simple Plug-and-Play / Account Link</div>
          <div className="text-xl font-bold text-[#78ffa0] tabular-nums mt-0.5">
            {kpis.simplePlugAndPlayCount}
          </div>
          <div className="text-[11px] text-[#a3a3a3] mt-0.5">
            Works on standard retail branch out of the box
          </div>
        </div>

        <div className="border border-[#2C3A67] bg-[#151e3d]/70 p-3">
          <div className="text-xs text-[#a3a3a3]">Requires Beta Branch or Launch Flag</div>
          <div className="text-xl font-bold text-[#c084fc] tabular-nums mt-0.5">
            {kpis.betaOrFlagCount}
          </div>
          <div className="text-[11px] text-[#a3a3a3] mt-0.5">
            Needs Steam Betas opt-in, EOS UMU bridge, or mod parity
          </div>
        </div>

        <div className="border border-[#2C3A67] bg-[#151e3d]/70 p-3">
          <div className="text-xs text-[#a3a3a3]">Storefront-Locked Splits</div>
          <div className="text-xl font-bold text-[#fffca1] tabular-nums mt-0.5">
            {kpis.storefrontSplitCount}
          </div>
          <div className="text-[11px] text-[#a3a3a3] mt-0.5">
            e.g. Xbox + Microsoft Store only (Steam isolated)
          </div>
        </div>
      </div>

      {/* Interactive Filter Toolbar */}
      <div className="border-b border-[#2C3A67] bg-[#151e3d]/50 px-6 py-3 space-y-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[#a3a3a3] font-semibold mr-1">Target Partner Platform:</span>
          {PARTNER_FILTERS.map((pf) => (
            <button
              key={pf.id}
              type="button"
              onClick={() => setPartnerFilter(pf.id)}
              className={`px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                partnerFilter === pf.id
                  ? 'border-[#55CDFF] bg-[#2C3A67] text-white font-semibold'
                  : 'border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3] hover:text-white'
              }`}
            >
              {pf.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#a3a3a3] font-semibold mr-1">Setup Complexity:</span>
            {COMPLEXITY_FILTERS.map((cf) => (
              <button
                key={cf.id}
                type="button"
                onClick={() => setComplexityFilter(cf.id)}
                className={`px-2.5 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  complexityFilter === cf.id
                    ? 'border-[#55CDFF] bg-[#2C3A67] text-white font-semibold'
                    : 'border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3] hover:text-white'
                }`}
              >
                {cf.label}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-[#78ffa0]">
            <input
              type="checkbox"
              checked={onlyMultiCopyOwned}
              onChange={(e) => setOnlyMultiCopyOwned(e.target.checked)}
            />
            <span>Show only games where I already own 2+ platform copies</span>
          </label>
        </div>
      </div>

      {/* Main Content List of Owned & Synced Cross-Platform Games */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {filteredItems.map(({ game, profile, ownedCopies, tierMeta, complexityMeta }) => {
          const isExpanded = expandedGameId === game.id;
          return (
            <div
              key={game.id}
              className="border border-[#2C3A67] bg-[#151e3d]/70 transition-colors"
            >
              {/* Game Row Header */}
              <div className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={game.coverImage}
                    alt={game.name}
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = generateCleanGameCoverDataUri(
                        game.name,
                        game.library,
                        game.platforms[0] || ''
                      );
                    }}
                    className="w-16 h-22 object-cover border border-[#3e6184] shrink-0"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectGame(game.id);
                          onNavigateBack();
                        }}
                        className="text-base font-bold text-white hover:text-[#55CDFF] text-left"
                      >
                        {game.name}
                      </button>
                      <span className="text-[#a3a3a3]">·</span>
                      <span className={`text-xs font-semibold ${tierMeta.textColorClass}`}>
                        {tierMeta.fullLabel}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-[#a3a3a3]">Setup Complexity:</span>
                      <span className={`font-semibold ${complexityMeta.textColorClass}`}>
                        {complexityMeta.label}
                      </span>
                      {profile.specialRequirements.betaBranchName && (
                        <>
                          <span className="text-[#a3a3a3]">·</span>
                          <span className="text-[#c084fc] font-mono">
                            Beta Branch: {profile.specialRequirements.betaBranchName.split(' ')[0]}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="text-xs text-[#f2f2f2]/90 leading-relaxed">
                      {profile.summaryHeadline}
                    </div>

                    {/* Owned Copies At a Glance */}
                    <div className="flex flex-wrap items-center gap-1.5 text-xs pt-0.5">
                      <Layers className="h-3.5 w-3.5 text-[#55CDFF]" />
                      <span className="text-[#a3a3a3]">
                        Your Owned Copies ({ownedCopies.length}):
                      </span>
                      {ownedCopies.map((copy, idx) => (
                        <React.Fragment key={`${copy.library}-${idx}`}>
                          {idx > 0 && <span className="text-[#55CDFF]">·</span>}
                          <span
                            className={
                              copy.isInstalled ? 'text-[#78ffa0] font-semibold' : 'text-[#f2f2f2]'
                            }
                          >
                            {copy.library} ({copy.platform}
                            {copy.isInstalled ? ' — Installed' : ''})
                          </span>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setExpandedGameId(isExpanded ? null : game.id)}
                    className={`px-3 py-1.5 border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      isExpanded
                        ? 'border-[#55CDFF] bg-[#2C3A67] text-white'
                        : 'border-[#55CDFF] bg-[#0a0e1e] text-[#55CDFF] hover:bg-[#2C3A67] hover:text-white'
                    }`}
                  >
                    {isExpanded
                      ? 'Hide Setup & Pool Matrix'
                      : 'View Detailed Setup & Storefront Pools'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onPlayOrInstall(game)}
                    className="flex items-center gap-1.5 border border-[#78ffa0] bg-[#0a0e1e] hover:bg-[#2C3A67] px-3 py-1.5 text-xs font-semibold text-[#78ffa0] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>{game.isInstalled ? 'Play' : 'Install'}</span>
                  </button>
                </div>
              </div>

              {/* Expanded Detailed Setup & Ecosystem Matrix */}
              {isExpanded && (
                <div className="px-4 pb-4">
                  <CrossPlayInspectorSection
                    game={game}
                    allGames={games}
                    onUpdateGameCrossPlay={onUpdateGameCrossPlay}
                    onOpenExportModal={onOpenExportModal}
                  />
                </div>
              )}
            </div>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="border border-[#2C3A67] bg-[#151e3d]/50 p-8 text-center space-y-2 text-xs text-[#a3a3a3]">
            <div className="text-sm font-semibold text-[#f2f2f2]">
              No Owned Cross-Platform Games Match the Selected Filters
            </div>
            <p>
              Reset your Partner Platform or Setup Complexity filters above to view all cross-play
              and cross-progression games in your library.
            </p>
            <button
              type="button"
              onClick={() => {
                setPartnerFilter('all');
                setComplexityFilter('all');
                setOnlyMultiCopyOwned(false);
              }}
              className="border border-[#55CDFF] bg-[#2C3A67] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0]"
            >
              Reset Cross-Play Filters
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default CrossPlayHubView;
