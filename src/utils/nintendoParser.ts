import { Download, Library, Play, Search, X } from 'lucide-react';
import { generateCleanGameCoverDataUri, generateCleanGameHeroDataUri } from './coverArtResolver';

const NINTENDO_EMAIL_SEARCH_GUIDES = [
  {
    id: "master-all-eras",
    eraTitle: "All Eras & All Shops Master Query (Best Single Search String)",
    shopsCovered: ["Nintendo eShop", "Nintendo Store"],
    consolesCovered: "Switch 2, Switch, Wii U, N3DS/N2DS & Linked 3DS/2DS",
    searchQuery: 'from:nintendo.com "Purchased Item"',
    secondaryQueries: [
      'from:accounts.nintendo.com "Purchased Item"',
      'from:nintendo.com ("Purchased Item" OR "Confirmation of Digital Purchase" OR "Nintendo Store" OR "Nintendo eShop")'
    ],
    explanation: 'The single best email search string to catch your Nintendo digital receipts across the Nintendo eShop and Nintendo Store—including paid games, free downloads, DLC, and download code redemptions—without getting cluttered by "funds added" emails.',
    referenceUrl: "https://ec.nintendo.com/my/transactions/1",
    referenceLabel: "Nintendo Account Digital Transactions Portal"
  },
  {
    id: "switch-and-linked-nnid",
    eraTitle: "Nintendo eShop & Nintendo Store (Switch 2, Switch & Linked 3DS/N3DS/Wii U)",
    shopsCovered: ["Nintendo eShop", "Nintendo Store"],
    consolesCovered: "Switch 2, Switch, N3DS/N2DS, 3DS/2DS (Linked NNID), Wii U (Linked NNID)",
    searchQuery: '"Confirmation of Digital Purchase from Nintendo"',
    secondaryQueries: [
      'from:accounts.nintendo.com "Purchased Item"',
      'from:store.nintendo.com OR "My Nintendo Store" "Digital"',
      'from:no-reply@accounts.nintendo.com "Transaction ID"'
    ],
    explanation: "Pulls up standard Nintendo eShop digital purchase confirmations as well as direct digital game orders bought through the web-based Nintendo Store / My Nintendo Store.",
    caveatNote: "Note for 3DS/2DS, N3DS/N2DS & Wii U: Per Nintendo Support, email receipts were only generated for 3DS family and Wii U eShop purchases if your Nintendo Network ID (NNID) was linked to a Nintendo Account at the time of purchase (prior to the eShop closure in March 2023).",
    referenceUrl: "https://en-americas-support.nintendo.com/app/answers/detail/a_id/57847",
    referenceLabel: "Nintendo Support: Wii U & 3DS Family eShop Discontinuation & Receipt Rules"
  },
  {
    id: "legacy-unlinked-nnid",
    eraTitle: "Older 3DS/2DS, N3DS/N2DS & Wii U eShop (Unlinked NNID)",
    shopsCovered: ["Nintendo eShop"],
    consolesCovered: "Nintendo 3DS/2DS, New 3DS/New 2DS (N3DS/N2DS), Wii U (2011–2016)",
    searchQuery: '"Nintendo eShop" receipt OR from:nintendo.net',
    secondaryQueries: [
      'from:nintendo.net "Nintendo eShop"',
      '"Nintendo Network ID" "Nintendo eShop"'
    ],
    explanation: 'If you bought games on the 3DS, N3DS/N2DS, or Wii U eShop before linking an NNID to a modern Nintendo Account, search "Nintendo eShop" receipt or from:nintendo.net to catch legacy NNID notifications.',
    referenceUrl: "https://en-americas-support.nintendo.com/app/answers/detail/a_id/15987",
    referenceLabel: "Nintendo Support: Linking a Nintendo Network ID to a Nintendo Account"
  },
  {
    id: "third-party-retail-codes",
    eraTitle: "Nintendo Store & Third-Party Digital Download Codes (All Eras)",
    shopsCovered: ["Nintendo Store", "Nintendo eShop"],
    consolesCovered: "Switch 2, Switch, Wii U, N3DS/N2DS, 3DS/2DS (Amazon, Best Buy, Humble, Nintendo Store)",
    searchQuery: '"download code" Nintendo OR "Nintendo Store" digital',
    secondaryQueries: [
      'from:accounts.nintendo.com "Purchased Item"',
      '"Nintendo eShop" "redemption code" OR "digital code"'
    ],
    explanation: `If you bought digital codes from the Nintendo Store or retailers like Amazon, Best Buy, or Humble Bundle, Nintendo's redemption receipt still shows up under "Purchased Item", or you can search "download code" Nintendo to find the retailer receipts directly.`,
    referenceUrl: "https://en-americas-support.nintendo.com/app/answers/detail/a_id/16906",
    referenceLabel: "Nintendo Support: Digital Download Code Redemption History"
  },
  {
    id: "wii-dsi-club-nintendo",
    eraTitle: "Wii Shop Channel & Nintendo DSi Shop (Club Nintendo Era)",
    shopsCovered: ["Wii Shop Channel", "Nintendo DSi Shop"],
    consolesCovered: "Nintendo Wii (WiiWare / Virtual Console) & Nintendo DSi (DSiWare)",
    searchQuery: '"Club Nintendo" survey OR "Club Nintendo" registration',
    secondaryQueries: [
      '"Club Nintendo"',
      '"post-play survey" Nintendo',
      '"Wii Shop Channel" OR "Nintendo DSi Shop"'
    ],
    explanation: 'Nintendo did NOT send email receipts for Wii Shop Channel or Nintendo DSi Shop purchases because those storefronts were tied strictly to the console hardware rather than an email-based account system. However, if you linked a Club Nintendo account back in the day, searching "Club Nintendo" surfaces old post-play survey reminders that help piece together what you owned.',
    caveatNote: `Otherwise, the only remaining record of Wii Shop Channel and Nintendo DSi Shop digital purchases is the "Titles You've Downloaded" (or "Account Activity") list directly on the original console hardware—use the Method 3 tab to batch-import those titles.`,
    referenceUrl: "https://en-americas-support.nintendo.com/app/answers/detail/a_id/27560",
    referenceLabel: `Nintendo Support: Wii Shop Channel "Titles You've Downloaded" Record`
  }
];
const NINTENDO_BROWSER_CONSOLE_SNIPPET = `// Paste into your browser's DevTools Console (F12) on https://ec.nintendo.com/my/transactions/1 or store.nintendo.com :
(() => {
  const isNintendoStore = location.hostname.includes('store.nintendo');
  const shopName = isNintendoStore ? 'Nintendo Store' : 'Nintendo eShop';
  const textBlocks = document.body.innerText.split('\\n').map(s => s.trim()).filter(Boolean);
  const items = [];
  for (let i = 0; i < textBlocks.length; i++) {
    const line = textBlocks[i];
    if (/Purchased Item|Digital Purchase|Nintendo Switch|Switch 2|Wii U|New Nintendo 3DS|New 3DS|New 2DS|N3DS|N2DS|Nintendo 3DS|Nintendo 2DS|Wii Shop Channel|Nintendo DSi Shop|Nintendo Store|Nintendo eShop/i.test(line)) {
      items.push({ rawLine: line, nextLine: textBlocks[i + 1] || '', dateLine: textBlocks[i - 1] || '', shop: shopName });
    }
  }
  const output = JSON.stringify({
    exportedFrom: location.hostname || 'accounts.nintendo.com',
    shopName,
    exportedAt: new Date().toISOString(),
    items,
    fullPageText: document.body.innerText
  }, null, 2);
  navigator.clipboard.writeText(output).then(() =>
    console.log('Copied Nintendo Purchase History to clipboard! Paste it into PlayniteGemiZite Method 2.')
  );
  return output;
})();`;
function inferConsoleGeneration(contextText, defaultGen = "Nintendo Switch") {
  const lower = contextText.toLowerCase();
  if (lower.includes("switch 2") || lower.includes("nsw2") || lower.includes("ozean")) {
    return "Nintendo Switch 2";
  }
  if (lower.includes("wii u") || lower.includes("wiiu") || lower.includes("00050000")) {
    return "Wii U";
  }
  if (lower.includes("new nintendo 3ds") || lower.includes("new 3ds") || lower.includes("new nintendo 2ds") || lower.includes("new 2ds") || lower.includes("n3ds") || lower.includes("n2ds") || lower.includes("000400000f")) {
    return "New Nintendo 3DS / N2DS";
  }
  if (lower.includes("3ds") || lower.includes("2ds") || lower.includes("00040000")) {
    return "Nintendo 3DS / 2DS";
  }
  if (lower.includes("dsi") || lower.includes("dsiware") || lower.includes("00030004")) {
    return "Nintendo DSi";
  }
  if (lower.includes("wii shop") || lower.includes("wiiware") || lower.includes("virtual console (wii)") || lower.includes("00010001") || lower.includes("wii") && !lower.includes("wii u")) {
    return "Nintendo Wii";
  }
  if (lower.includes("switch") || lower.includes("0100")) {
    return "Nintendo Switch";
  }
  return defaultGen;
}
function inferNintendoShopName(contextText, platform) {
  const lower = contextText.toLowerCase();
  if (platform === "Nintendo DSi" || lower.includes("dsi shop") || lower.includes("dsiware")) {
    return "Nintendo DSi Shop";
  }
  if (platform === "Nintendo Wii" || lower.includes("wii shop channel") || lower.includes("wiiware")) {
    return "Wii Shop Channel";
  }
  if (lower.includes("store.nintendo") || lower.includes("my nintendo store") || lower.includes("nintendo store")) {
    return "Nintendo Store";
  }
  return "Nintendo eShop";
}
function cleanNintendoTitle(rawTitle) {
  return rawTitle.replace(/^Purchased Item\s*[:\-–]\s*/i, "").replace(/^Title\s*[:\-–]\s*/i, "").replace(/^Software\s*[:\-–]\s*/i, "").replace(/^Product\s*[:\-–]\s*/i, "").replace(/^Item\s*[:\-–]\s*/i, "").replace(/\(Digital Download Code\)/gi, "").replace(/\(Nintendo eShop\)/gi, "").replace(/\(Nintendo Store\)/gi, "").replace(/\(My Nintendo Store\)/gi, "").replace(/\s+/g, " ").trim();
}
function parseNintendoEmailReceipts(rawContent) {
  if (!rawContent || !rawContent.trim()) {
    return [];
  }
  const normalized = rawContent.replace(/=\r?\n/g, "").replace(/=3D/g, "=").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n").replace(/<[^>]+>/g, " ");
  const lines = normalized.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const results = [];
  const seenTitles = /* @__PURE__ */ new Set();
  let currentTransactionId = "";
  let currentDate = "";
  let currentSystem = "Nintendo Switch";
  let currentPrice = "";
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const windowContext = lines.slice(Math.max(0, i - 4), Math.min(lines.length, i + 5)).join(" | ");
    const txMatch = line.match(
      /(?:Transaction ID|Order Number|Order ID|Receipt No\.?)\s*[:#\-]?\s*([A-Z0-9\-]{5,})/i
    );
    if (txMatch) {
      currentTransactionId = txMatch[1];
    }
    const dateMatch = line.match(
      /(?:Date|Purchase Date|Transaction Date|Sent)\s*[:\-]?\s*([0-9]{4}-[0-9]{2}-[0-9]{2}|[A-Za-z]{3,9}\s+\d{1,2},\s+\d{4}|\d{1,2}\/\d{1,2}\/\d{2,4})/i
    );
    if (dateMatch) {
      currentDate = dateMatch[1];
    }
    const sysMatch = line.match(/(?:System|Device|Platform|Console)\s*[:\-]\s*(.+)/i);
    if (sysMatch) {
      currentSystem = inferConsoleGeneration(sysMatch[1], currentSystem);
    }
    const priceMatch = line.match(
      /(?:Total|Amount Paid|Price|Subtotal)\s*[:\-]?\s*(\$[0-9]+\.[0-9]{2}|Free|0\.00|[0-9]+\s*Coins|[0-9]+\s*Wii Points|[0-9]+\s*DSi Points)/i
    );
    if (priceMatch) {
      currentPrice = priceMatch[1];
    }
    const purchasedMatch = line.match(
      /^(?:Purchased Item|Digital Title|eShop Title|Nintendo Store Item|Software Title)\s*[:\-–]\s*(.+)/i
    );
    if (purchasedMatch) {
      let candidate = cleanNintendoTitle(purchasedMatch[1]);
      if (!candidate && i + 1 < lines.length) {
        candidate = cleanNintendoTitle(lines[i + 1]);
      }
      if (candidate && candidate.length >= 2) {
        const gen = inferConsoleGeneration(windowContext, currentSystem);
        const shop = inferNintendoShopName(windowContext, gen);
        const key = `${candidate.toLowerCase()}::${gen}`;
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          results.push({
            id: `nintendo-email-${results.length + 1}-${Date.now()}`,
            title: candidate,
            platform: gen,
            shopName: shop,
            purchaseDate: currentDate || `${shop} Receipt`,
            transactionId: currentTransactionId || `ESHOP-${1e3 + results.length}`,
            pricePaid: currentPrice || "Digital Purchase",
            sourceMethod: "Email Receipt",
            isInstalledLocally: false
          });
        }
      }
      continue;
    }
    const clubMatch = line.match(
      /(?:Club Nintendo.*survey for|Post-Play Survey\s*[:\-–]|Thank you for registering)\s*[“"']?([^”"'\n]+)[”"']?/i
    );
    if (clubMatch) {
      const candidate = cleanNintendoTitle(clubMatch[1].replace(/\.$/, ""));
      if (candidate && candidate.length >= 2) {
        const gen = inferConsoleGeneration(windowContext, "Nintendo Wii");
        const shop = inferNintendoShopName(windowContext, gen);
        const key = `${candidate.toLowerCase()}::${gen}`;
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          results.push({
            id: `nintendo-club-${results.length + 1}-${Date.now()}`,
            title: candidate,
            platform: gen,
            shopName: shop,
            purchaseDate: currentDate || "Club Nintendo Era",
            transactionId: currentTransactionId || "CLUB-NINTENDO",
            pricePaid: currentPrice || `${shop} Registration`,
            sourceMethod: "Club Nintendo Survey",
            isInstalledLocally: false
          });
        }
      }
      continue;
    }
    const codeMatch = line.match(
      /(?:Download Code for|Digital Code\s*[:\-–]|Nintendo eShop Code\s*[:\-–]|Nintendo Store Digital Order\s*[:\-–])\s*(.+)/i
    );
    if (codeMatch) {
      const candidate = cleanNintendoTitle(codeMatch[1]);
      if (candidate && candidate.length >= 2) {
        const gen = inferConsoleGeneration(windowContext, "Nintendo Switch");
        const shop = inferNintendoShopName(windowContext, gen);
        const key = `${candidate.toLowerCase()}::${gen}`;
        if (!seenTitles.has(key)) {
          seenTitles.add(key);
          results.push({
            id: `nintendo-retail-${results.length + 1}-${Date.now()}`,
            title: candidate,
            platform: gen,
            shopName: shop,
            purchaseDate: currentDate || "Digital Code Receipt",
            transactionId: currentTransactionId || "DIGITAL-CODE",
            pricePaid: currentPrice || "Prepaid Digital Code",
            sourceMethod: "Retailer Code Email",
            isInstalledLocally: false
          });
        }
      }
    }
  }
  return results;
}
function parseNintendoWebHistoryOrJsonCsv(rawContent) {
  if (!rawContent || !rawContent.trim()) {
    return [];
  }
  const trimmed = rawContent.trim();
  const results = [];
  const seen = /* @__PURE__ */ new Set();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      const records = Array.isArray(parsed) ? parsed : Array.isArray(parsed.transactions) ? parsed.transactions : Array.isArray(parsed.purchases) ? parsed.purchases : Array.isArray(parsed.items) ? parsed.items : [];
      records.forEach((rec, idx) => {
        const rawTitle = String(
          rec.title || rec.name || rec.itemName || rec.software_title || rec.rawLine || ""
        );
        const title = cleanNintendoTitle(rawTitle);
        if (!title || title.length < 2) {
          return;
        }
        const contextStr = `${rec.platform || ""} ${rec.system || ""} ${rec.device || ""} ${rec.nextLine || ""} ${rec.shop || ""} ${parsed.shopName || ""}`;
        const platform = inferConsoleGeneration(contextStr, "Nintendo Switch");
        const shopName = inferNintendoShopName(contextStr, platform);
        const key = `${title.toLowerCase()}::${platform}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            id: `nintendo-web-json-${idx}-${Date.now()}`,
            title,
            platform,
            shopName,
            purchaseDate: String(
              rec.date || rec.purchaseDate || rec.transaction_date || "Account History"
            ),
            transactionId: String(rec.transactionId || rec.id || `WEB-${1e3 + idx}`),
            pricePaid: String(rec.price || rec.amount || "Digital Purchase"),
            sourceMethod: "Web Purchase History",
            isInstalledLocally: false
          });
        }
      });
      if (results.length > 0) {
        return results;
      }
      if (typeof parsed.fullPageText === "string") {
        return parseNintendoEmailReceipts(parsed.fullPageText);
      }
    } catch {
    }
  }
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  lines.forEach((line, idx) => {
    if (idx === 0 && /^(title|name|game)\s*,/i.test(line)) {
      return;
    }
    if (line.includes(",")) {
      const cols = line.split(",").map((c) => c.replace(/^"|"$/g, "").trim());
      const title = cleanNintendoTitle(cols[0]);
      if (title && title.length >= 2) {
        const joinedCols = cols.join(" ");
        const platform = inferConsoleGeneration(joinedCols, "Nintendo Switch");
        const shopName = inferNintendoShopName(joinedCols, platform);
        const key = `${title.toLowerCase()}::${platform}`;
        if (!seen.has(key)) {
          seen.add(key);
          results.push({
            id: `nintendo-csv-${idx}-${Date.now()}`,
            title,
            platform,
            shopName,
            purchaseDate: cols[2] || "CSV Import",
            transactionId: cols[3] || `CSV-${1e3 + idx}`,
            pricePaid: cols[1] || "Owned Digital",
            sourceMethod: "Web Purchase History",
            isInstalledLocally: false
          });
        }
      }
    }
  });
  if (results.length > 0) {
    return results;
  }
  return parseNintendoEmailReceipts(trimmed);
}
function parseNintendoHardwareOrSdManifest(rawContent, defaultConsole) {
  if (!rawContent || !rawContent.trim()) {
    return [];
  }
  const lines = rawContent.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0 && !l.startsWith("#") && !l.startsWith("//"));
  const results = [];
  const seen = /* @__PURE__ */ new Set();
  lines.forEach((line, idx) => {
    const tidMatch = line.match(/\b([0-9A-Fa-f]{16})\b/);
    const titleId = tidMatch ? tidMatch[1].toUpperCase() : void 0;
    const isFilePath = /\.(nsp|xci|nsz|wua|rpx|wud|cia|3ds|cci|wad|rvz|iso|dsi|nds)$/i.test(line) || line.startsWith("/") || line.startsWith("~/");
    const cleanedName = line.replace(/\b[0-9A-Fa-f]{16}\b/g, "").replace(/\[[^\]]*\]/g, "").replace(/^.*[\\/]/, "").replace(/\.(nsp|xci|nsz|wua|rpx|wud|cia|3ds|cci|wad|rvz|iso|dsi|nds)$/i, "").replace(/^[\-–:|]+|[\-–:|]+$/g, "").trim();
    if (!cleanedName || cleanedName.length < 2) {
      return;
    }
    const contextStr = `${line} ${titleId || ""}`;
    const platform = inferConsoleGeneration(contextStr, defaultConsole);
    const shopName = inferNintendoShopName(contextStr, platform);
    const key = `${cleanedName.toLowerCase()}::${platform}`;
    if (seen.has(key)) {
      return;
    }
    seen.add(key);
    results.push({
      id: `nintendo-hw-${idx}-${Date.now()}`,
      title: cleanedName,
      platform,
      shopName,
      purchaseDate: isFilePath ? "Local EmuDeck / SD Dump" : `${shopName} Download History`,
      transactionId: titleId || `CONSOLE-${1e3 + idx}`,
      pricePaid: `${shopName} License / Backup`,
      sourceMethod: "Console Hardware / SD / EmuDeck",
      titleId,
      localRomPath: isFilePath ? line : void 0,
      isInstalledLocally: isFilePath
    });
  });
  return results;
}
function convertParsedNintendoToPlayniteGames(items) {
  return items.map((item, idx) => {
    let emulatorExec = "flatpak run org.ryujinx.Ryujinx";
    let romDir = "/var/home/bazzite/Emulation/roms/switch";
    if (item.platform === "Wii U") {
      emulatorExec = "flatpak run info.cemu.Cemu";
      romDir = "/var/home/bazzite/Emulation/roms/wiiu";
    } else if (item.platform === "Nintendo 3DS / 2DS" || item.platform === "New Nintendo 3DS / N2DS") {
      emulatorExec = "flatpak run org.azahar_emu.Azahar";
      romDir = item.platform === "New Nintendo 3DS / N2DS" ? "/var/home/bazzite/Emulation/roms/n3ds" : "/var/home/bazzite/Emulation/roms/3ds";
    } else if (item.platform === "Nintendo Wii") {
      emulatorExec = "flatpak run org.DolphinEmu.dolphin-emu";
      romDir = "/var/home/bazzite/Emulation/roms/wii";
    } else if (item.platform === "Nintendo DSi") {
      emulatorExec = "flatpak run net.kuribo64.melonDS";
      romDir = "/var/home/bazzite/Emulation/roms/nds";
    }
    const todayIso = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
    return {
      id: `nintendo-eshop-${Date.now()}-${idx}`,
      name: item.title,
      canonicalTitle: item.title,
      coverImage: generateCleanGameCoverDataUri(item.title, "Nintendo eShop", item.platform),
      backgroundImage: generateCleanGameHeroDataUri(item.title, item.shopName || "Nintendo eShop"),
      icon: "/assets/applogo.png",
      library: "Nintendo eShop",
      source: `${item.shopName} (${item.platform})`,
      isInstalled: item.isInstalledLocally,
      installDirectory: item.isInstalledLocally ? romDir : "",
      installSizeBytes: item.isInstalledLocally ? 4294967296 : 0,
      romPath: item.localRomPath,
      playtime: 0,
      playCount: 0,
      lastActivity: null,
      added: todayIso,
      completionStatus: "Plan to Play",
      favorite: false,
      hidden: false,
      genres: ["Nintendo Digital Library", item.shopName, item.platform],
      developers: ["Nintendo / Digital Partner"],
      publishers: [item.shopName],
      releaseDate: item.purchaseDate,
      communityScore: 88,
      criticScore: 89,
      userScore: null,
      platforms: [item.platform],
      categories: [item.shopName, item.platform, item.sourceMethod],
      tags: [item.shopName, item.platform, item.sourceMethod, item.transactionId],
      features: ["Single-Player", "Controller Support"],
      series: ["Nintendo Digital Collection"],
      ageRatings: ["E / E10+ / T"],
      regions: ["World"],
      version: "1.0.0",
      links: [
        {
          name: "Nintendo Account Transactions",
          url: "https://ec.nintendo.com/my/transactions/1"
        },
        {
          name: "My Nintendo Store",
          url: "https://store.nintendo.com"
        }
      ],
      description: `Imported via PlayniteGemiZite Non-Intrusive Nintendo Digital Importer (${item.sourceMethod}).

• Digital Shop: ${item.shopName}
• Console Platform: ${item.platform}
• Transaction / Title ID: ${item.transactionId}
• Acquisition / Price: ${item.pricePaid}
• Date / Era: ${item.purchaseDate}`,
      notes: `${item.shopName} Digital Ownership Record (${item.platform} — ${item.sourceMethod} — ${item.transactionId})`,
      bazziteConfig: {
        runnerType: "EmuDeck",
        protonVersion: "Native-Linux (EmuDeck)",
        winePrefix: "",
        umuGameId: item.titleId || item.transactionId,
        executablePath: emulatorExec,
        launchArgs: item.localRomPath ? `"${item.localRomPath}"` : "",
        gamescope: {
          enabled: true,
          outputWidth: 1920,
          outputHeight: 1080,
          internalWidth: 1920,
          internalHeight: 1080,
          upscaler: "fsr",
          fsrSharpness: 2,
          hdrEnabled: false,
          fpsLimit: 60
        },
        performance: {
          mangohudEnabled: true,
          mangohudPreset: "horizontal",
          gamemodeEnabled: true,
          dxvkAsync: false,
          envVars: "SDL_GAMECONTROLLERCONFIG_FILE=/var/home/bazzite/.config/emudeck/controller.cfg"
        },
        controller: {
          steamInputProfile: "Gamepad with Gyro",
          protonDbTier: "Native",
          deckyTdpLimitWatts: 12
        }
      }
    };
  });
}
const SAMPLE_NINTENDO_EMAIL_BATCH = `From: no-reply@accounts.nintendo.com
Subject: Confirmation of Digital Purchase from Nintendo (Nintendo eShop)
Date: 2025-06-14
Transaction ID: NIN-99482104-SW2
System: Nintendo Switch 2
Purchased Item: Mario Kart World
Total: $69.99

---
From: no-reply@store.nintendo.com
Subject: Your Nintendo Store Digital Order Confirmation
Date: 2024-05-23
Order ID: MNS-88412099
System: Nintendo Switch
Nintendo Store Item: Paper Mario: The Thousand-Year Door
Total: $59.99

---
From: no-reply@accounts.nintendo.com
Subject: Confirmation of Digital Purchase from Nintendo (Nintendo eShop)
Date: 2019-12-20
Transaction ID: NIN-44109821-SW1
System: Nintendo Switch
Purchased Item: Dead Cells
Total: $24.99

---
From: no-reply@accounts.nintendo.com
Subject: Confirmation of Digital Purchase from Nintendo (Nintendo eShop)
Date: 2016-07-15
Transaction ID: NNID-N3DS-774102
System: New Nintendo 3DS / N2DS
Purchased Item: Xenoblade Chronicles 3D
Total: $39.99

---
From: no-reply@nintendo.net
Subject: Nintendo eShop Receipt (Nintendo Network ID)
Date: 2016-03-04
Transaction ID: NNID-3DS-882104
System: Nintendo 3DS / 2DS
Purchased Item: Metroid: Samus Returns
Total: $39.99

---
From: no-reply@nintendo.net
Subject: Nintendo eShop Receipt (Nintendo Network ID)
Date: 2015-05-29
Transaction ID: NNID-WIIU-551920
System: Wii U
Purchased Item: Xenoblade Chronicles X
Total: $59.99

---
From: clubnintendo@nintendo.com
Subject: Club Nintendo Post-Play Survey Reminder (Wii Shop Channel)
Date: 2011-08-19
System: Nintendo Wii (Wii Shop Channel)
Club Nintendo post-play survey for "Cave Story (WiiWare)"

---
From: clubnintendo@nintendo.com
Subject: Club Nintendo Post-Play Survey Reminder (Nintendo DSi Shop)
Date: 2010-11-04
System: Nintendo DSi (Nintendo DSi Shop)
Club Nintendo post-play survey for "Shantae: Risky's Revenge (DSiWare)"`;
const SAMPLE_NINTENDO_HARDWARE_MANIFEST = `# All 7 Nintendo Platforms & 4 Digital Shops Hardware / EmuDeck Manifest
0001000148414445 | Dr. Mario Online Rx (Wii Shop Channel - Nintendo Wii)
000300044B344445 | The Legend of Zelda: Four Swords Anniversary Edition (Nintendo DSi Shop - Nintendo DSi)
0004000000055D00 | Pushmo (Nintendo eShop - Nintendo 3DS / 2DS)
000400000F700100 | EarthBound (SNES Virtual Console - New Nintendo 3DS / N2DS Exclusive)
/var/home/bazzite/Emulation/roms/wiiu/The Legend of Zelda Wind Waker HD [0005000010143500].wua
/var/home/bazzite/Emulation/roms/switch/Metroid Dread [010093801237C000][v0].nsp`;

export { NINTENDO_EMAIL_SEARCH_GUIDES, NINTENDO_BROWSER_CONSOLE_SNIPPET, inferConsoleGeneration, inferNintendoShopName, cleanNintendoTitle, parseNintendoEmailReceipts, parseNintendoWebHistoryOrJsonCsv, parseNintendoHardwareOrSdManifest, convertParsedNintendoToPlayniteGames, SAMPLE_NINTENDO_EMAIL_BATCH, SAMPLE_NINTENDO_HARDWARE_MANIFEST };
