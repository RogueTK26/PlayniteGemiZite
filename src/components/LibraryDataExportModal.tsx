import * as reactExports from 'react';
import { formatPlaytime } from '../utils/formatters';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { Check, Copy, Download, FileJson, FileSpreadsheet, FileText, Layers, Library, X } from 'lucide-react';
import { ALL_LIBRARY_COLUMNS, buildMultiPlatformOwnershipMatrix, generateCsvOwnershipExport, generateJsonOwnershipExport, generateMarkdownOwnershipExport, triggerBrowserDownload } from '../utils/libraryExporter';

const LibraryDataExportModal = ({
  games,
  onClose,
  onSelectGame
}) => {
  const [onlyMultiPlatform, setOnlyMultiPlatform] = reactExports.useState(false);
  const [previewFormat, setPreviewFormat] = reactExports.useState("Matrix");
  const [copiedFeedback, setCopiedFeedback] = reactExports.useState(null);
  const matrixRows = reactExports.useMemo(() => buildMultiPlatformOwnershipMatrix(games), [games]);
  const displayedRows = reactExports.useMemo(
    () => onlyMultiPlatform ? matrixRows.filter((r) => r.isMultiPlatform) : matrixRows,
    [matrixRows, onlyMultiPlatform]
  );
  const totalCopies = reactExports.useMemo(
    () => matrixRows.reduce((sum, r) => sum + r.allCopies.length, 0),
    [matrixRows]
  );
  const multiPlatformCount = reactExports.useMemo(
    () => matrixRows.filter((r) => r.isMultiPlatform).length,
    [matrixRows]
  );
  const handleDownloadCsv = () => {
    const csv = generateCsvOwnershipExport(games);
    triggerBrowserDownload("playnite-bazzite-library-matrix.csv", csv, "text/csv;charset=utf-8;");
    setCopiedFeedback("Downloaded playnite-bazzite-library-matrix.csv");
    setTimeout(() => setCopiedFeedback(null), 3500);
  };
  const handleDownloadJson = () => {
    const json = generateJsonOwnershipExport(games);
    triggerBrowserDownload("playnite-bazzite-complete-library.json", json, "application/json");
    setCopiedFeedback("Downloaded playnite-bazzite-complete-library.json");
    setTimeout(() => setCopiedFeedback(null), 3500);
  };
  const handleDownloadMarkdown = () => {
    const md = generateMarkdownOwnershipExport(games);
    triggerBrowserDownload("playnite-bazzite-library-report.md", md, "text/markdown;charset=utf-8;");
    setCopiedFeedback("Downloaded playnite-bazzite-library-report.md");
    setTimeout(() => setCopiedFeedback(null), 3500);
  };
  const handleCopyPreview = () => {
    const content = previewFormat === "CSV" ? generateCsvOwnershipExport(games) : previewFormat === "Markdown" ? generateMarkdownOwnershipExport(games) : generateJsonOwnershipExport(games);
    navigator.clipboard.writeText(content);
    setCopiedFeedback(`Copied ${previewFormat === "Matrix" ? "JSON" : previewFormat} export to clipboard`);
    setTimeout(() => setCopiedFeedback(null), 3e3);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "w-full max-w-6xl border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl flex flex-col max-h-[90vh]", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#3355CDFF] bg-[#0D1225] px-5 py-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "h-5 w-5 text-[#55CDFF]" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-sm tracking-wide", children: "Complete Library Data Download & Multi-Platform Ownership Matrix" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          onClick: onClose,
          className: "text-[#a3a3a3] hover:text-[#55CDFF] transition-colors p-1",
          title: "Close",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-4 w-4" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-4 border-b border-[#2C3A67] bg-[#151e3d] px-5 py-3.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-6 text-xs", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Unique Titles:" }),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white tabular-nums", children: matrixRows.length })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#2C3A67]", children: "·" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Total Platform Copies:" }),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#55CDFF] tabular-nums", children: totalCopies })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#2C3A67]", children: "·" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#a3a3a3]", children: "Owned on Multiple Platforms:" }),
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("strong", { className: "text-[#78ffa0] tabular-nums", children: [
            multiPlatformCount,
            " titles"
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-center gap-2 cursor-pointer ml-2 text-[#f2f2f2]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "input",
            {
              type: "checkbox",
              checked: onlyMultiPlatform,
              onChange: (e) => setOnlyMultiPlatform(e.target.checked)
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Show only multi-platform owned games" })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: handleDownloadCsv,
            className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0] transition-colors whitespace-nowrap shrink-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileSpreadsheet, { className: "h-3.5 w-3.5 text-[#78ffa0]" }),
              "Download CSV Matrix (.csv)"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: handleDownloadJson,
            className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#0a0e1e] px-3.5 py-1.5 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67] transition-colors whitespace-nowrap shrink-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileJson, { className: "h-3.5 w-3.5" }),
              "Download Complete Data (.json)"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: handleDownloadMarkdown,
            className: "flex items-center gap-1.5 border border-[#3e6184] bg-[#0a0e1e] px-3.5 py-1.5 text-xs text-[#f2f2f2] hover:border-[#55CDFF] transition-colors whitespace-nowrap shrink-0",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { className: "h-3.5 w-3.5 text-[#55CDFF]" }),
              "Download Report (.md)"
            ]
          }
        )
      ] })
    ] }),
    copiedFeedback && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "bg-[#0D1225] border-b border-[#78ffa0]/50 px-5 py-2 text-xs text-[#78ffa0] flex items-center gap-2", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: copiedFeedback })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#2C3A67] bg-[#0D1225]/70 px-5 py-2 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-2", children: ["Matrix", "CSV", "JSON", "Markdown"].map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          onClick: () => setPreviewFormat(tab),
          className: `px-3 py-1 border transition-colors whitespace-nowrap shrink-0 ${previewFormat === tab ? "border-[#55CDFF] bg-[#2C3A67] text-white font-semibold" : "border-transparent text-[#a3a3a3] hover:text-white"}`,
          children: tab === "Matrix" ? "At-a-Glance Platform Ownership Grid" : `Raw ${tab} Preview`
        },
        tab
      )) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "button",
        {
          onClick: handleCopyPreview,
          className: "flex items-center gap-1.5 text-[#55CDFF] hover:underline",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3.5 w-3.5" }),
            " Copy Raw Export to Clipboard"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 overflow-auto p-5", children: previewFormat === "Matrix" ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "border border-[#2C3A67] bg-[#0D1225] overflow-x-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "border-b border-[#2C3A67] bg-[#151e3d] text-[#a3a3a3]", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2.5 px-3 font-semibold min-w-[210px]", children: "Game Title" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2.5 px-3 font-semibold text-center whitespace-nowrap", children: "Copies" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2.5 px-3 font-semibold min-w-[230px]", children: "Owned Platforms & Libraries (At a Glance)" }),
        ALL_LIBRARY_COLUMNS.map((lib) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "th",
          {
            className: "py-2.5 px-2 font-semibold text-center whitespace-nowrap border-l border-[#2C3A67]/60",
            children: lib === "Epic Games Launcher" ? "Epic Native" : lib
          },
          lib
        )),
        /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2.5 px-3 font-semibold text-right border-l border-[#2C3A67]/60 whitespace-nowrap", children: "Playtime" })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { className: "divide-y divide-[#2C3A67]/50", children: displayedRows.map((row) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "tr",
        {
          className: `hover:bg-[#2C3A67]/30 transition-colors ${row.isMultiPlatform ? "bg-[#151e3d]/50" : ""}`,
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2.5 px-3 font-semibold text-[#f2f2f2]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "button",
              {
                onClick: () => {
                  onSelectGame(row.primaryGame.id);
                  onClose();
                },
                className: "text-left hover:text-[#55CDFF] transition-colors",
                children: row.canonicalTitle
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2.5 px-3 text-center tabular-nums", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "span",
              {
                className: row.isMultiPlatform ? "text-[#78ffa0] font-bold" : "text-[#a3a3a3]",
                children: [
                  row.allCopies.length,
                  "x"
                ]
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("td", { className: "py-2.5 px-3 text-[#f2f2f2]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs text-[#55CDFF]", children: row.librariesList.join(" · ") }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] text-[#a3a3a3]", children: row.platformsList.join(" · ") })
            ] }),
            ALL_LIBRARY_COLUMNS.map((lib) => {
              const copy = row.ownershipByLibrary[lib];
              return /* @__PURE__ */ jsxRuntimeExports.jsx(
                "td",
                {
                  className: "py-2.5 px-2 text-center border-l border-[#2C3A67]/40 tabular-nums",
                  title: copy ? `${lib}: ${copy.isInstalled ? "Installed" : "Owned"} on ${copy.platform} (${copy.runnerType})` : `Not owned on ${lib}`,
                  children: copy ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: `font-bold ${copy.isInstalled ? "text-[#78ffa0]" : "text-[#55CDFF]"}`,
                        children: copy.isInstalled ? "✓ Installed" : "✓ Owned"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] text-[#a3a3a3] truncate max-w-[90px]", children: copy.runnerType })
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[#2C3A67]", children: "—" })
                },
                lib
              );
            }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2.5 px-3 text-right border-l border-[#2C3A67]/40 tabular-nums whitespace-nowrap text-[#a3a3a3]", children: formatPlaytime(row.totalPlaytimeSeconds) })
          ]
        },
        row.primaryGame.id
      )) })
    ] }) }) : /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "border border-[#2C3A67] bg-[#0a0e1e] p-4 font-mono text-xs text-[#f2f2f2] overflow-auto max-h-[55vh] leading-relaxed", children: previewFormat === "CSV" ? generateCsvOwnershipExport(games) : previewFormat === "Markdown" ? generateMarkdownOwnershipExport(games) : generateJsonOwnershipExport(games) }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-t border-[#2C3A67] bg-[#0D1225] px-5 py-2.5 text-xs text-[#a3a3a3]", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Compatible with Playnite DuplicateHider (.pext) cross-library indexing & Bazzite local JSON/CSV export." }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: handleDownloadCsv,
            className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-4 py-1 text-xs font-semibold text-white hover:bg-[#247BA0]",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Download, { className: "h-3.5 w-3.5" }),
              " Download Complete List Now"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: onClose,
            className: "border border-[#3e6184] bg-[#0a0e1e] px-4 py-1 text-xs text-[#f2f2f2] hover:bg-[#2C3A67]",
            children: "Close"
          }
        )
      ] })
    ] })
  ] }) });
};

export { LibraryDataExportModal };
export default LibraryDataExportModal;
