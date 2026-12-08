import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { Check, Copy, Download, ExternalLink, Gamepad2, Globe, HardDrive, Library, Mail, Plus, Search, ShieldCheck, Sparkles, Trash2, TriangleAlert, Upload, X } from 'lucide-react';
import {
  NINTENDO_EMAIL_SEARCH_GUIDES,
  NINTENDO_BROWSER_CONSOLE_SNIPPET,
  parseNintendoEmailReceipts,
  parseNintendoWebHistoryOrJsonCsv,
  parseNintendoHardwareOrSdManifest,
  convertParsedNintendoToPlayniteGames,
  SAMPLE_NINTENDO_EMAIL_BATCH,
  SAMPLE_NINTENDO_HARDWARE_MANIFEST,
} from '../utils/nintendoParser';

const CONSOLE_GENERATIONS = [
  "Nintendo Switch 2",
  "Nintendo Switch",
  "Wii U",
  "New Nintendo 3DS / N2DS",
  "Nintendo 3DS / 2DS",
  "Nintendo Wii",
  "Nintendo DSi"
];
const NintendoImportModal = ({
  existingGames,
  initialEmailText,
  onClose,
  onImportNintendoGames
}) => {
  const [activeTab, setActiveTab] = reactExports.useState("method1-email");
  const [copiedId, setCopiedId] = reactExports.useState(null);
  const [emailInputText, setEmailInputText] = reactExports.useState(initialEmailText || "");
  const [webInputText, setWebInputText] = reactExports.useState("");
  const [hardwareInputText, setHardwareInputText] = reactExports.useState("");
  const [defaultConsoleGen, setDefaultConsoleGen] = reactExports.useState("Nintendo Wii");
  const [parsedPurchases, setParsedPurchases] = reactExports.useState([]);
  reactExports.useEffect(() => {
    if (initialEmailText && initialEmailText.trim().length > 0) {
      setActiveTab("method1-email");
      setEmailInputText(initialEmailText);
      const extracted = parseNintendoEmailReceipts(initialEmailText);
      if (extracted.length > 0) {
        setParsedPurchases(extracted);
      }
    }
  }, [initialEmailText]);
  const handleCopyText = (id, text) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };
  const handleFileUpload = (e, targetMethod) => {
    const files = e.target.files;
    if (!files || files.length === 0) {
      return;
    }
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        var _a;
        const content = String(((_a = ev.target) == null ? void 0 : _a.result) || "");
        if (!content) {
          return;
        }
        if (targetMethod === "method1-email") {
          setEmailInputText((prev) => prev ? `${prev}

---
${content}` : content);
          const extracted = parseNintendoEmailReceipts(content);
          mergeParsedPurchases(extracted);
        } else if (targetMethod === "method2-web") {
          setWebInputText((prev) => prev ? `${prev}
${content}` : content);
          const extracted = parseNintendoWebHistoryOrJsonCsv(content);
          mergeParsedPurchases(extracted);
        } else {
          setHardwareInputText((prev) => prev ? `${prev}
${content}` : content);
          const extracted = parseNintendoHardwareOrSdManifest(content, defaultConsoleGen);
          mergeParsedPurchases(extracted);
        }
      };
      reader.readAsText(file as Blob);
    });
  };
  const mergeParsedPurchases = (incoming) => {
    setParsedPurchases((prev) => {
      const map = /* @__PURE__ */ new Map();
      prev.forEach((p) => map.set(`${p.title.toLowerCase()}::${p.platform}`, p));
      incoming.forEach((p) => map.set(`${p.title.toLowerCase()}::${p.platform}`, p));
      return Array.from(map.values());
    });
  };
  const handleRunMethod1Parse = () => {
    const extracted = parseNintendoEmailReceipts(emailInputText);
    mergeParsedPurchases(extracted);
  };
  const handleRunMethod2Parse = () => {
    const extracted = parseNintendoWebHistoryOrJsonCsv(webInputText);
    mergeParsedPurchases(extracted);
  };
  const handleRunMethod3Parse = () => {
    const extracted = parseNintendoHardwareOrSdManifest(hardwareInputText, defaultConsoleGen);
    mergeParsedPurchases(extracted);
  };
  const existingTitleSet = reactExports.useMemo(() => {
    const set = /* @__PURE__ */ new Set();
    existingGames.forEach((g) => {
      set.add((g.canonicalTitle || g.name).toLowerCase().trim());
    });
    return set;
  }, [existingGames]);
  const handleCommitImport = () => {
    if (parsedPurchases.length === 0) {
      return;
    }
    const convertedGames = convertParsedNintendoToPlayniteGames(parsedPurchases);
    onImportNintendoGames(convertedGames, parsedPurchases);
    onClose();
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex max-h-[92vh] w-full max-w-6xl flex-col border border-[#3e6184] bg-[#171e26] text-[#f2f2f2] shadow-2xl", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between border-b border-[#2C3A67] bg-[#0D1225] px-5 py-3.5", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex h-8 w-8 items-center justify-center border border-[#ff4500] bg-[#ff4500]/15 text-[#ff6b6b]", children: /* @__PURE__ */ jsxRuntimeExports.jsx(Gamepad2, { className: "h-4 w-4" }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-bold text-white", children: "Nintendo Digital Library Importer (All 7 Platforms & 4 Digital Shops)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "border border-[#78ffa0]/60 bg-[#0a0e1e] px-2 py-0.5 text-[11px] font-semibold text-[#78ffa0]", children: "Zero Login Credentials Required" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-[#a3a3a3]", children: [
            "Covers ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Wii" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "DSi" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "3DS/2DS" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "N3DS/N2DS" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Wii U" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Switch" }),
            " & ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Switch 2" }),
            " across the ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo DSi Shop" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Wii Shop Channel" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo Store" }),
            ", and ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo eShop" }),
            "."
          ] })
        ] })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "button",
        {
          onClick: onClose,
          className: "p-1 text-[#a3a3a3] hover:text-white",
          title: "Close",
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "h-5 w-5" })
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-b border-[#2C3A67] bg-[#151e3d] px-5 pt-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-3 flex flex-wrap items-center justify-between gap-2 border border-[#2C3A67] bg-[#0D1225]/90 px-3.5 py-2 text-xs", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { className: "h-4 w-4 text-[#78ffa0] shrink-0" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[#f2f2f2]", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#78ffa0]", children: "100% Local & Non-Intrusive:" }),
          " PlayniteGemiZite never asks for your Nintendo Account password, 2FA codes, or email login. All 4 digital storefronts (",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo DSi Shop" }),
          ", ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Wii Shop Channel" }),
          ", ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo Store" }),
          ", and ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo eShop" }),
          ") are parsed locally on your PC."
        ] })
      ] }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setActiveTab("method1-email"),
            className: `flex items-center gap-2 border-t border-l border-r px-4 py-2.5 text-xs font-semibold transition-colors ${activeTab === "method1-email" ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF]" : "border-transparent bg-[#0D1225]/60 text-[#a3a3a3] hover:text-white"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Method 1: Targeted Email Receipt & Club Nintendo Parser (.eml / .mbox / Paste)" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setActiveTab("method2-web"),
            className: `flex items-center gap-2 border-t border-l border-r px-4 py-2.5 text-xs font-semibold transition-colors ${activeTab === "method2-web" ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF]" : "border-transparent bg-[#0D1225]/60 text-[#a3a3a3] hover:text-white"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Method 2: Nintendo eShop & Nintendo Store Browser History / JSON / CSV" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setActiveTab("method3-console"),
            className: `flex items-center gap-2 border-t border-l border-r px-4 py-2.5 text-xs font-semibold transition-colors ${activeTab === "method3-console" ? "border-[#55CDFF] bg-[#171e26] text-[#55CDFF]" : "border-transparent bg-[#0D1225]/60 text-[#a3a3a3] hover:text-white"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(HardDrive, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Method 3: Wii Shop Channel, DSi Shop, 3DS/N3DS/Wii U/Switch Hardware & EmuDeck Scanner" })
            ]
          }
        )
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto p-5 space-y-5 text-xs", children: [
      activeTab === "method1-email" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-6 space-y-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-3.5 space-y-2.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-[#55CDFF]", children: "Step 1: Search Your Email by Nintendo Shop & Era (1-Click Copy)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#a3a3a3]", children: "Gmail · Outlook · Yahoo · Proton · Thunderbird" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[#a3a3a3] leading-relaxed", children: [
            "Because Nintendo operated four distinct digital shops (",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo DSi Shop" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Wii Shop Channel" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo Store" }),
            ", and ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo eShop" }),
            ") across seven console families, copy the targeted search strings below into your email search bar:"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2.5 pt-1", children: NINTENDO_EMAIL_SEARCH_GUIDES.map((guide) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "border border-[#2C3A67] bg-[#151e3d]/90 p-3 space-y-1.5",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-bold text-[#f2f2f2]", children: guide.eraTitle }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-1", children: [
                    guide.shopsCovered.map((shop) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "border border-[#ff6b6b]/60 bg-[#0a0e1e] px-1.5 py-0.5 text-[10px] font-semibold text-[#ff6b6b]",
                        children: shop
                      },
                      shop
                    )),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "border border-[#3e6184] bg-[#0a0e1e] px-2 py-0.5 text-[10px] text-[#55CDFF]", children: guide.consolesCovered })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1.5 font-mono text-[11px] text-[#78ffa0]", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "truncate select-all", children: guide.searchQuery }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => handleCopyText(guide.id, guide.searchQuery),
                      className: "flex items-center gap-1 border border-[#3e6184] bg-[#151e3d] px-2 py-0.5 text-[10px] text-[#f2f2f2] hover:border-[#55CDFF] shrink-0",
                      children: copiedId === guide.id ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-3 w-3 text-[#78ffa0]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Copied" })
                      ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3 w-3 text-[#55CDFF]" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Copy Query" })
                      ] })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-1.5 pt-0.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] text-[#a3a3a3]", children: "Alternates:" }),
                  guide.secondaryQueries.map((sq, idx) => {
                    const sqId = `${guide.id}-sec-${idx}`;
                    return /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        onClick: () => handleCopyText(sqId, sq),
                        className: "border border-[#2C3A67] bg-[#0a0e1e] px-1.5 py-0.5 font-mono text-[10px] text-[#55CDFF] hover:border-[#55CDFF]",
                        title: "Click to copy alternate search string",
                        children: copiedId === sqId ? "✓ Copied!" : sq
                      },
                      sqId
                    );
                  })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] text-[#a3a3a3] leading-snug pt-0.5", children: guide.explanation }),
                guide.caveatNote && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-1.5 border-l-2 border-[#fffca1] bg-[#0a0e1e]/80 px-2.5 py-1.5 text-[11px] text-[#fffca1]", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { className: "h-3.5 w-3.5 shrink-0 mt-0.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: guide.caveatNote })
                ] }),
                guide.referenceUrl && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-0.5", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: guide.referenceUrl,
                    target: "_blank",
                    rel: "noopener noreferrer",
                    className: "inline-flex items-center gap-1 text-[10px] text-[#55CDFF] hover:underline",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "h-3 w-3" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                        "Source: ",
                        guide.referenceLabel || guide.referenceUrl
                      ] })
                    ]
                  }
                ) })
              ]
            },
            guide.id
          )) })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-6 space-y-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-3.5 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-[#78ffa0]", children: "Step 2: Upload Saved Receipt Files (.eml / .mbox / .html / .txt) or Paste Below" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => {
                  setEmailInputText(SAMPLE_NINTENDO_EMAIL_BATCH);
                  mergeParsedPurchases(
                    parseNintendoEmailReceipts(SAMPLE_NINTENDO_EMAIL_BATCH)
                  );
                },
                className: "flex items-center gap-1 border border-[#fffca1]/70 bg-[#151e3d] px-2.5 py-1 text-[11px] font-semibold text-[#fffca1] hover:bg-[#2C3A67]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3 w-3" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Load Sample All-7-Platforms & All-4-Shops Batch" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[#a3a3a3] leading-relaxed", children: [
            "Once your email search surfaces your receipts from the ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo eShop" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo Store" }),
            ", or ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Club Nintendo" }),
            " (for ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Wii Shop Channel" }),
            " & ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo DSi Shop" }),
            "), either ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "save/export the emails to your PC" }),
            " (",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: ".eml" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: ".mbox" }),
            ", ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: ".html" }),
            ", or ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: ".txt" }),
            ") and select them below, or ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "paste the email text" }),
            " directly:"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-center justify-center gap-2 border border-dashed border-[#55CDFF] bg-[#151e3d]/70 px-4 py-3 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67]/50", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Select Saved Email Receipt Files (.eml, .mbox, .html, .txt)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "file",
                multiple: true,
                accept: ".eml,.mbox,.txt,.html,.htm",
                onChange: (e) => handleFileUpload(e, "method1-email"),
                className: "hidden"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              value: emailInputText,
              onChange: (e) => setEmailInputText(e.target.value),
              rows: 12,
              placeholder: `Paste one or more Nintendo eShop, Nintendo Store, Club Nintendo (Wii Shop Channel / DSi Shop), or retailer code emails here...

Example:
From: no-reply@accounts.nintendo.com
Subject: Confirmation of Digital Purchase from Nintendo
Transaction ID: NIN-99482104
System: Nintendo Switch 2
Purchased Item: Mario Kart World
Total: $69.99`,
              className: "w-full border border-[#3e6184] bg-[#0a0e1e] p-3 font-mono text-xs text-[#f2f2f2] focus:border-[#55CDFF] focus:outline-none"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#a3a3a3]", children: "Auto-tags Switch 2, Switch, Wii U, N3DS/N2DS, 3DS/2DS, Wii, and DSi across all 4 shops." }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: handleRunMethod1Parse,
                className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Parse Email Receipts into Staging List" })
                ]
              }
            )
          ] })
        ] }) })
      ] }),
      activeTab === "method2-web" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-6 space-y-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-3.5 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-[#55CDFF]", children: "Export from Nintendo eShop & Nintendo Store Web Portals (Zero Passwords in App)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[#a3a3a3] leading-relaxed", children: "If you prefer not to search through old emails, you can pull your digital purchase history straight from Nintendo's official web portals in your own browser:" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("ol", { className: "list-decimal list-inside space-y-2 text-[#f2f2f2]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo eShop Web Portal:" }),
              " Open ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "https://ec.nintendo.com/my/transactions/1" }),
              " (or ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "https://accounts.nintendo.com" }),
              " → ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Shop Menu" }),
              " → ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Purchase History" }),
              ")."
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo Store / My Nintendo Store Web Portal:" }),
              " Open ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "https://store.nintendo.com" }),
              " → ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "My Orders" }),
              " for direct web digital game purchases."
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Option A (Zero-Code Copy & Paste):" }),
              " Highlight the Purchase History or Order list on the webpage (",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "Ctrl+A" }),
              " then ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "Ctrl+C" }),
              ") and paste it directly into the box on the right."
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Option B (1-Click Browser Console JSON Extractor):" }),
              " Press ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "F12" }),
              " (DevTools Console) on either Nintendo webpage, paste the local snippet below, and press Enter—it automatically tags ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#78ffa0]", children: "Nintendo eShop" }),
              " vs. ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#78ffa0]", children: "Nintendo Store" }),
              " and copies the JSON list to your clipboard:"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 pt-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-semibold text-[#78ffa0]", children: "Local Browser DevTools Extractor Snippet (100% Offline):" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => handleCopyText("browser-snippet", NINTENDO_BROWSER_CONSOLE_SNIPPET),
                  className: "flex items-center gap-1 border border-[#3e6184] bg-[#151e3d] px-2.5 py-1 text-[11px] text-[#f2f2f2] hover:border-[#55CDFF]",
                  children: copiedId === "browser-snippet" ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-3 w-3 text-[#78ffa0]" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Copied Snippet!" })
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { className: "h-3 w-3 text-[#55CDFF]" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Copy DevTools Snippet" })
                  ] })
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("pre", { className: "overflow-x-auto border border-[#2C3A67] bg-[#0a0e1e] p-2.5 font-mono text-[11px] text-[#55CDFF]", children: NINTENDO_BROWSER_CONSOLE_SNIPPET })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-6 space-y-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-3.5 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-[#78ffa0]", children: "Upload .JSON / .CSV or Paste Nintendo eShop / Nintendo Store History" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => {
                  const sampleJson = JSON.stringify(
                    [
                      {
                        title: "Super Mario Bros. Wonder",
                        platform: "Nintendo Switch",
                        shop: "Nintendo eShop",
                        date: "2023-10-20",
                        transactionId: "ESHOP-NSW-9012",
                        price: "$59.99"
                      },
                      {
                        title: "The Legend of Zelda: Echoes of Wisdom",
                        platform: "Nintendo Switch",
                        shop: "Nintendo Store",
                        date: "2024-09-26",
                        transactionId: "STORE-MNS-3310",
                        price: "$59.99"
                      },
                      {
                        title: "Fire Emblem Warriors (New 3DS Exclusive)",
                        platform: "New Nintendo 3DS / N2DS",
                        shop: "Nintendo eShop",
                        date: "2017-10-20",
                        transactionId: "ESHOP-N3DS-4412",
                        price: "$39.99"
                      }
                    ],
                    null,
                    2
                  );
                  setWebInputText(sampleJson);
                  mergeParsedPurchases(parseNintendoWebHistoryOrJsonCsv(sampleJson));
                },
                className: "flex items-center gap-1 border border-[#fffca1]/70 bg-[#151e3d] px-2.5 py-1 text-[11px] font-semibold text-[#fffca1] hover:bg-[#2C3A67]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3 w-3" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Load Sample eShop & Nintendo Store JSON" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex cursor-pointer items-center justify-center gap-2 border border-dashed border-[#55CDFF] bg-[#151e3d]/70 px-4 py-3 text-xs font-semibold text-[#55CDFF] hover:bg-[#2C3A67]/50", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Upload, { className: "h-4 w-4" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Upload Nintendo Purchase History (.json or .csv)" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "input",
              {
                type: "file",
                accept: ".json,.csv,.txt",
                onChange: (e) => handleFileUpload(e, "method2-web"),
                className: "hidden"
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              value: webInputText,
              onChange: (e) => setWebInputText(e.target.value),
              rows: 11,
              placeholder: `Paste JSON output from the browser snippet, CSV rows (Title,Price,Date,Platform,Shop), or raw copied text from accounts.nintendo.com / store.nintendo.com...`,
              className: "w-full border border-[#3e6184] bg-[#0a0e1e] p-3 font-mono text-xs text-[#f2f2f2] focus:border-[#55CDFF] focus:outline-none"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              onClick: handleRunMethod2Parse,
              className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Parse Web History / JSON / CSV" })
              ]
            }
          ) })
        ] }) })
      ] }),
      activeTab === "method3-console" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-12 gap-5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-6 space-y-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-3.5 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-[#fffca1]", children: "Complete Console Hardware & Title ID Guide (All 7 Platforms & 4 Digital Shops)" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-l-2 border-[#fffca1] bg-[#151e3d] p-3 space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-bold text-[#fffca1]", children: "Why Wii Shop Channel and Nintendo DSi Shop Require On-Console / NAND History:" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[#f2f2f2] leading-relaxed", children: [
              "Nintendo did ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "not" }),
              " send email receipts for ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Wii Shop Channel" }),
              " or ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "Nintendo DSi Shop" }),
              " purchases because those storefronts were tied strictly to the console hardware rather than an email-based account system."
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2 text-[#f2f2f2]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "font-semibold text-[#55CDFF]", children: "Where to Find Your Digital Library on Each Console Hardware & Shop:" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("ul", { className: "list-disc list-inside space-y-1.5 text-[#a3a3a3]", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: "Nintendo Wii (Wii Shop Channel):" }),
                " Open ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Wii Shop Channel → Titles You've Downloaded" }),
                " (or NAND Title ID prefix ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "00010001........" }),
                " for WiiWare & Virtual Console)."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: "Nintendo DSi (Nintendo DSi Shop):" }),
                " Open ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Nintendo DSi Shop → Settings / Other → Account Activity" }),
                " (or Title ID prefix ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "00030004........" }),
                " for DSiWare)."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: "Nintendo 3DS / 2DS (Nintendo eShop):" }),
                " Open ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Nintendo eShop → Menu → Settings / Other → Redownloadable Software / Your Downloads" }),
                " (Title ID prefix ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "0004000000......" }),
                ")."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: "New Nintendo 3DS / New 2DS (N3DS / N2DS — Nintendo eShop):" }),
                " Same eShop ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Redownloadable Software" }),
                " menu; N3DS/N2DS exclusives and SNES Virtual Console titles use the dedicated Title ID prefix ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "000400000F......" }),
                "!"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: "Wii U (Nintendo eShop):" }),
                " Open ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Nintendo eShop → My Menu → History / Redownloadable Software" }),
                " (Title ID prefix ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "00050000........" }),
                ")."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("li", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-white", children: "Nintendo Switch & Switch 2 (Nintendo eShop & Nintendo Store):" }),
                " Open ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Nintendo eShop → Account Icon → Redownload" }),
                " or ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "Virtual Game Cards" }),
                " (Title ID prefix ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-[#55CDFF]", children: "0100............" }),
                ")."
              ] })
            ] })
          ] })
        ] }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "lg:col-span-6 space-y-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#2C3A67] bg-[#0D1225] p-3.5 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-[#78ffa0]", children: "Batch Enter Console Download Lists, 64-Bit Title IDs, or EmuDeck Paths" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: () => {
                  setHardwareInputText(SAMPLE_NINTENDO_HARDWARE_MANIFEST);
                  mergeParsedPurchases(
                    parseNintendoHardwareOrSdManifest(
                      SAMPLE_NINTENDO_HARDWARE_MANIFEST,
                      defaultConsoleGen
                    )
                  );
                },
                className: "flex items-center gap-1 border border-[#fffca1]/70 bg-[#151e3d] px-2.5 py-1 text-[11px] font-semibold text-[#fffca1] hover:bg-[#2C3A67]",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { className: "h-3 w-3" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Load Sample Wii/DSi/3DS/N3DS/WiiU/Switch List" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "text-xs text-[#a3a3a3]", children: "Default Console Platform (for plain title lines):" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "select",
              {
                value: defaultConsoleGen,
                onChange: (e) => setDefaultConsoleGen(e.target.value),
                className: "border border-[#3e6184] bg-[#0a0e1e] px-2.5 py-1 text-xs text-[#f2f2f2] focus:border-[#55CDFF] focus:outline-none",
                children: CONSOLE_GENERATIONS.map((gen) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: gen, children: gen }, gen))
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "textarea",
            {
              value: hardwareInputText,
              onChange: (e) => setHardwareInputText(e.target.value),
              rows: 10,
              placeholder: `Enter one game title, Nintendo 16-digit Title ID, or EmuDeck ROM path per line:

0001000148414445 | Dr. Mario Online Rx (Wii Shop Channel - Nintendo Wii)
000300044B344445 | Four Swords Anniversary Edition (Nintendo DSi Shop - Nintendo DSi)
000400000F700100 | EarthBound (New Nintendo 3DS / N2DS)
/var/home/bazzite/Emulation/roms/switch/Metroid Dread [010093801237C000].nsp`,
              className: "w-full border border-[#3e6184] bg-[#0a0e1e] p-3 font-mono text-xs text-[#f2f2f2] focus:border-[#55CDFF] focus:outline-none"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-end", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              onClick: handleRunMethod3Parse,
              className: "flex items-center gap-1.5 border border-[#55CDFF] bg-[#2C3A67] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#247BA0]",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Parse Console / EmuDeck List" })
              ]
            }
          ) })
        ] }) })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-[#3e6184] bg-[#0D1225] p-4 space-y-3", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("h3", { className: "text-sm font-bold text-white", children: [
              "Staged Nintendo Digital Purchases Ready to Import (",
              parsedPurchases.length,
              ")"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] text-[#a3a3a3]", children: "Titles already owned on Steam/itch.io/Epic are automatically linked in the Multi-Platform Ownership Matrix!" })
          ] }),
          parsedPurchases.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              onClick: () => setParsedPurchases([]),
              className: "flex items-center gap-1 text-xs text-[#ff6b6b] hover:underline",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Trash2, { className: "h-3.5 w-3.5" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Clear Staged List" })
              ]
            }
          )
        ] }),
        parsedPurchases.length === 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border border-dashed border-[#2C3A67] bg-[#151e3d]/40 py-6 text-center text-[#a3a3a3]", children: [
          "No Nintendo titles staged yet. Use Method 1, Method 2, or Method 3 above (or click ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: '"Load Sample..."' }),
          " to test the parser across all 7 platforms and 4 shops)."
        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "max-h-56 overflow-y-auto border border-[#2C3A67]", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full text-left border-collapse text-xs", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { className: "bg-[#151e3d] text-[#55CDFF] border-b border-[#2C3A67] sticky top-0", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3", children: "Game Title" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3", children: "Nintendo Console Platform" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3", children: "Official Digital Shop" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3", children: "Discovery Method" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3", children: "Transaction / Title ID" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3", children: "Multi-Platform Match" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "py-2 px-3 text-right", children: "Action" })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { className: "divide-y divide-[#2C3A67]/60", children: parsedPurchases.map((item) => {
            const alreadyOwnedElsewhere = existingTitleSet.has(
              item.title.toLowerCase().trim()
            );
            return /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { className: "hover:bg-[#151e3d]/60", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 font-semibold text-white", children: item.title }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-[#55CDFF]", children: item.platform }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "border border-[#ff6b6b]/60 bg-[#0a0e1e] px-2 py-0.5 text-[10px] font-semibold text-[#ff6b6b]", children: item.shopName }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-[#a3a3a3]", children: item.sourceMethod }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 font-mono text-[11px] text-[#a3a3a3]", children: item.transactionId }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3", children: alreadyOwnedElsewhere ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "border border-[#78ffa0]/60 bg-[#0a0e1e] px-2 py-0.5 text-[10px] font-semibold text-[#78ffa0]", children: "Links Multi-Platform Copy ✓" }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[11px] text-[#a3a3a3]", children: [
                "New ",
                item.shopName,
                " Entry"
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-2 px-3 text-right", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => setParsedPurchases(
                    (prev) => prev.filter((x) => x.id !== item.id)
                  ),
                  className: "text-[#ff6b6b] hover:underline",
                  children: "Remove"
                }
              ) })
            ] }, item.id);
          }) })
        ] }) })
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center justify-between gap-3 border-t border-[#2C3A67] bg-[#0D1225] px-5 py-3 text-xs", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[#a3a3a3]", children: [
        "Imported games retain their exact shop (",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#ff6b6b]", children: "Nintendo DSi Shop" }),
        ", ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#ff6b6b]", children: "Wii Shop Channel" }),
        ", ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#ff6b6b]", children: "Nintendo Store" }),
        ", or ",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#ff6b6b]", children: "Nintendo eShop" }),
        ") and platform (",
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-[#55CDFF]", children: "Wii, DSi, 3DS/2DS, N3DS/N2DS, Wii U, Switch, Switch 2" }),
        ")."
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: onClose,
            className: "border border-[#3e6184] bg-[#151e3d] px-4 py-1.5 text-xs text-[#f2f2f2] hover:bg-[#2C3A67]",
            children: "Cancel"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: handleCommitImport,
            disabled: parsedPurchases.length === 0,
            className: `flex items-center gap-1.5 border px-5 py-1.5 text-xs font-semibold transition-colors ${parsedPurchases.length > 0 ? "border-[#78ffa0] bg-[#2C3A67] text-[#78ffa0] hover:bg-[#247BA0] hover:text-white" : "border-[#2C3A67] bg-[#0a0e1e] text-[#a3a3a3] opacity-50 cursor-not-allowed"}`,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "h-4 w-4" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                "Import ",
                parsedPurchases.length,
                " Nintendo Digital Title",
                parsedPurchases.length === 1 ? "" : "s",
                " into Playnite"
              ] })
            ]
          }
        )
      ] })
    ] })
  ] }) });
};

export { NintendoImportModal };
export default NintendoImportModal;
