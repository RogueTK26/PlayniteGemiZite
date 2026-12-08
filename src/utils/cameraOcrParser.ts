import { Camera, Library, X } from 'lucide-react';
import { cleanNintendoTitle, inferConsoleGeneration, inferNintendoShopName } from './nintendoParser';

const CONSOLE_UI_NOISE_PATTERNS = [
  /^redownload(\s+software|\s+all)?$/i,
  /^redownloadable\s+software$/i,
  /^nintendo\s+eshop$/i,
  /^wii\s+shop\s+channel$/i,
  /^nintendo\s+dsi\s+shop$/i,
  /^titles\s+you['’]?ve\s+downloaded$/i,
  /^account\s+activity$/i,
  /^purchase\s+history$/i,
  /^purchased\b/i,
  /^download(ed|ing)?\b/i,
  /^virtual\s+game\s+cards?$/i,
  /^all\s+software$/i,
  /^\d+(\.\d+)?\s*(mb|gb|kb|blocks?)$/i,
  /^[\$€£¥]\s*\d+([.,]\d{2})?$/,
  /^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/,
  /^[abxy]\s+(select|back|ok|details|close|options|sort|filter)$/i,
  /^(sort|filter|search|back|close|settings|page\s+\d+|more\s+info)$/i,
  /^free\s+space.*$/i,
  /^system\s+memory.*$/i,
  /^microsd\s+card.*$/i
];
const BOX_SPINE_NOISE_PATTERNS = [
  /^(esrb|pegi|cero|usk|acb)$/i,
  /^(everyone|everyone\s+10\+|teen|mature|adults\s+only|rating\s+pending|e10\+|m\s+17\+)$/i,
  /^(fantasy\s+violence|mild\s+blood|cartoon\s+violence|language|suggestive\s+themes|in-game\s+purchases)$/i,
  /^(nintendo\s+switch(\s+2)?|nintendo\s+3ds|new\s+nintendo\s+3ds|wii\s*u|wii|nintendo\s+dsi?)$/i,
  /^(playstation\s*[1-5]?|ps[1-5]|xbox(\s+one|\s+series\s+x|\s+360)?|pc\s+dvd-?rom)$/i,
  /^(only\s+(for|on)|official\s+nintendo\s+seal|licensed\s+by|greatest\s+hits|nintendo\s+selects|player['’]?s\s+choice)$/i,
  /^(nintendo|sony|microsoft|capcom|sega|ubisoft|ea|square\s+enix|bandai\s+namco|konami|atlus|bethesda|activision)$/i,
  /^(hac|bee|ctr|ktr|wup|rvl|twl)-[a-z0-9-]+$/i,
  // Nintendo cartridge / case spine product codes!
  /^\d{5,}$/
  // UPC barcode digits
];
function normalizeMatchKey(title) {
  return title.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
}
function inferOcrContextPlatform(rawText, mode) {
  const lower = rawText.toLowerCase();
  if (/\bbee-[a-z0-9-]+/i.test(rawText) || lower.includes("switch 2")) {
    return {
      platform: "Nintendo Switch 2",
      shop: mode === "console-screen" ? "Nintendo eShop" : "Physical / Case OCR",
      provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
    };
  }
  if (/\bhac-[a-z0-9-]+/i.test(rawText) || lower.includes("nintendo switch")) {
    return {
      platform: "Nintendo Switch",
      shop: mode === "console-screen" ? "Nintendo eShop" : "Physical / Case OCR",
      provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
    };
  }
  if (/\bktr-[a-z0-9-]+/i.test(rawText) || lower.includes("new nintendo 3ds") || lower.includes("n3ds")) {
    return {
      platform: "New Nintendo 3DS / N2DS",
      shop: mode === "console-screen" ? "Nintendo eShop" : "Physical / Case OCR",
      provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
    };
  }
  if (/\bctr-[a-z0-9-]+/i.test(rawText) || lower.includes("3ds")) {
    return {
      platform: "Nintendo 3DS / 2DS",
      shop: mode === "console-screen" ? "Nintendo eShop" : "Physical / Case OCR",
      provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
    };
  }
  if (/\bwup-[a-z0-9-]+/i.test(rawText) || lower.includes("wii u")) {
    return {
      platform: "Wii U",
      shop: mode === "console-screen" ? "Nintendo eShop" : "Physical / Case OCR",
      provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
    };
  }
  if (/\brvl-[a-z0-9-]+/i.test(rawText) || lower.includes("wii shop") || lower.includes("wiiware")) {
    return {
      platform: "Nintendo Wii",
      shop: mode === "console-screen" ? "Wii Shop Channel" : "Physical / Case OCR",
      provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
    };
  }
  if (/\btwl-[a-z0-9-]+/i.test(rawText) || lower.includes("dsi shop") || lower.includes("dsiware")) {
    return {
      platform: "Nintendo DSi",
      shop: mode === "console-screen" ? "Nintendo DSi Shop" : "Physical / Case OCR",
      provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
    };
  }
  if (lower.includes("playstation 5") || lower.includes("ps5")) {
    return { platform: "PlayStation 5", shop: "Physical / Case OCR", provider: "Physical / OCR" };
  }
  if (lower.includes("xbox")) {
    return { platform: "Xbox Series X|S", shop: "Physical / Case OCR", provider: "Physical / OCR" };
  }
  return {
    platform: mode === "console-screen" ? "Nintendo Switch" : "Nintendo Switch",
    shop: mode === "console-screen" ? "Nintendo eShop" : "Physical / Case OCR",
    provider: mode === "console-screen" ? "Nintendo eShop" : "Physical / OCR"
  };
}
function parseCameraOcrText(rawText, mode, existingGames, overridePlatform, overrideShop) {
  const inferred = inferOcrContextPlatform(rawText, mode);
  const defaultPlatform = overridePlatform || inferred.platform;
  const defaultShop = overrideShop || inferred.shop;
  const defaultProvider = mode === "console-screen" && /eshop|wii shop|dsi shop|nintendo store/i.test(defaultShop) ? "Nintendo eShop" : inferred.provider;
  const existingByNorm = /* @__PURE__ */ new Map();
  existingGames.forEach((g) => {
    existingByNorm.set(normalizeMatchKey(g.canonicalTitle || g.name), g);
  });
  const noiseList = mode === "console-screen" ? CONSOLE_UI_NOISE_PATTERNS : BOX_SPINE_NOISE_PATTERNS;
  const lines = rawText.split(/\r?\n/).map((l) => l.replace(/^[•·\-*▪►▶●\d.)]+\s*/, "").trim()).filter((l) => l.length >= 3);
  const seenNormalized = /* @__PURE__ */ new Set();
  const results = [];
  lines.forEach((rawLine, idx) => {
    let cleaned = rawLine.replace(/\s+[-|·]\s*(redownload|purchased|installed|archive[d]?|download(ed)?)\b.*$/i, "").replace(/\s+\d+(\.\d+)?\s*(mb|gb|blocks?)\b.*$/i, "").replace(/\s+[\$€£¥]\d+([.,]\d{2})?.*$/i, "").replace(/™|®|©/g, "").replace(/\s{2,}/g, " ").trim();
    if (cleaned.length < 3 || cleaned.length > 90) return;
    if (noiseList.some((rx) => rx.test(cleaned))) return;
    const alphaCount = (cleaned.match(/[a-zA-Z]/g) || []).length;
    if (alphaCount < 3) return;
    const norm = normalizeMatchKey(cleaned);
    if (!norm || seenNormalized.has(norm)) return;
    seenNormalized.add(norm);
    const linePlatform = overridePlatform || (mode === "console-screen" ? inferConsoleGeneration(`${cleaned} ${defaultPlatform}`) : defaultPlatform);
    const lineShop = overrideShop || (mode === "console-screen" ? inferNintendoShopName(
      `${cleaned} ${rawText}`,
      inferConsoleGeneration(`${cleaned} ${linePlatform}`)
    ) : defaultShop);
    const dup = existingByNorm.get(norm) || null;
    results.push({
      id: `ocr-${Date.now()}-${idx}`,
      rawLine,
      cleanedTitle: cleaned,
      confidence: dup ? 0.96 : 0.89,
      scanMode: mode,
      detectedPlatform: linePlatform,
      detectedShop: lineShop,
      detectedProvider: mode === "console-screen" && /eshop|wii shop|dsi shop|nintendo store/i.test(lineShop) ? "Nintendo eShop" : defaultProvider,
      duplicateMatchId: dup ? dup.id : null,
      duplicateMatchName: dup ? dup.name : null,
      selected: true
    });
  });
  return results;
}
function convertOcrCandidatesToPlayniteGames(candidates) {
  const nowIso = (/* @__PURE__ */ new Date()).toISOString();
  return candidates.filter((c) => c.selected && c.cleanedTitle.trim().length > 0).map((c, idx) => {
    const slug = c.cleanedTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32);
    const isAndroid = c.detectedPlatform.toLowerCase().includes("android");
    return {
      id: `ocr-${slug}-${Date.now()}-${idx}`,
      name: c.cleanedTitle.trim(),
      canonicalTitle: c.cleanedTitle.trim(),
      coverImage: "",
      backgroundImage: "",
      icon: "",
      isInstalled: false,
      favorite: false,
      hidden: false,
      playtime: 0,
      playCount: 0,
      lastActivity: null,
      added: nowIso,
      lastModifiedAt: nowIso,
      releaseDate: "",
      completionStatus: "Not Played",
      library: c.detectedProvider,
      source: c.detectedShop,
      platforms: [c.detectedPlatform],
      genres: [c.scanMode === "console-screen" ? "Digital Console Library" : "Physical Collection"],
      developers: ["Imported via Camera OCR"],
      publishers: [c.detectedShop],
      categories: ["Camera OCR Imports"],
      tags: [
        "Camera OCR",
        c.scanMode === "console-screen" ? "Console Screen OCR" : "Case / Spine OCR",
        c.detectedPlatform,
        c.detectedShop
      ],
      features: ["Offline OCR Imported"],
      series: [],
      ageRatings: [],
      regions: [],
      version: "",
      installDirectory: "",
      installSizeBytes: 0,
      communityScore: null,
      criticScore: null,
      userScore: null,
      description: `Imported via PlayniteGemiZite On-Device Camera OCR (${c.scanMode === "console-screen" ? "Console Screen / eShop Redownload List" : "Physical Box Cover / Shelf Spine"}). Original OCR text: "${c.rawLine}".`,
      notes: `Shop / Media: ${c.detectedShop}`,
      links: [],
      ocrSourceType: c.scanMode,
      bazziteConfig: {
        runnerType: isAndroid ? "Android-Native" : "EmuDeck",
        protonVersion: "Native",
        winePrefix: "",
        umuGameId: "",
        executablePath: "",
        launchArgs: "",
        gamescope: {
          enabled: false,
          internalWidth: 1280,
          internalHeight: 720,
          outputWidth: 1920,
          outputHeight: 1080,
          upscaler: "fsr",
          fsrSharpness: 2,
          hdrEnabled: false,
          fpsLimit: null
        },
        performance: {
          mangohudEnabled: false,
          mangohudPreset: "horizontal",
          gamemodeEnabled: true,
          dxvkAsync: false,
          envVars: ""
        },
        controller: {
          steamInputProfile: "Gamepad with Gyro",
          deckyTdpLimitWatts: null,
          protonDbTier: "Native"
        }
      }
    };
  });
}
const SAMPLE_OCR_CAPTURES = {
  consoleScreenSwitchEshop: `Nintendo eShop
Redownload Software
The Legend of Zelda: Tears of the Kingdom - 16.3 GB
Metroid Dread - 4.3 GB
Hollow Knight - 5.2 GB
Super Mario Bros. Wonder - 3.5 GB
Fire Emblem: Three Houses - 11.9 GB
Redownload
A Select   B Back`,
  consoleScreen3dsWiiLegacy: `Nintendo eShop
Redownloadable Software
New Nintendo 3DS
Xenoblade Chronicles 3D - 28,805 Blocks
EarthBound (SNES Virtual Console)
The Legend of Zelda: A Link Between Worlds
Wii Shop Channel
Titles You've Downloaded
World of Goo (WiiWare)
Shantae: Risky's Revenge (Nintendo DSi Shop)`,
  physicalShelfSpines: `NINTENDO SWITCH
HAC-P-AAAAA
The Legend of Zelda: Breath of the Wild
ESRB EVERYONE 10+
NINTENDO SWITCH
Super Mario Odyssey
NINTENDO SWITCH 2
BEE-P-AAA01
Mario Kart World
NINTENDO 3DS
CTR-P-AREE
Pokemon Omega Ruby
WII U
Xenoblade Chronicles X
ONLY FOR NINTENDO`
};

export { inferOcrContextPlatform, parseCameraOcrText, convertOcrCandidatesToPlayniteGames, SAMPLE_OCR_CAPTURES };
