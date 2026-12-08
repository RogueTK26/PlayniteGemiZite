import * as reactExports from 'react';
import * as jsxRuntimeExports from 'react/jsx-runtime';
import { BookOpen, Camera, Check, Image, Layers, Library, Monitor, Play, RefreshCw, Upload, X } from 'lucide-react';
import { isNativeAndroidRuntime, runNativeAndroidOcr } from '../utils/androidNativeBridge';
import {
  SAMPLE_OCR_CAPTURES,
  convertOcrCandidatesToPlayniteGames,
  parseCameraOcrText,
} from '../utils/cameraOcrParser';

const TARGET_PLATFORMS = [
  "Auto-Detect",
  "Nintendo Switch 2",
  "Nintendo Switch",
  "Wii U",
  "New Nintendo 3DS / N2DS",
  "Nintendo 3DS / 2DS",
  "Nintendo Wii",
  "Nintendo DSi",
  "Android",
  "PlayStation 5",
  "Xbox Series X|S",
  "PC / Steam"
];
const TARGET_SHOPS = [
  "Auto-Detect",
  "Nintendo eShop",
  "Nintendo Store",
  "Wii Shop Channel",
  "Nintendo DSi Shop",
  "Physical / Case OCR",
  "Google Play"
];
function CameraOcrModal({
  embedded = false,
  existingGames,
  onImportGames,
  onClose
}) {
  const [scanMode, setScanMode] = reactExports.useState("console-screen");
  const [overridePlatform, setOverridePlatform] = reactExports.useState("Auto-Detect");
  const [overrideShop, setOverrideShop] = reactExports.useState("Auto-Detect");
  const [rawOcrText, setRawOcrText] = reactExports.useState("");
  const [candidates, setCandidates] = reactExports.useState([]);
  const [isScanning, setIsScanning] = reactExports.useState(false);
  const [cameraActive, setCameraActive] = reactExports.useState(false);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = reactExports.useState(null);
  const [statusMsg, setStatusMsg] = reactExports.useState(null);
  const videoRef = reactExports.useRef(null);
  const streamRef = reactExports.useRef(null);
  const photoInputRef = reactExports.useRef(null);
  const isNative = isNativeAndroidRuntime();
  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };
  reactExports.useEffect(() => {
    return () => stopWebcam();
  }, []);
  const runParserOnText = (text, mode = scanMode) => {
    const parsed = parseCameraOcrText(
      text,
      mode,
      existingGames,
      overridePlatform === "Auto-Detect" ? void 0 : overridePlatform,
      overrideShop === "Auto-Detect" ? void 0 : overrideShop
    );
    setCandidates(parsed);
    if (parsed.length > 0) {
      setStatusMsg(`Detected ${parsed.length} game title(s). Review and confirm below before adding.`);
    } else if (text.trim()) {
      setStatusMsg("No clean game titles matched yet—edit or enter one title per line below.");
    }
  };
  const handleNativeAndroidScan = async () => {
    setIsScanning(true);
    setStatusMsg("Opening Android CameraX + on-device ML Kit OCR...");
    try {
      const result = await runNativeAndroidOcr(scanMode);
      if (result && result.rawText) {
        setRawOcrText(result.rawText);
        runParserOnText(result.rawText, scanMode);
      } else {
        setStatusMsg("No text was captured from the camera frame. Try moving closer or improving lighting.");
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : "Camera OCR failed.");
    } finally {
      setIsScanning(false);
    }
  };
  const handleStartWebCamera = async () => {
    var _a;
    if (!((_a = navigator.mediaDevices) == null ? void 0 : _a.getUserMedia)) {
      setStatusMsg("Live camera API unavailable in this browser—use Upload Photo or Load Sample Capture.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } }
      });
      streamRef.current = stream;
      setCameraActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 60);
      setStatusMsg("Align the console screen or game spines inside the frame, then tap Capture Frame.");
    } catch {
      setStatusMsg("Camera permission declined or no camera found. Use Upload Photo or Sample Capture instead.");
    }
  };
  const attemptBrowserTextDetection = async (source) => {
    const win = window as any;
    if (!win.TextDetector) return null;
    try {
      const detector = new win.TextDetector();
      const blocks = await detector.detect(source);
      if (blocks && blocks.length > 0) {
        return blocks.map((b) => b.rawValue).join("\n");
      }
    } catch {
    }
    return null;
  };
  const handleCaptureWebFrame = async () => {
    if (!videoRef.current) return;
    setIsScanning(true);
    try {
      const canvas = document.createElement("canvas");
      canvas.width = videoRef.current.videoWidth || 1280;
      canvas.height = videoRef.current.videoHeight || 720;
      const ctx = canvas.getContext("2d");
      ctx == null ? void 0 : ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.88);
      setCapturedPreviewUrl(dataUrl);
      stopWebcam();
      const detected = await attemptBrowserTextDetection(canvas);
      if (detected) {
        setRawOcrText(detected);
        runParserOnText(detected, scanMode);
      } else {
        setStatusMsg(
          "Frame captured! On the Android APK, ML Kit extracts text automatically; in desktop preview you can paste/edit detected lines or load a sample capture below."
        );
      }
    } finally {
      setIsScanning(false);
    }
  };
  const handlePhotoUpload = async (e) => {
    var _a;
    const file = (_a = e.target.files) == null ? void 0 : _a[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCapturedPreviewUrl(url);
    setIsScanning(true);
    try {
      const bitmap = await createImageBitmap(file);
      const detected = await attemptBrowserTextDetection(bitmap);
      if (detected) {
        setRawOcrText(detected);
        runParserOnText(detected, scanMode);
      } else {
        setStatusMsg(
          "Photo loaded! Android APK runs on-device ML Kit OCR automatically. In desktop preview, paste text or click a Sample Capture to verify the parser."
        );
      }
    } catch {
      setStatusMsg("Loaded photo preview. Paste or edit recognized titles below to stage them.");
    } finally {
      setIsScanning(false);
      e.target.value = "";
    }
  };
  const handleLoadSample = (sampleKey, targetMode) => {
    setScanMode(targetMode);
    const text = SAMPLE_OCR_CAPTURES[sampleKey];
    setRawOcrText(text);
    runParserOnText(text, targetMode);
  };
  const selectedCount = candidates.filter((c) => c.selected).length;
  const handleConfirmImport = () => {
    const newGames = convertOcrCandidatesToPlayniteGames(candidates);
    if (newGames.length === 0) return;
    onImportGames(newGames, candidates.filter((c) => c.selected));
    setCandidates([]);
    setRawOcrText("");
    setCapturedPreviewUrl(null);
    setStatusMsg(`Imported ${newGames.length} game(s) from Camera OCR into your library!`);
    if (onClose && !embedded) {
      onClose();
    }
  };
  const body = /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "flex flex-col h-full min-h-0",
      style: {
        backgroundColor: embedded ? "var(--android-bg)" : "#0f162b",
        color: embedded ? "var(--android-text)" : "#f1f5f9"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex items-center justify-between gap-3 px-4 py-3 border-b shrink-0",
            style: { borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.1)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "font-display text-base sm:text-lg font-bold truncate", children: "Camera OCR Game Scanner" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs opacity-75 truncate", children: "On-device ML Kit OCR · Console Screen Lists & Physical Box Covers / Shelf Spines" })
              ] }),
              onClose && /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => {
                    stopWebcam();
                    onClose();
                  },
                  className: "min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl hover:bg-white/10",
                  "aria-label": "Close Camera OCR Scanner",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "w-5 h-5" })
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 overflow-y-auto px-4 py-4 space-y-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "grid grid-cols-2 gap-1.5 p-1 rounded-2xl",
              style: { backgroundColor: embedded ? "var(--android-surface-2)" : "#17213a" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => {
                      setScanMode("console-screen");
                      if (rawOcrText) runParserOnText(rawOcrText, "console-screen");
                    },
                    className: "min-h-[48px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors",
                    style: {
                      backgroundColor: scanMode === "console-screen" ? embedded ? "var(--android-accent)" : "#38bdf8" : "transparent",
                      color: scanMode === "console-screen" ? embedded ? "var(--android-accent-fg)" : "#082f49" : "inherit"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Monitor, { className: "w-4 h-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Console Screen (eShop)" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: () => {
                      setScanMode("box-spine");
                      if (rawOcrText) runParserOnText(rawOcrText, "box-spine");
                    },
                    className: "min-h-[48px] px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors",
                    style: {
                      backgroundColor: scanMode === "box-spine" ? embedded ? "var(--android-accent)" : "#38bdf8" : "transparent",
                      color: scanMode === "box-spine" ? embedded ? "var(--android-accent-fg)" : "#082f49" : "inherit"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(BookOpen, { className: "w-4 h-4 shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Case Cover & Spine" })
                    ]
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "p-4 rounded-2xl border space-y-3",
              style: {
                backgroundColor: embedded ? "var(--android-surface-1)" : "#141d35",
                borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.08)"
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs opacity-80 leading-relaxed", children: scanMode === "console-screen" ? `Frame your TV or handheld showing Switch 2 / Switch / Wii U / 3DS / N3DS Redownloadable Software, Wii Shop Channel ("Titles You've Downloaded"), or DSi Shop ("Account Activity"). UI clutter and block/GB sizes are stripped automatically.` : "Frame physical game covers or a vertical row of game shelf spines. ESRB/PEGI ratings, publisher logos, and Nintendo spine codes (HAC/BEE/CTR/KTR/WUP/RVL) are cleaned and mapped to the exact platform." }),
                cameraActive && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative rounded-2xl overflow-hidden bg-black aspect-video border border-sky-400/50", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("video", { ref: videoRef, playsInline: true, muted: true, className: "w-full h-full object-cover" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-4 border-2 border-dashed border-sky-400/80 rounded-xl pointer-events-none flex items-end justify-center pb-2", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "px-2.5 py-1 rounded-lg bg-black/70 text-[11px] text-white font-medium", children: scanMode === "console-screen" ? "Align eShop / Redownload List Rows Inside Frame" : "Align Box Covers or Vertical Shelf Spines Inside Frame" }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute bottom-3 inset-x-3 flex justify-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "button",
                      {
                        onClick: handleCaptureWebFrame,
                        className: "min-h-[44px] px-5 rounded-xl bg-sky-400 text-slate-950 font-semibold text-xs flex items-center gap-2 shadow-lg",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "w-4 h-4" }),
                          "Capture & Scan"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "button",
                      {
                        onClick: stopWebcam,
                        className: "min-h-[44px] px-4 rounded-xl bg-black/75 text-white text-xs font-medium",
                        children: "Cancel"
                      }
                    )
                  ] })
                ] }),
                capturedPreviewUrl && !cameraActive && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative rounded-xl overflow-hidden max-h-44 border border-current/15 bg-black/40", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("img", { src: capturedPreviewUrl, alt: "Captured scan preview", className: "w-full h-44 object-contain" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => setCapturedPreviewUrl(null),
                      className: "absolute top-2 right-2 w-8 h-8 rounded-lg bg-black/70 text-white flex items-center justify-center",
                      "aria-label": "Clear captured image",
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { className: "w-4 h-4" })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
                  isNative ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: handleNativeAndroidScan,
                      disabled: isScanning,
                      className: "min-h-[48px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2",
                      style: {
                        backgroundColor: "var(--android-accent)",
                        color: "var(--android-accent-fg)"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "w-4 h-4" }),
                        isScanning ? "Scanning with ML Kit..." : "Open Android Camera OCR (Offline)"
                      ]
                    }
                  ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: handleStartWebCamera,
                      disabled: isScanning || cameraActive,
                      className: "min-h-[48px] px-4 rounded-xl text-xs font-semibold flex items-center gap-2",
                      style: {
                        backgroundColor: embedded ? "var(--android-accent)" : "#38bdf8",
                        color: embedded ? "var(--android-accent-fg)" : "#082f49"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Camera, { className: "w-4 h-4" }),
                        "Open Live Camera"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: () => {
                        var _a;
                        return (_a = photoInputRef.current) == null ? void 0 : _a.click();
                      },
                      className: "min-h-[48px] px-4 rounded-xl text-xs font-semibold border border-current/20 hover:bg-white/10 flex items-center gap-2",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { className: "w-4 h-4" }),
                        "Scan Photo from Gallery"
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      ref: photoInputRef,
                      type: "file",
                      accept: "image/*",
                      capture: "environment",
                      onChange: handlePhotoUpload,
                      className: "hidden"
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap items-center gap-2 pt-1 text-xs", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "opacity-70", children: "Quick OCR Test:" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => handleLoadSample("consoleScreenSwitchEshop", "console-screen"),
                      className: "px-2.5 py-1.5 rounded-lg border border-current/15 hover:bg-white/10 font-medium",
                      children: "Switch eShop Screen"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => handleLoadSample("consoleScreen3dsWiiLegacy", "console-screen"),
                      className: "px-2.5 py-1.5 rounded-lg border border-current/15 hover:bg-white/10 font-medium",
                      children: "N3DS / Wii / DSi Screen"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: () => handleLoadSample("physicalShelfSpines", "box-spine"),
                      className: "px-2.5 py-1.5 rounded-lg border border-current/15 hover:bg-white/10 font-medium",
                      children: "Physical Shelf Spines"
                    }
                  )
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium opacity-80", children: "Target Platform" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "select",
                {
                  value: overridePlatform,
                  onChange: (e) => {
                    setOverridePlatform(e.target.value);
                    if (rawOcrText) {
                      setCandidates(
                        parseCameraOcrText(
                          rawOcrText,
                          scanMode,
                          existingGames,
                          e.target.value === "Auto-Detect" ? void 0 : e.target.value,
                          overrideShop === "Auto-Detect" ? void 0 : overrideShop
                        )
                      );
                    }
                  },
                  className: "w-full min-h-[44px] px-3 rounded-xl border text-xs bg-transparent",
                  style: { borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.16)" },
                  children: TARGET_PLATFORMS.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: p, className: "bg-slate-900 text-white", children: p }, p))
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "block space-y-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium opacity-80", children: "Official Storefront / Source" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "select",
                {
                  value: overrideShop,
                  onChange: (e) => {
                    setOverrideShop(e.target.value);
                    if (rawOcrText) {
                      setCandidates(
                        parseCameraOcrText(
                          rawOcrText,
                          scanMode,
                          existingGames,
                          overridePlatform === "Auto-Detect" ? void 0 : overridePlatform,
                          e.target.value === "Auto-Detect" ? void 0 : e.target.value
                        )
                      );
                    }
                  },
                  className: "w-full min-h-[44px] px-3 rounded-xl border text-xs bg-transparent",
                  style: { borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.16)" },
                  children: TARGET_SHOPS.map((s) => /* @__PURE__ */ jsxRuntimeExports.jsx("option", { value: s, className: "bg-slate-900 text-white", children: s }, s))
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold opacity-80", children: "Recognized OCR Text (Editable)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: () => runParserOnText(rawOcrText, scanMode),
                  className: "text-xs font-semibold flex items-center gap-1",
                  style: { color: embedded ? "var(--android-accent)" : "#38bdf8" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { className: "w-3.5 h-3.5" }),
                    "Re-Parse Titles"
                  ]
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "textarea",
              {
                rows: 4,
                value: rawOcrText,
                onChange: (e) => {
                  setRawOcrText(e.target.value);
                  runParserOnText(e.target.value, scanMode);
                },
                placeholder: "Recognized text from CameraX + ML Kit (or pasted titles) appears here...",
                className: "w-full p-3 rounded-xl border text-xs font-mono-tabular bg-transparent",
                style: { borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.14)" }
              }
            )
          ] }),
          statusMsg && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "px-3 py-2 rounded-xl text-xs border",
              style: {
                backgroundColor: embedded ? "var(--android-surface-2)" : "#17213a",
                borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.1)"
              },
              children: statusMsg
            }
          ),
          candidates.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-bold", children: [
                "Staged Titles Ready to Import (",
                selectedCount,
                " / ",
                candidates.length,
                ")"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: () => setCandidates(
                    (prev) => prev.map((c) => ({ ...c, selected: selectedCount < prev.length }))
                  ),
                  className: "text-xs underline opacity-80",
                  children: selectedCount < candidates.length ? "Select All" : "Deselect All"
                }
              )
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: candidates.map((cand) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "p-3 rounded-2xl border flex items-start gap-3",
                style: {
                  backgroundColor: embedded ? "var(--android-surface-1)" : "#141d35",
                  borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.08)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "input",
                    {
                      type: "checkbox",
                      checked: cand.selected,
                      onChange: (e) => setCandidates(
                        (prev) => prev.map((item) => item.id === cand.id ? { ...item, selected: e.target.checked } : item)
                      ),
                      className: "mt-1 w-4 h-4 accent-sky-400 shrink-0"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 space-y-1", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "text",
                        value: cand.cleanedTitle,
                        onChange: (e) => setCandidates(
                          (prev) => prev.map(
                            (item) => item.id === cand.id ? { ...item, cleanedTitle: e.target.value } : item
                          )
                        ),
                        className: "w-full text-sm font-semibold bg-transparent border-b border-transparent focus:border-sky-400 outline-none pb-0.5"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs opacity-75 flex flex-wrap items-center gap-x-2 gap-y-0.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: cand.detectedPlatform }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: cand.detectedShop }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-mono-tabular", children: [
                        Math.round(cand.confidence * 100),
                        "% match"
                      ] }),
                      cand.duplicateMatchName && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", children: "·" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-emerald-400 inline-flex items-center gap-1", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Layers, { className: "w-3 h-3" }),
                          "Links as extra copy of ",
                          cand.duplicateMatchName
                        ] })
                      ] })
                    ] })
                  ] })
                ]
              },
              cand.id
            )) })
          ] })
        ] }),
        candidates.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "px-4 py-3 border-t shrink-0 flex items-center justify-between gap-3",
            style: {
              backgroundColor: embedded ? "var(--android-surface-1)" : "#121a30",
              borderColor: embedded ? "var(--android-border)" : "rgba(255,255,255,0.1)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs opacity-80 font-mono-tabular", children: [
                selectedCount,
                " title(s) selected"
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "button",
                {
                  onClick: handleConfirmImport,
                  disabled: selectedCount === 0,
                  className: "min-h-[48px] px-5 rounded-xl text-xs font-bold flex items-center gap-2 disabled:opacity-50",
                  style: {
                    backgroundColor: embedded ? "var(--android-accent)" : "#38bdf8",
                    color: embedded ? "var(--android-accent-fg)" : "#082f49"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { className: "w-4 h-4" }),
                    "Add ",
                    selectedCount,
                    " Game",
                    selectedCount === 1 ? "" : "s",
                    " to Library"
                  ]
                }
              )
            ]
          }
        )
      ]
    }
  );
  if (embedded) {
    return body;
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full max-w-3xl h-[86vh] rounded-2xl overflow-hidden border border-[#3e6184] shadow-2xl", children: body }) });
}

export { CameraOcrModal };
export default CameraOcrModal;
