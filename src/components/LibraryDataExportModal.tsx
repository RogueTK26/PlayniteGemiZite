import * as reactExports from 'react';
import { formatPlaytime } from '../utils/formatters';
import {
  Check,
  Copy,
  Download,
  FileCode,
  FileJson,
  FileSpreadsheet,
  FileText,
  Globe,
  Layers,
  X,
} from 'lucide-react';
import {
  ALL_LIBRARY_COLUMNS,
  buildMultiPlatformOwnershipMatrix,
  generateCsvOwnershipExport,
  generateHtmlOwnershipExport,
  generateJsonOwnershipExport,
  generateMarkdownOwnershipExport,
  triggerBrowserDownload,
} from '../utils/libraryExporter';

export const LibraryDataExportModal = ({
  games,
  onClose,
  onSelectGame,
}: {
  games: any[];
  onClose: () => void;
  onSelectGame: (id: string) => void;
}) => {
  const [onlyMultiPlatform, setOnlyMultiPlatform] = reactExports.useState(false);
  const [onlyStorefrontSplitOrSpecial, setOnlyStorefrontSplitOrSpecial] =
    reactExports.useState(false);
  const [previewFormat, setPreviewFormat] = reactExports.useState('Matrix');
  const [copiedFeedback, setCopiedFeedback] = reactExports.useState<string | null>(null);

  const matrixRows = reactExports.useMemo(
    () => buildMultiPlatformOwnershipMatrix(games),
    [games]
  );

  const displayedRows = reactExports.useMemo(() => {
    return matrixRows.filter((r) => {
      if (onlyMultiPlatform && !r.isMultiPlatform) {
        return false;
      }
      if (
        onlyStorefrontSplitOrSpecial &&
        r.crossPlayTier !== 'storefront-split' &&
        r.crossPlayIsSimple
      ) {
        return false;
      }
      return true;
    });
  }, [matrixRows, onlyMultiPlatform, onlyStorefrontSplitOrSpecial]);

  const totalCopies = reactExports.useMemo(
    () => matrixRows.reduce((sum, r) => sum + r.allCopies.length, 0),
    [matrixRows]
  );
  const multiPlatformCount = reactExports.useMemo(
    () => matrixRows.filter((r) => r.isMultiPlatform).length,
    [matrixRows]
  );
  const storefrontSplitCount = reactExports.useMemo(
    () => matrixRows.filter((r) => r.crossPlayTier === 'storefront-split').length,
    [matrixRows]
  );

  const handleDownloadCsv = () => {
    const csv = generateCsvOwnershipExport(games);
    triggerBrowserDownload(
      'playnite-gemizite-crossplay-ownership-matrix.csv',
      csv,
      'text/csv;charset=utf-8;'
    );
    setCopiedFeedback('Downloaded playnite-gemizite-crossplay-ownership-matrix.csv');
    setTimeout(() => setCopiedFeedback(null), 3500);
  };

  const handleDownloadJson = () => {
    const json = generateJsonOwnershipExport(games);
    triggerBrowserDownload(
      'playnite-gemizite-complete-crossplay-library.json',
      json,
      'application/json'
    );
    setCopiedFeedback('Downloaded playnite-gemizite-complete-crossplay-library.json');
    setTimeout(() => setCopiedFeedback(null), 3500);
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownOwnershipExport(games);
    triggerBrowserDownload(
      'playnite-gemizite-crossplay-report.md',
      md,
      'text/markdown;charset=utf-8;'
    );
    setCopiedFeedback('Downloaded playnite-gemizite-crossplay-report.md');
    setTimeout(() => setCopiedFeedback(null), 3500);
  };

  const handleDownloadHtml = () => {
    const html = generateHtmlOwnershipExport(games);
    triggerBrowserDownload(
      'playnite-gemizite-crossplay-report.html',
      html,
      'text/html;charset=utf-8;'
    );
    setCopiedFeedback('Downloaded playnite-gemizite-crossplay-report.html');
    setTimeout(() => setCopiedFeedback(null), 3500);
  };

  const handleCopyPreview = () => {
    const content =
      previewFormat === 'CSV'
        ? generateCsvOwnershipExport(games)
        : previewFormat === 'Markdown'
        ? generateMarkdownOwnershipExport(games)
        : previewFormat === 'HTML'
        ? generateHtmlOwnershipExport(games)
        : generateJsonOwnershipExport(games);
    navigator.clipboard.writeText(content);
    setCopiedFeedback(
      `Copied ${previewFormat === 'Matrix' ? 'JSON' : previewFormat} export to clipboard`
    );
    setTimeout(() => setCopiedFeedback(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <div className="w-full max-w-6xl border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#3355CDFF] bg-[#0D1225] px-5 py-3">
          <div className="flex items-center gap-2.5">
            <Layers className="h-5 w-5 text-[#55CDFF]" />
            <span className="font-semibold text-sm tracking-wide">
              Complete Library Data Export, Cross-Play Ecosystem Pools & Multi-Platform Ownership Matrix
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-[#a3a3a3] hover:text-[#55CDFF] transition-colors p-1"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Summary & Download Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2C3A67] bg-[#151e3d] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <span className="text-[#a3a3a3]">Unique Titles:</span>{' '}
              <strong className="text-white tabular-nums">{matrixRows.length}</strong>
            </div>
            <span className="text-[#2C3A67]">·</span>
            <div>
              <span className="text-[#a3a3a3]">Total Platform Copies:</span>{' '}
              <strong className="text-[#55CDFF] tabular-nums">{totalCopies}</strong>
            </div>
            <span className="text-[#2C3A67]">·</span>
            <div>
              <span className="text-[#a3a3a3]">Multi-Platform Owned:</span>{' '}
              <strong className="text-[#78ffa0] tabular-nums">{multiPlatformCount}</strong>
            </div>
            <span className="text-[#2C3A67]">·</span>
            <div>
              <span className="text-[#a3a3a3]">Storefront-Locked Cross-Play Splits:</span>{' '}
              <strong className="text-[#fffca1] tabular-nums">{storefrontSplitCount}</strong>
            </div>

            <label className="flex items-center gap-1.5 cursor-pointer ml-1 text-[#f2f2f2]">
              <input
                type="checkbox"
                checked={onlyMultiPlatform}
                onChange={(e) => setOnlyMultiPlatform(e.target.checked)}
              />
              <span>Multi-platform owned only</span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer text-[#fffca1]">
              <input
                type="checkbox"
                checked={onlyStorefrontSplitOrSpecial}
                onChange={(e) => setOnlyStorefrontSplitOrSpecial(e.target.checked)}
              />
              <span>Storefront-split / Beta-branch setup only</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleDownloadCsv}
              className="flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0] transition-colors whitespace-nowrap shrink-0"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#78ffa0]" />
              <span>CSV (.csv)</span>
            </button>
            <button
              onClick={handleDownloadJson}
              className="flex items-center gap-1.5 border border-[#55CDFF] bg-[#0a0e1e] px-3 py-1.5 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0"
            >
              <FileJson className="h-3.5 w-3.5" />
              <span>JSON (.json)</span>
            </button>
            <button
              onClick={handleDownloadMarkdown}
              className="flex items-center gap-1.5 border border-[#3e6184] bg-[#0a0e1e] px-3 py-1.5 text-xs text-[#f2f2f2] hover:border-[#55CDFF] transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="h-3.5 w-3.5 text-[#55CDFF]" />
              <span>Markdown (.md)</span>
            </button>
            <button
              onClick={handleDownloadHtml}
              className="flex items-center gap-1.5 border border-[#3e6184] bg-[#0a0e1e] px-3 py-1.5 text-xs text-[#78ffa0] hover:border-[#78ffa0] transition-colors whitespace-nowrap shrink-0"
            >
              <FileCode className="h-3.5 w-3.5" />
              <span>HTML Report (.html)</span>
            </button>
          </div>
        </div>

        {copiedFeedback && (
          <div className="bg-[#0D1225] border-b border-[#78ffa0]/50 px-5 py-2 text-xs text-[#78ffa0] flex items-center gap-2">
            <Check className="h-4 w-4" />
            <span>{copiedFeedback}</span>
          </div>
        )}

        {/* Format Tabs */}
        <div className="flex items-center justify-between border-b border-[#2C3A67] bg-[#0D1225]/70 px-5 py-2 text-xs">
          <div className="flex items-center gap-2">
            {['Matrix', 'CSV', 'JSON', 'Markdown', 'HTML'].map((tab) => (
              <button
                key={tab}
                onClick={() => setPreviewFormat(tab)}
                className={`px-3 py-1 border transition-colors whitespace-nowrap shrink-0 ${
                  previewFormat === tab
                    ? 'border-[#55CDFF] bg-[#2C3A67] text-white font-semibold'
                    : 'border-transparent text-[#a3a3a3] hover:text-white'
                }`}
              >
                {tab === 'Matrix'
                  ? 'Cross-Play & Platform Ownership Grid'
                  : `Raw ${tab} Preview`}
              </button>
            ))}
          </div>
          <button
            onClick={handleCopyPreview}
            className="flex items-center gap-1.5 text-[#55CDFF] hover:underline"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>Copy Raw Export to Clipboard</span>
          </button>
        </div>

        {/* Main Table / Raw Preview */}
        <div className="flex-1 overflow-auto p-5">
          {previewFormat === 'Matrix' ? (
            <div className="border border-[#2C3A67] bg-[#0D1225] overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#2C3A67] bg-[#151e3d] text-[#a3a3a3]">
                    <th className="py-2.5 px-3 font-semibold min-w-[190px]">Game Title</th>
                    <th className="py-2.5 px-3 font-semibold min-w-[180px] border-l border-[#2C3A67]/60">
                      Cross-Play Tier & Storefront Pools
                    </th>
                    <th className="py-2.5 px-3 font-semibold min-w-[200px] border-l border-[#2C3A67]/60">
                      Setup Complexity (Simple vs. Beta / Launcher)
                    </th>
                    <th className="py-2.5 px-3 font-semibold min-w-[220px] border-l border-[#2C3A67]/60">
                      Compatible Version Pointer
                    </th>
                    <th className="py-2.5 px-3 font-semibold text-center border-l border-[#2C3A67]/60 whitespace-nowrap">
                      Copies
                    </th>
                    <th className="py-2.5 px-3 font-semibold min-w-[200px] border-l border-[#2C3A67]/60">
                      Owned Platforms & Libraries
                    </th>
                    {ALL_LIBRARY_COLUMNS.map((lib) => (
                      <th
                        key={lib}
                        className="py-2.5 px-2 font-semibold text-center whitespace-nowrap border-l border-[#2C3A67]/60"
                      >
                        {lib === 'Epic Games Launcher'
                          ? 'Epic Native'
                          : lib === 'Microsoft Store / Xbox'
                          ? 'MS Store / Xbox'
                          : lib}
                      </th>
                    ))}
                    <th className="py-2.5 px-3 font-semibold text-right border-l border-[#2C3A67]/60 whitespace-nowrap">
                      Playtime
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#2C3A67]/50">
                  {displayedRows.map((row) => (
                    <tr
                      key={row.primaryGame.id}
                      className={`hover:bg-[#2C3A67]/30 transition-colors ${
                        row.isMultiPlatform ? 'bg-[#151e3d]/50' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 font-semibold text-[#f2f2f2]">
                        <button
                          onClick={() => {
                            onSelectGame(row.primaryGame.id);
                            onClose();
                          }}
                          className="text-left hover:text-[#55CDFF] transition-colors"
                        >
                          {row.canonicalTitle}
                        </button>
                      </td>

                      {/* Cross-Play Tier */}
                      <td className="py-2.5 px-3 border-l border-[#2C3A67]/40">
                        <div
                          className={`font-semibold ${
                            row.crossPlayTier === 'full-ecosystem'
                              ? 'text-[#78ffa0]'
                              : row.crossPlayTier === 'storefront-split'
                              ? 'text-[#fffca1]'
                              : 'text-[#55CDFF]'
                          }`}
                        >
                          {row.crossPlayShortTierLabel}
                        </div>
                        <div className="text-[11px] text-[#a3a3a3] mt-0.5 line-clamp-2">
                          {row.crossPlayProfile.summaryHeadline}
                        </div>
                      </td>

                      {/* Setup Complexity */}
                      <td className="py-2.5 px-3 border-l border-[#2C3A67]/40">
                        <div
                          className={`font-semibold ${
                            row.crossPlayIsSimple ? 'text-[#78ffa0]' : 'text-[#c084fc]'
                          }`}
                        >
                          {row.crossPlayShortComplexityLabel}
                        </div>
                        <div className="text-[11px] text-[#f2f2f2]/90 mt-0.5">
                          {row.crossPlayProfile.specialRequirements.headline}
                        </div>
                        {row.crossPlayProfile.specialRequirements.betaBranchName && (
                          <div className="text-[10px] font-mono text-[#c084fc] mt-0.5">
                            Branch: {row.crossPlayProfile.specialRequirements.betaBranchName}
                          </div>
                        )}
                      </td>

                      {/* Compatible Version Pointer */}
                      <td className="py-2.5 px-3 border-l border-[#2C3A67]/40 text-[11px]">
                        {row.crossPlayProfile.versionPointers[0] ? (
                          <div>
                            <div className="text-[#78ffa0] font-semibold">
                              {row.crossPlayProfile.versionPointers[0].targetScenario}
                            </div>
                            <div className="text-[#f2f2f2]">
                              Use:{' '}
                              <strong>
                                {row.crossPlayProfile.versionPointers[0].recommendedStorefront}
                              </strong>
                            </div>
                            <div className="text-[#a3a3a3]">
                              {row.crossPlayProfile.versionPointers[0].recommendedOSOrRunner}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[#a3a3a3]">Standard build</span>
                        )}
                      </td>

                      <td className="py-2.5 px-3 text-center border-l border-[#2C3A67]/40 tabular-nums">
                        <span
                          className={
                            row.isMultiPlatform ? 'text-[#78ffa0] font-bold' : 'text-[#a3a3a3]'
                          }
                        >
                          {row.allCopies.length}x
                        </span>
                      </td>

                      <td className="py-2.5 px-3 border-l border-[#2C3A67]/40 text-[#f2f2f2]">
                        <div className="text-xs text-[#55CDFF]">
                          {row.librariesList.join(' · ')}
                        </div>
                        <div className="text-[11px] text-[#a3a3a3]">
                          {row.platformsList.join(' · ')}
                        </div>
                      </td>

                      {ALL_LIBRARY_COLUMNS.map((lib) => {
                        const copy = row.ownershipByLibrary[lib];
                        return (
                          <td
                            key={lib}
                            className="py-2.5 px-2 text-center border-l border-[#2C3A67]/40 tabular-nums"
                            title={
                              copy
                                ? `${lib}: ${copy.isInstalled ? 'Installed' : 'Owned'} on ${
                                    copy.platform
                                  } (${copy.runnerType})`
                                : `Not owned on ${lib}`
                            }
                          >
                            {copy ? (
                              <div className="flex flex-col items-center">
                                <span
                                  className={`font-bold ${
                                    copy.isInstalled ? 'text-[#78ffa0]' : 'text-[#55CDFF]'
                                  }`}
                                >
                                  {copy.isInstalled ? '✓ Installed' : '✓ Owned'}
                                </span>
                                <span className="text-[10px] text-[#a3a3a3] truncate max-w-[90px]">
                                  {copy.runnerType}
                                </span>
                              </div>
                            ) : (
                              <span className="text-[#2C3A67]">—</span>
                            )}
                          </td>
                        );
                      })}

                      <td className="py-2.5 px-3 text-right border-l border-[#2C3A67]/40 tabular-nums whitespace-nowrap text-[#a3a3a3]">
                        {formatPlaytime(row.totalPlaytimeSeconds)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <pre className="border border-[#2C3A67] bg-[#0a0e1e] p-4 font-mono text-xs text-[#f2f2f2] overflow-auto max-h-[55vh] leading-relaxed">
              {previewFormat === 'CSV'
                ? generateCsvOwnershipExport(games)
                : previewFormat === 'Markdown'
                ? generateMarkdownOwnershipExport(games)
                : previewFormat === 'HTML'
                ? generateHtmlOwnershipExport(games)
                : generateJsonOwnershipExport(games)}
            </pre>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#2C3A67] bg-[#0D1225] px-5 py-2.5 text-xs text-[#a3a3a3]">
          <span>
            Includes Cross-Play Ecosystem Pools, Setup Complexity (Plug-and-Play vs. Beta Branch),
            and Compatible Storefront Pointers across CSV, JSON, Markdown, and HTML.
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadCsv}
              className="flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-4 py-1 text-xs font-semibold text-white hover:bg-[#247BA0]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download CSV Matrix</span>
            </button>
            <button
              onClick={onClose}
              className="border border-[#3e6184] bg-[#0a0e1e] px-4 py-1 text-xs text-[#f2f2f2] hover:bg-[#2C3A67]"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LibraryDataExportModal;
