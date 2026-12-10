import React, { useState } from 'react';
import {
  Check,
  ExternalLink,
  FolderSearch,
  Globe,
  KeyRound,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Smartphone,
  Upload,
  X
} from 'lucide-react';
import {
  crossPlatformHttpRequest,
  isNativeAndroidRuntime,
  scanAndroidDeviceApps
} from '../utils/androidNativeBridge';
import {
  fetchRealGameArtworkOnline,
  generateCleanGameCoverDataUri,
  generateCleanGameHeroDataUri
} from '../utils/coverArtResolver';

interface StorefrontConnectModalProps {
  existingGames: any[];
  onImportGames: (games: any[], sourceLabel: string) => void;
  onScanAndroidApps?: () => Promise<void>;
  onScanLinuxHost?: () => Promise<void>;
  onRefreshAllArtwork?: () => Promise<void>;
  onClose: () => void;
}

type StoreTab = 'gog' | 'steam' | 'epic' | 'itch' | 'device';

interface StagedStoreGame {
  id: string;
  title: string;
  library: string;
  platform: string;
  coverImage: string;
  backgroundImage: string;
  icon: string;
  playtimeSeconds?: number;
  releaseDate?: string;
  storeId?: string;
  selected: boolean;
}

const GOG_AUTH_URL =
  'https://auth.gog.com/auth?client_id=46899977096215655&redirect_uri=https%3A%2F%2Fembed.gog.com%2Fon_login_success%3Forigin%3Dclient&response_type=code&layout=client2';
const EPIC_AUTH_URL =
  'https://www.epicgames.com/id/login?redirectUrl=https%3A%2F%2Fwww.epicgames.com%2Fid%2Fapi%2Fredirect%3FclientId%3D34a02cf8f4414e29b15921876da36f9a%26responseType%3Dcode';

export const StorefrontConnectModal: React.FC<StorefrontConnectModalProps> = ({
  existingGames,
  onImportGames,
  onScanAndroidApps,
  onScanLinuxHost,
  onRefreshAllArtwork,
  onClose
}) => {
  const [activeTab, setActiveTab] = useState<StoreTab>('gog');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [stagedGames, setStagedGames] = useState<StagedStoreGame[]>([]);

  // GOG state
  const [gogCodeInput, setGogCodeInput] = useState('');
  const [gogSearchQuery, setGogSearchQuery] = useState('');

  // Steam state
  const [steamProfileInput, setSteamProfileInput] = useState('');
  const [steamApiKeyInput, setSteamApiKeyInput] = useState('');
  const [steamSearchQuery, setSteamSearchQuery] = useState('');

  // Epic state
  const [epicCodeInput, setEpicCodeInput] = useState('');
  const [epicSearchQuery, setEpicSearchQuery] = useState('');

  // itch.io state
  const [itchApiKeyInput, setItchApiKeyInput] = useState('');

  const addStagedCandidates = (candidates: StagedStoreGame[]) => {
    setStagedGames((prev) => {
      const map = new Map<string, StagedStoreGame>();
      prev.forEach((item) => map.set(`${item.library}:${item.title.toLowerCase()}`, item));
      candidates.forEach((item) => {
        const key = `${item.library}:${item.title.toLowerCase()}`;
        if (!map.has(key)) {
          map.set(key, item);
        }
      });
      return Array.from(map.values());
    });
  };

  // ==================== 1. GOG.COM OAUTH & CATALOG ====================
  const handleGogCodeExchange = async () => {
    const raw = gogCodeInput.trim();
    if (!raw) {
      setStatusMsg({
        text: 'Paste the redirect URL or authorization code from the GOG sign-in window first.',
        isError: true
      });
      return;
    }

    let code = raw;
    const match = raw.match(/[?&]code=([^&#\s]+)/i);
    if (match && match[1]) {
      code = decodeURIComponent(match[1]);
    }

    setLoading(true);
    setStatusMsg({ text: 'Exchanging GOG authorization code and scanning your GOG library...' });
    try {
      const tokenUrl = `https://auth.gog.com/token?client_id=46899977096215655&client_secret=9d85c43b1482497dbbce61f6e4aa173a433796eeae2ca8c5f6129f2dc4de46d9&grant_type=authorization_code&code=${encodeURIComponent(
        code
      )}&redirect_uri=${encodeURIComponent('https://embed.gog.com/on_login_success?origin=client')}`;

      const tokenRes = await crossPlatformHttpRequest({ url: tokenUrl, method: 'GET' });
      if (!tokenRes.ok) {
        throw new Error(
          `GOG token exchange returned HTTP ${tokenRes.status}. Make sure the code hasn't expired.`
        );
      }
      const tokenData = JSON.parse(tokenRes.body);
      const accessToken = tokenData.access_token;
      if (!accessToken) {
        throw new Error('No access_token returned from GOG.');
      }

      const ownedRes = await crossPlatformHttpRequest({
        url: 'https://embed.gog.com/user/data/games',
        method: 'GET',
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!ownedRes.ok) {
        throw new Error(`Could not fetch GOG owned game IDs (HTTP ${ownedRes.status}).`);
      }

      const ownedData = JSON.parse(ownedRes.body);
      const gameIds: number[] = Array.isArray(ownedData.owned) ? ownedData.owned : [];
      if (gameIds.length === 0) {
        setStatusMsg({ text: 'Signed into GOG, but no owned game IDs were returned.' });
        setLoading(false);
        return;
      }

      setStatusMsg({
        text: `Found ${gameIds.length} GOG product(s). Fetching titles and official GOG boxart...`
      });

      const batchIds = gameIds.slice(0, 60);
      const discovered: StagedStoreGame[] = [];

      for (const gid of batchIds) {
        try {
          const prodRes = await crossPlatformHttpRequest({
            url: `https://api.gog.com/products/${gid}`,
            method: 'GET'
          });
          if (prodRes.ok && prodRes.body) {
            const prod = JSON.parse(prodRes.body);
            if (prod && prod.title) {
              const rawLogo = prod.images?.logo || prod.images?.icon || '';
              const rawBg = prod.images?.background || '';
              const logoUrl = rawLogo
                ? rawLogo.startsWith('http')
                  ? rawLogo
                  : `https:${rawLogo}`
                : '';
              const bgUrl = rawBg ? (rawBg.startsWith('http') ? rawBg : `https:${rawBg}`) : '';

              discovered.push({
                id: `gog-${gid}`,
                storeId: String(gid),
                title: prod.title,
                library: 'Heroic',
                platform: 'PC / Linux (GOG)',
                coverImage:
                  logoUrl || generateCleanGameCoverDataUri(prod.title, 'GOG.com', 'GOG Galaxy'),
                backgroundImage:
                  bgUrl || generateCleanGameHeroDataUri(prod.title, 'GOG.com'),
                icon: logoUrl || '/assets/applogo.png',
                releaseDate: prod.release_date
                  ? String(prod.release_date).slice(0, 10)
                  : undefined,
                selected: true
              });
            }
          }
        } catch {
          // Continue with remaining IDs
        }
      }

      addStagedCandidates(discovered);
      setStatusMsg({
        text: `Loaded ${discovered.length} game(s) from your GOG account! Review and tap "Import Selected" below.`
      });
    } catch (err: any) {
      setStatusMsg({
        text: `GOG sign-in error: ${err?.message || 'Unable to reach GOG auth server. On web browsers, you can also use the GOG Catalog Search below.'}`,
        isError: true
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGogCatalogSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = gogSearchQuery.trim();
    if (!q) return;

    setLoading(true);
    setStatusMsg({ text: `Searching official GOG.com catalog for "${q}"...` });
    try {
      const url = `https://catalog.gog.com/v1/catalog?limit=12&query=like%3A${encodeURIComponent(
        q
      )}&order=desc%3Ascore&productType=in%3Agame%2Cpack`;
      const res = await crossPlatformHttpRequest({ url, method: 'GET' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = JSON.parse(res.body);
      const products = Array.isArray(data.products) ? data.products : [];
      const found: StagedStoreGame[] = products.map((p: any) => ({
        id: `gog-${p.id}`,
        storeId: String(p.id),
        title: p.title,
        library: 'Heroic',
        platform: 'PC / Linux (GOG)',
        coverImage:
          p.coverVertical ||
          p.coverHorizontal ||
          generateCleanGameCoverDataUri(p.title, 'GOG.com', 'GOG'),
        backgroundImage:
          p.coverHorizontal ||
          p.coverVertical ||
          generateCleanGameHeroDataUri(p.title, 'GOG.com'),
        icon: p.coverHorizontal || '/assets/applogo.png',
        releaseDate: p.releaseDate ? String(p.releaseDate).replace(/\./g, '-') : undefined,
        selected: true
      }));
      addStagedCandidates(found);
      setStatusMsg({
        text:
          found.length > 0
            ? `Added ${found.length} GOG catalog match(es) with official boxart to staging list.`
            : `No GOG matches found for "${q}".`
      });
    } catch (err: any) {
      setStatusMsg({
        text: `GOG search failed: ${err?.message || 'Network error'}`,
        isError: true
      });
    } finally {
      setLoading(false);
    }
  };

  // ==================== 2. STEAM PROFILE & STORE SEARCH ====================
  const handleSteamProfileScan = async () => {
    const rawProfile = steamProfileInput.trim();
    const apiKey = steamApiKeyInput.trim();
    if (!rawProfile) {
      setStatusMsg({
        text: 'Enter your SteamID64 (e.g. 76561198...) or Steam Community profile URL.',
        isError: true
      });
      return;
    }

    setLoading(true);
    setStatusMsg({ text: 'Scanning Steam library and downloading official Steam 600x900 boxart...' });
    try {
      // Extract steamid64 or custom vanity ID
      let steamId64 = '';
      let vanityId = '';
      const idMatch = rawProfile.match(/steamcommunity\.com\/profiles\/(\d+)/i);
      const vanityMatch = rawProfile.match(/steamcommunity\.com\/id\/([^/?#]+)/i);
      if (idMatch) {
        steamId64 = idMatch[1];
      } else if (vanityMatch) {
        vanityId = vanityMatch[1];
      } else if (/^\d{17}$/.test(rawProfile)) {
        steamId64 = rawProfile;
      } else {
        vanityId = rawProfile;
      }

      // Path A: Official Steam Web API if API key is provided
      if (apiKey) {
        if (!steamId64 && vanityId) {
          const resolveRes = await crossPlatformHttpRequest({
            url: `https://api.steampowered.com/ISteamUser/ResolveVanityURL/v1/?key=${encodeURIComponent(
              apiKey
            )}&vanityurl=${encodeURIComponent(vanityId)}`,
            method: 'GET'
          });
          if (resolveRes.ok) {
            const rData = JSON.parse(resolveRes.body);
            if (rData?.response?.steamid) {
              steamId64 = rData.response.steamid;
            }
          }
        }
        if (!steamId64) {
          throw new Error('Could not resolve SteamID64 from your vanity URL.');
        }

        const ownedUrl = `https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/?key=${encodeURIComponent(
          apiKey
        )}&steamid=${encodeURIComponent(
          steamId64
        )}&include_appinfo=1&include_played_free_games=1&format=json`;
        const ownedRes = await crossPlatformHttpRequest({ url: ownedUrl, method: 'GET' });
        if (!ownedRes.ok) {
          throw new Error(`Steam Web API returned HTTP ${ownedRes.status}.`);
        }
        const ownedJson = JSON.parse(ownedRes.body);
        const gamesList: any[] = ownedJson?.response?.games || [];
        if (gamesList.length === 0) {
          throw new Error(
            'Steam returned 0 games. Ensure your Steam Profile -> Privacy Settings -> "Game details" is set to Public.'
          );
        }

        const staged: StagedStoreGame[] = gamesList.map((g) => ({
          id: `steam-${g.appid}`,
          storeId: String(g.appid),
          title: g.name || `Steam App ${g.appid}`,
          library: 'Steam',
          platform: 'PC / Linux (Steam)',
          coverImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${g.appid}/library_600x900.jpg`,
          backgroundImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${g.appid}/library_hero.jpg`,
          icon: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${g.appid}/capsule_231x87.jpg`,
          playtimeSeconds: (g.playtime_forever || 0) * 60,
          selected: true
        }));
        addStagedCandidates(staged);
        setStatusMsg({
          text: `Found ${staged.length} game(s) in your Steam library with official Steam boxart!`
        });
        setLoading(false);
        return;
      }

      // Path B: Public Steam Community XML feed (no API key needed on native Android / desktop proxy)
      const xmlUrl = steamId64
        ? `https://steamcommunity.com/profiles/${steamId64}/games?tab=all&xml=1`
        : `https://steamcommunity.com/id/${encodeURIComponent(vanityId)}/games?tab=all&xml=1`;
      const xmlRes = await crossPlatformHttpRequest({ url: xmlUrl, method: 'GET' });
      if (!xmlRes.ok) {
        throw new Error(`HTTP ${xmlRes.status} fetching Steam Community XML.`);
      }

      const gameBlocks = xmlRes.body.match(/<game>[\s\S]*?<\/game>/gi) || [];
      if (gameBlocks.length === 0) {
        throw new Error(
          'No games found in public Steam XML feed. Check that your Steam Profile -> Game Details privacy is set to Public, or use a Steam Web API Key / Steam Store Search below.'
        );
      }

      const staged: StagedStoreGame[] = [];
      for (const block of gameBlocks) {
        const appIdMatch = block.match(/<appID>(\d+)<\/appID>/i);
        const nameMatch =
          block.match(/<name><!\[CDATA\[([\s\S]*?)\]\]><\/name>/i) ||
          block.match(/<name>([\s\S]*?)<\/name>/i);
        const hoursMatch = block.match(/<hoursOnRecord>([\d.,]+)<\/hoursOnRecord>/i);
        if (appIdMatch && nameMatch) {
          const appId = appIdMatch[1];
          const title = nameMatch[1].trim();
          const hours = hoursMatch ? parseFloat(hoursMatch[1].replace(/,/g, '')) || 0 : 0;
          staged.push({
            id: `steam-${appId}`,
            storeId: appId,
            title,
            library: 'Steam',
            platform: 'PC / Linux (Steam)',
            coverImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`,
            backgroundImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`,
            icon: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/capsule_231x87.jpg`,
            playtimeSeconds: Math.round(hours * 3600),
            selected: true
          });
        }
      }

      addStagedCandidates(staged);
      setStatusMsg({
        text: `Discovered ${staged.length} Steam game(s) from your profile with official Steam boxart!`
      });
    } catch (err: any) {
      setStatusMsg({
        text: `${err?.message || 'Could not scan Steam profile.'} Tip: You can also search and add Steam games directly below.`,
        isError: true
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSteamStoreSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = steamSearchQuery.trim();
    if (!q) return;

    setLoading(true);
    setStatusMsg({ text: `Searching Steam Store catalog for "${q}"...` });
    try {
      const url = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(
        q
      )}&l=english&cc=US`;
      const res = await crossPlatformHttpRequest({ url, method: 'GET' });
      if (res.ok && res.body) {
        const data = JSON.parse(res.body);
        const items: any[] = Array.isArray(data.items) ? data.items : [];
        const staged: StagedStoreGame[] = items.map((item) => ({
          id: `steam-${item.id}`,
          storeId: String(item.id),
          title: item.name,
          library: 'Steam',
          platform: 'PC / Linux (Steam)',
          coverImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${item.id}/library_600x900.jpg`,
          backgroundImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${item.id}/library_hero.jpg`,
          icon:
            item.tiny_image ||
            `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${item.id}/capsule_231x87.jpg`,
          selected: true
        }));
        addStagedCandidates(staged);
        setStatusMsg({
          text:
            staged.length > 0
              ? `Found ${staged.length} Steam title(s) with official 600x900 boxart.`
              : `No Steam matches found for "${q}".`
        });
        setLoading(false);
        return;
      }
      throw new Error('Fallback to catalog search');
    } catch {
      // Fallback to GOG catalog search for title + artwork if browser blocks Steam storesearch CORS
      try {
        const art = await fetchRealGameArtworkOnline(q);
        addStagedCandidates([
          {
            id: `steam-manual-${Date.now()}`,
            title: q,
            library: 'Steam',
            platform: 'PC / Linux (Steam)',
            coverImage: art?.coverImage || generateCleanGameCoverDataUri(q, 'Steam', 'Steam'),
            backgroundImage: art?.backgroundImage || generateCleanGameHeroDataUri(q, 'Steam'),
            icon: art?.icon || '/assets/applogo.png',
            selected: true
          }
        ]);
        setStatusMsg({ text: `Staged "${q}" for Steam import.` });
      } catch {
        setStatusMsg({ text: `Could not search Steam for "${q}".`, isError: true });
      }
    } finally {
      setLoading(false);
    }
  };

  // ==================== 3. EPIC GAMES STORE / HEROIC ====================
  const handleEpicImportOrAuth = async () => {
    const raw = epicCodeInput.trim();
    if (!raw) {
      setStatusMsg({
        text: 'Paste your Epic authorization code or Legendary/Heroic JSON manifest first.',
        isError: true
      });
      return;
    }

    setLoading(true);
    try {
      // Check if user pasted Legendary installed.json / Heroic library JSON or Epic redirect JSON
      if (raw.startsWith('{') || raw.startsWith('[')) {
        const parsed = JSON.parse(raw);
        if (parsed.authorizationCode) {
          await exchangeEpicAuthCode(parsed.authorizationCode);
          return;
        }
        const entries: any[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.library)
          ? parsed.library
          : Object.values(parsed);
        const staged: StagedStoreGame[] = [];
        for (const entry of entries) {
          const title = entry.title || entry.app_title || entry.DisplayName || entry.name;
          if (!title) continue;
          const art = await fetchRealGameArtworkOnline(title);
          staged.push({
            id: `epic-${entry.app_name || entry.AppName || Date.now()}-${staged.length}`,
            title,
            library: 'Epic Games Launcher',
            platform: 'PC / Linux (Epic Games)',
            coverImage:
              entry.art_square ||
              entry.art_cover ||
              art?.coverImage ||
              generateCleanGameCoverDataUri(title, 'Epic Games', 'Epic'),
            backgroundImage:
              entry.art_background ||
              art?.backgroundImage ||
              generateCleanGameHeroDataUri(title, 'Epic Games'),
            icon: entry.art_logo || art?.icon || '/assets/applogo.png',
            selected: true
          });
        }
        addStagedCandidates(staged);
        setStatusMsg({ text: `Parsed ${staged.length} Epic Games title(s) into staging list.` });
      } else {
        await exchangeEpicAuthCode(raw);
      }
    } catch (err: any) {
      setStatusMsg({
        text: `Epic import error: ${err?.message || 'Invalid code or JSON.'}`,
        isError: true
      });
    } finally {
      setLoading(false);
    }
  };

  const exchangeEpicAuthCode = async (authCode: string) => {
    setStatusMsg({ text: 'Authenticating with Epic Games Services...' });
    const res = await crossPlatformHttpRequest({
      url: 'https://account-public-service-prod03.ol.epicgames.com/account/api/oauth/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization:
          'basic MzRhMDJjZjhmNDQxNGUyOWIxNTkyMTg3NmRhMzZmOWE6ZGFhZmJjY2M3Mzc3NDUwMzlkZmZlNTNkOTRmYzc2Y2Y='
      },
      body: `grant_type=authorization_code&code=${encodeURIComponent(authCode)}&token_type=eg1`
    });
    if (!res.ok) {
      throw new Error(`Epic OAuth returned HTTP ${res.status}.`);
    }
    const tokenData = JSON.parse(res.body);
    const accessToken = tokenData.access_token;

    const assetsRes = await crossPlatformHttpRequest({
      url: 'https://launcher-public-service-prod06.ol.epicgames.com/launcher/api/public/assets/Windows?label=Live',
      method: 'GET',
      headers: { Authorization: `bearer ${accessToken}` }
    });
    if (!assetsRes.ok) {
      throw new Error(`Failed to fetch Epic library assets (HTTP ${assetsRes.status}).`);
    }
    const assets: any[] = JSON.parse(assetsRes.body);
    const uniqueCatalogIds = Array.from(
      new Set(
        assets
          .filter((a) => a.namespace && a.namespace !== 'ue')
          .map((a) => `${a.namespace}:${a.catalogItemId}:${a.appName}`)
      )
    ).slice(0, 50);

    const staged: StagedStoreGame[] = [];
    for (const item of uniqueCatalogIds) {
      const [ns, catId, appName] = item.split(':');
      try {
        const infoUrl = `https://catalog-public-service-prod06.ol.epicgames.com/catalog/api/shared/namespace/${ns}/bulk/items?id=${catId}&includeDLCDetails=false&country=US&locale=en`;
        const infoRes = await crossPlatformHttpRequest({
          url: infoUrl,
          method: 'GET',
          headers: { Authorization: `bearer ${accessToken}` }
        });
        if (infoRes.ok && infoRes.body) {
          const infoMap = JSON.parse(infoRes.body);
          const info = infoMap[catId];
          if (info && info.title) {
            const keyImages: any[] = Array.isArray(info.keyImages) ? info.keyImages : [];
            const tall =
              keyImages.find((img) => img.type === 'DieselGameBoxTall')?.url ||
              keyImages.find((img) => img.type === 'Thumbnail')?.url;
            const wide =
              keyImages.find((img) => img.type === 'DieselGameBox')?.url ||
              keyImages[0]?.url;
            staged.push({
              id: `epic-${appName}`,
              storeId: appName,
              title: info.title,
              library: 'Epic Games Launcher',
              platform: 'PC / Linux (Epic Games)',
              coverImage:
                tall ||
                wide ||
                generateCleanGameCoverDataUri(info.title, 'Epic Games', 'Epic'),
              backgroundImage:
                wide ||
                tall ||
                generateCleanGameHeroDataUri(info.title, 'Epic Games'),
              icon: tall || wide || '/assets/applogo.png',
              selected: true
            });
          }
        }
      } catch {
        // Continue
      }
    }

    addStagedCandidates(staged);
    setStatusMsg({
      text: `Loaded ${staged.length} game(s) from your Epic Games account with official boxart!`
    });
  };

  const handleEpicSearchAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = epicSearchQuery.trim();
    if (!q) return;
    setLoading(true);
    try {
      const art = await fetchRealGameArtworkOnline(q);
      addStagedCandidates([
        {
          id: `epic-search-${Date.now()}`,
          title: q,
          library: 'Epic Games Launcher',
          platform: 'PC / Linux (Epic Games)',
          coverImage:
            art?.coverImage || generateCleanGameCoverDataUri(q, 'Epic Games', 'Epic Games'),
          backgroundImage:
            art?.backgroundImage || generateCleanGameHeroDataUri(q, 'Epic Games'),
          icon: art?.icon || '/assets/applogo.png',
          selected: true
        }
      ]);
      setEpicSearchQuery('');
      setStatusMsg({ text: `Added "${q}" with official boxart to staging list.` });
    } finally {
      setLoading(false);
    }
  };

  // ==================== 4. ITCH.IO API KEY SCAN ====================
  const handleItchScan = async () => {
    const key = itchApiKeyInput.trim();
    if (!key) {
      setStatusMsg({ text: 'Enter your itch.io API Key first.', isError: true });
      return;
    }
    setLoading(true);
    setStatusMsg({ text: 'Scanning owned itch.io library keys...' });
    try {
      const res = await crossPlatformHttpRequest({
        url: 'https://itch.io/api/1/key/me/owned-keys',
        method: 'GET',
        headers: { Authorization: `Bearer ${key}` }
      });
      if (!res.ok) {
        throw new Error(`itch.io API returned HTTP ${res.status}`);
      }
      const data = JSON.parse(res.body);
      const keysList: any[] = Array.isArray(data.owned_keys) ? data.owned_keys : [];
      const staged: StagedStoreGame[] = keysList
        .filter((k) => k.game && k.game.title)
        .map((k) => ({
          id: `itch-${k.game.id}`,
          storeId: String(k.game.id),
          title: k.game.title,
          library: 'itch.io',
          platform: 'PC / Linux / Android (itch.io)',
          coverImage:
            k.game.cover_url ||
            k.game.still_cover_url ||
            generateCleanGameCoverDataUri(k.game.title, 'itch.io', 'itch.io'),
          backgroundImage:
            k.game.cover_url || generateCleanGameHeroDataUri(k.game.title, 'itch.io'),
          icon: k.game.cover_url || '/assets/applogo.png',
          releaseDate: k.game.published_at ? String(k.game.published_at).slice(0, 10) : undefined,
          selected: true
        }));
      addStagedCandidates(staged);
      setStatusMsg({
        text: `Loaded ${staged.length} game(s) from your itch.io account!`
      });
    } catch (err: any) {
      setStatusMsg({
        text: `itch.io scan error: ${err?.message || 'Could not reach itch.io API.'}`,
        isError: true
      });
    } finally {
      setLoading(false);
    }
  };

  // ==================== 5. FILE UPLOAD (JSON / CSV / MANIFEST) ====================
  const handleManifestFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    defaultLibrary: string
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    try {
      const text = await file.text();
      if (text.trim().startsWith('{') || text.trim().startsWith('[')) {
        const parsed = JSON.parse(text);
        const list: any[] = Array.isArray(parsed)
          ? parsed
          : Array.isArray(parsed.games)
          ? parsed.games
          : Array.isArray(parsed.owned)
          ? parsed.owned
          : Object.values(parsed);
        const staged: StagedStoreGame[] = [];
        for (const item of list.slice(0, 100)) {
          const title =
            typeof item === 'string'
              ? item
              : item.title || item.name || item.app_title || item.DisplayName;
          if (!title) continue;
          const art = await fetchRealGameArtworkOnline(title);
          staged.push({
            id: `${defaultLibrary.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${staged.length}`,
            title: String(title),
            library: defaultLibrary,
            platform: `PC / Linux (${defaultLibrary})`,
            coverImage:
              item.coverImage ||
              item.cover ||
              art?.coverImage ||
              generateCleanGameCoverDataUri(String(title), defaultLibrary, defaultLibrary),
            backgroundImage:
              item.backgroundImage ||
              art?.backgroundImage ||
              generateCleanGameHeroDataUri(String(title), defaultLibrary),
            icon: item.icon || art?.icon || '/assets/applogo.png',
            selected: true
          });
        }
        addStagedCandidates(staged);
        setStatusMsg({
          text: `Staged ${staged.length} title(s) from ${file.name} with boxart!`
        });
      } else {
        // Plain text or CSV lines
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.split(',')[0].trim().replace(/^"|"$/g, ''))
          .filter((l) => l.length > 1 && !/^title$/i.test(l));
        const staged: StagedStoreGame[] = [];
        for (const title of lines.slice(0, 60)) {
          const art = await fetchRealGameArtworkOnline(title);
          staged.push({
            id: `${defaultLibrary.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}-${staged.length}`,
            title,
            library: defaultLibrary,
            platform: `PC / Linux (${defaultLibrary})`,
            coverImage:
              art?.coverImage || generateCleanGameCoverDataUri(title, defaultLibrary, defaultLibrary),
            backgroundImage:
              art?.backgroundImage || generateCleanGameHeroDataUri(title, defaultLibrary),
            icon: art?.icon || '/assets/applogo.png',
            selected: true
          });
        }
        addStagedCandidates(staged);
        setStatusMsg({
          text: `Staged ${staged.length} title(s) from ${file.name}.`
        });
      }
    } catch (err: any) {
      setStatusMsg({
        text: `Failed to parse file: ${err?.message || 'Invalid format'}`,
        isError: true
      });
    } finally {
      setLoading(false);
      e.target.value = '';
    }
  };

  // ==================== COMMIT STAGED GAMES ====================
  const handleCommitImport = () => {
    const selected = stagedGames.filter((g) => g.selected);
    if (selected.length === 0) return;

    const nowIso = new Date().toISOString();
    const today = nowIso.split('T')[0];

    const converted = selected.map((item, idx) => ({
      id: `${item.id}-${Date.now()}-${idx}`,
      name: item.title,
      canonicalTitle: item.title,
      coverImage: item.coverImage,
      backgroundImage: item.backgroundImage,
      icon: item.icon || '/assets/applogo.png',
      isInstalled: false,
      favorite: false,
      hidden: false,
      playtime: item.playtimeSeconds || 0,
      playCount: item.playtimeSeconds ? 1 : 0,
      lastActivity: item.playtimeSeconds ? today : null,
      added: today,
      lastModifiedAt: nowIso,
      releaseDate: item.releaseDate || today,
      completionStatus: item.playtimeSeconds ? 'Played' : 'Not Played',
      library: item.library,
      source: `${item.library} Account Sync`,
      platforms: [item.platform],
      genres: [item.library],
      developers: [item.library],
      publishers: [item.library],
      categories: [item.library],
      tags: [item.library, 'Storefront Synced'],
      features: ['Cloud Synced'],
      series: [],
      ageRatings: [],
      regions: ['Global'],
      version: '1.0',
      installDirectory: '',
      installSizeBytes: 0,
      communityScore: null,
      criticScore: null,
      userScore: null,
      description: `<p>Synchronized from your <strong>${item.library}</strong> library${
        item.storeId ? ` (Store ID: <code>${item.storeId}</code>)` : ''
      }.</p>`,
      notes: '',
      links: [],
      bazziteConfig: {
        runnerType: item.library === 'Steam' ? 'GE-Proton' : 'UMU-Launcher',
        protonVersion: 'GE-Proton9-25',
        winePrefix: '',
        umuGameId: item.storeId ? `umu-${item.storeId}` : '',
        executablePath: '',
        launchArgs: '',
        gamescope: {
          enabled: false,
          internalWidth: 1920,
          internalHeight: 1080,
          outputWidth: 1920,
          outputHeight: 1080,
          upscaler: 'fsr',
          fsrSharpness: 2,
          hdrEnabled: false,
          fpsLimit: null
        },
        performance: {
          mangohudEnabled: false,
          mangohudPreset: 'horizontal',
          gamemodeEnabled: true,
          dxvkAsync: false,
          envVars: ''
        },
        controller: {
          steamInputProfile: 'Gamepad Standard',
          deckyTdpLimitWatts: null,
          protonDbTier: 'Gold'
        }
      }
    }));

    onImportGames(converted, 'Storefront Account Sync');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4 pt-safe pb-safe overflow-y-auto">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col border border-[#3e6184] bg-[#141b2d] text-[#f1f5f9] shadow-2xl rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#2C3A67] bg-[#0b0f1a] px-4 py-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Globe className="h-5 w-5 text-[#38bdf8] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold truncate">
                Connect &amp; Scan Storefront Libraries
              </h2>
              <p className="text-[11px] text-[#94a3b8] truncate">
                Sign into GOG, Steam, Epic Games, or itch.io, or scan installed device games
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#94a3b8] hover:bg-white/10 hover:text-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Storefront Tabs */}
        <div className="flex flex-wrap gap-1.5 border-b border-[#2C3A67] bg-[#0f172a] px-3 py-2 shrink-0">
          {(
            [
              { id: 'gog', label: 'GOG.com' },
              { id: 'steam', label: 'Steam' },
              { id: 'epic', label: 'Epic Games / Heroic' },
              { id: 'itch', label: 'itch.io' },
              { id: 'device', label: 'Local Device & Boxart' }
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => {
                setActiveTab(t.id);
                setStatusMsg(null);
              }}
              className={`rounded-lg px-3 py-2 text-xs font-bold transition-colors ${
                activeTab === t.id
                  ? 'bg-[#38bdf8] text-[#082f49]'
                  : 'bg-[#1c253b] text-[#94a3b8] hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {statusMsg && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium ${
                statusMsg.isError
                  ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  : 'border-sky-500/40 bg-sky-500/10 text-sky-200'
              }`}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" />}
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* TAB 1: GOG.COM */}
          {activeTab === 'gog' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#38bdf8]">
                  Option 1: Sign into Your GOG.com Account
                </h3>
                <ol className="list-decimal list-inside space-y-1.5 text-[#94a3b8] leading-relaxed">
                  <li>
                    Tap <strong className="text-white">Open GOG Sign-In Page</strong> below and log
                    into your GOG account.
                  </li>
                  <li>
                    Once redirected to the blank{' '}
                    <code className="text-[#38bdf8]">on_login_success?origin=client&amp;code=...</code>{' '}
                    page, copy that full URL from your browser address bar.
                  </li>
                  <li>Paste the URL or code below and tap <strong className="text-white">Scan My GOG Library</strong>.</li>
                </ol>
                <a
                  href={GOG_AUTH_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#25314d] border border-[#38bdf8]/50 px-3.5 py-2.5 text-xs font-bold text-[#38bdf8] hover:bg-[#2C3A67]"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open Official GOG Sign-In Page</span>
                </a>
                <input
                  type="text"
                  value={gogCodeInput}
                  onChange={(e) => setGogCodeInput(e.target.value)}
                  placeholder="Paste https://embed.gog.com/on_login_success?... or code here"
                  className="w-full rounded-lg border border-[#3e6184] bg-[#141b2d] px-3 py-2.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                />
                <button
                  onClick={handleGogCodeExchange}
                  disabled={loading}
                  className="w-full rounded-lg bg-[#38bdf8] px-4 py-2.5 text-xs font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Scan My GOG Library
                </button>
              </div>

              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-emerald-400">
                  Option 2: Live GOG Catalog Search &amp; File Import
                </h3>
                <p className="text-[#94a3b8] leading-relaxed">
                  Search any GOG game title directly from the official GOG catalog (with official
                  vertical boxart) or upload a GOG export file:
                </p>
                <form onSubmit={handleGogCatalogSearch} className="flex gap-2">
                  <input
                    type="text"
                    value={gogSearchQuery}
                    onChange={(e) => setGogSearchQuery(e.target.value)}
                    placeholder="Search GOG titles (e.g. Baldur's Gate, Fallout, Diablo)..."
                    className="flex-1 rounded-lg border border-[#3e6184] bg-[#141b2d] px-3 py-2 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-[#25314d] border border-[#38bdf8]/50 px-3.5 py-2 text-xs font-bold text-[#38bdf8] hover:bg-[#2C3A67]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#38bdf8]/60 bg-[#141b2d] px-3 py-3 text-xs font-semibold text-[#38bdf8] hover:bg-[#1c253b]">
                  <Upload className="h-4 w-4" />
                  <span>Upload GOG Library JSON / CSV File</span>
                  <input
                    type="file"
                    accept=".json,.csv,.txt"
                    onChange={(e) => handleManifestFileUpload(e, 'Heroic')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 2: STEAM */}
          {activeTab === 'steam' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#38bdf8]">
                  Option 1: Scan Your Steam Profile / SteamID64
                </h3>
                <p className="text-[#94a3b8] leading-relaxed">
                  Enter your Steam Profile URL, Custom Vanity ID, or 17-digit SteamID64 to scan all
                  owned games and official Steam 600x900 boxart.
                </p>
                <input
                  type="text"
                  value={steamProfileInput}
                  onChange={(e) => setSteamProfileInput(e.target.value)}
                  placeholder="Steam Profile URL, Vanity ID, or SteamID64 (76561198...)"
                  className="w-full rounded-lg border border-[#3e6184] bg-[#141b2d] px-3 py-2.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                />
                <input
                  type="password"
                  value={steamApiKeyInput}
                  onChange={(e) => setSteamApiKeyInput(e.target.value)}
                  placeholder="Optional: Steam Web API Key (from steamcommunity.com/dev/apikey)"
                  className="w-full rounded-lg border border-[#3e6184] bg-[#141b2d] px-3 py-2.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                />
                <button
                  onClick={handleSteamProfileScan}
                  disabled={loading}
                  className="w-full rounded-lg bg-[#38bdf8] px-4 py-2.5 text-xs font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Scan My Steam Library
                </button>
              </div>

              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-emerald-400">
                  Option 2: Live Steam Store Search &amp; File Import
                </h3>
                <p className="text-[#94a3b8] leading-relaxed">
                  Search any Steam title to stage it with official Steam CDN 600x900 vertical boxart
                  and hero art:
                </p>
                <form onSubmit={handleSteamStoreSearch} className="flex gap-2">
                  <input
                    type="text"
                    value={steamSearchQuery}
                    onChange={(e) => setSteamSearchQuery(e.target.value)}
                    placeholder="Search Steam games (e.g. Hades, Elden Ring, Helldivers 2)..."
                    className="flex-1 rounded-lg border border-[#3e6184] bg-[#141b2d] px-3 py-2 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-[#25314d] border border-[#38bdf8]/50 px-3.5 py-2 text-xs font-bold text-[#38bdf8] hover:bg-[#2C3A67]"
                  >
                    <Search className="h-4 w-4" />
                  </button>
                </form>

                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#38bdf8]/60 bg-[#141b2d] px-3 py-3 text-xs font-semibold text-[#38bdf8] hover:bg-[#1c253b]">
                  <Upload className="h-4 w-4" />
                  <span>Upload Steam JSON / CSV List</span>
                  <input
                    type="file"
                    accept=".json,.csv,.txt"
                    onChange={(e) => handleManifestFileUpload(e, 'Steam')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 3: EPIC GAMES / HEROIC */}
          {activeTab === 'epic' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#38bdf8]">
                  Option 1: Sign into Epic Games Store
                </h3>
                <ol className="list-decimal list-inside space-y-1.5 text-[#94a3b8] leading-relaxed">
                  <li>
                    Tap <strong className="text-white">Open Epic Games Login</strong> below and sign
                    into your Epic account.
                  </li>
                  <li>
                    Copy the <code className="text-[#38bdf8]">authorizationCode</code> value (or the
                    entire JSON snippet) displayed by Epic and paste it below.
                  </li>
                </ol>
                <a
                  href={EPIC_AUTH_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#25314d] border border-[#38bdf8]/50 px-3.5 py-2.5 text-xs font-bold text-[#38bdf8] hover:bg-[#2C3A67]"
                >
                  <ExternalLink className="h-4 w-4" />
                  <span>Open Epic Games Login Page</span>
                </a>
                <textarea
                  rows={3}
                  value={epicCodeInput}
                  onChange={(e) => setEpicCodeInput(e.target.value)}
                  placeholder="Paste Epic authorizationCode or Heroic/Legendary installed.json..."
                  className="w-full rounded-lg border border-[#3e6184] bg-[#141b2d] p-2.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                />
                <button
                  onClick={handleEpicImportOrAuth}
                  disabled={loading}
                  className="w-full rounded-lg bg-[#38bdf8] px-4 py-2.5 text-xs font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Scan Epic Games Library
                </button>
              </div>

              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-emerald-400">
                  Option 2: Add Epic Title or Upload Manifest
                </h3>
                <form onSubmit={handleEpicSearchAdd} className="flex gap-2">
                  <input
                    type="text"
                    value={epicSearchQuery}
                    onChange={(e) => setEpicSearchQuery(e.target.value)}
                    placeholder="Enter Epic game title to fetch boxart & stage..."
                    className="flex-1 rounded-lg border border-[#3e6184] bg-[#141b2d] px-3 py-2 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-[#25314d] border border-[#38bdf8]/50 px-3.5 py-2 text-xs font-bold text-[#38bdf8] hover:bg-[#2C3A67]"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </form>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#38bdf8]/60 bg-[#141b2d] px-3 py-3 text-xs font-semibold text-[#38bdf8] hover:bg-[#1c253b]">
                  <Upload className="h-4 w-4" />
                  <span>Upload Heroic / Legendary / Epic JSON</span>
                  <input
                    type="file"
                    accept=".json,.dat,.csv,.txt"
                    onChange={(e) => handleManifestFileUpload(e, 'Epic Games Launcher')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 4: ITCH.IO */}
          {activeTab === 'itch' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#38bdf8]">
                  Connect Your itch.io Library via API Key
                </h3>
                <p className="text-[#94a3b8] leading-relaxed">
                  Generate a read-only API key from your itch.io account settings to fetch all owned
                  itch.io games and cover art:
                </p>
                <a
                  href="https://itch.io/user/settings/api-keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#25314d] border border-[#38bdf8]/50 px-3.5 py-2 text-xs font-bold text-[#38bdf8] hover:bg-[#2C3A67]"
                >
                  <KeyRound className="h-4 w-4" />
                  <span>Open itch.io API Keys Page</span>
                </a>
                <input
                  type="password"
                  value={itchApiKeyInput}
                  onChange={(e) => setItchApiKeyInput(e.target.value)}
                  placeholder="Paste itch.io API Key..."
                  className="w-full rounded-lg border border-[#3e6184] bg-[#141b2d] px-3 py-2.5 text-xs text-white focus:border-[#38bdf8] focus:outline-none"
                />
                <button
                  onClick={handleItchScan}
                  disabled={loading}
                  className="w-full rounded-lg bg-[#38bdf8] px-4 py-2.5 text-xs font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50"
                >
                  Scan My itch.io Library
                </button>
              </div>

              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-emerald-400">
                  Upload itch.io Library Export
                </h3>
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-[#38bdf8]/60 bg-[#141b2d] px-3 py-3 text-xs font-semibold text-[#38bdf8] hover:bg-[#1c253b]">
                  <Upload className="h-4 w-4" />
                  <span>Upload itch.io JSON / CSV File</span>
                  <input
                    type="file"
                    accept=".json,.csv,.txt"
                    onChange={(e) => handleManifestFileUpload(e, 'itch.io')}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          )}

          {/* TAB 5: LOCAL DEVICE & BOXART */}
          {activeTab === 'device' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-[#38bdf8] flex items-center gap-2">
                  <Smartphone className="h-4 w-4" />
                  <span>Installed Android Games &amp; Linux Launchers</span>
                </h3>
                <p className="text-[#94a3b8] leading-relaxed">
                  Scan installed Android games and emulators directly from Android PackageManager
                  (extracting each app&apos;s real icon and looking up official cover art), or scan
                  local Linux/Bazzite Steam, Heroic, Lutris, and Flatpak directories.
                </p>
                {onScanAndroidApps && (
                  <button
                    onClick={async () => {
                      setLoading(true);
                      setStatusMsg({
                        text: 'Scanning installed Android games & extracting app icons...'
                      });
                      await onScanAndroidApps();
                      setLoading(false);
                      setStatusMsg({
                        text: 'Finished scanning installed Android games and resolving boxart!'
                      });
                    }}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#38bdf8] px-4 py-2.5 text-xs font-bold text-[#082f49] hover:bg-[#7dd3fc]"
                  >
                    <Smartphone className="h-4 w-4" />
                    <span>Scan Installed Android Games &amp; Emulators</span>
                  </button>
                )}
                {onScanLinuxHost && (
                  <button
                    onClick={async () => {
                      setLoading(true);
                      setStatusMsg({
                        text: 'Scanning local Linux / Bazzite launchers...'
                      });
                      await onScanLinuxHost();
                      setLoading(false);
                      setStatusMsg({
                        text: 'Completed local Linux / Bazzite host library scan.'
                      });
                    }}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-[#25314d] border border-[#38bdf8]/50 px-4 py-2.5 text-xs font-bold text-[#38bdf8] hover:bg-[#2C3A67]"
                  >
                    <FolderSearch className="h-4 w-4" />
                    <span>Scan Local Linux / Bazzite Host Directories</span>
                  </button>
                )}
              </div>

              <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
                <h3 className="text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <RefreshCw className="h-4 w-4" />
                  <span>Repair &amp; Fetch Real Boxart for Library ({existingGames.length})</span>
                </h3>
                <p className="text-[#94a3b8] leading-relaxed">
                  Automatically replace any missing or placeholder cover art across your existing
                  library by querying official storefront artwork APIs and generating clean per-game
                  covers with each app&apos;s real icon.
                </p>
                {onRefreshAllArtwork && (
                  <button
                    onClick={async () => {
                      setLoading(true);
                      setStatusMsg({
                        text: 'Refreshing cover art & icons for all games in your library...'
                      });
                      await onRefreshAllArtwork();
                      setLoading(false);
                      setStatusMsg({
                        text: 'Updated cover art across your library!'
                      });
                    }}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Fetch &amp; Repair All Library Boxart Now</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* STAGED GAMES PREVIEW */}
          <div className="rounded-xl border border-[#2C3A67] bg-[#0b0f1a] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                Staged Storefront Games Ready to Import (
                {stagedGames.filter((g) => g.selected).length} / {stagedGames.length})
              </h3>
              {stagedGames.length > 0 && (
                <button
                  onClick={() => setStagedGames([])}
                  className="text-xs text-rose-400 hover:underline"
                >
                  Clear List
                </button>
              )}
            </div>

            {stagedGames.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#2C3A67] py-6 text-center text-[#94a3b8]">
                Connect a storefront account or search/upload your library above to preview games
                and boxart here before importing.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-64 overflow-y-auto pr-1">
                {stagedGames.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      setStagedGames((prev) =>
                        prev.map((x) => (x.id === item.id ? { ...x, selected: !x.selected } : x))
                      )
                    }
                    className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-all ${
                      item.selected
                        ? 'border-[#38bdf8] bg-[#141b2d]'
                        : 'border-white/10 bg-[#141b2d]/40 opacity-50'
                    }`}
                  >
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = generateCleanGameCoverDataUri(
                          item.title,
                          item.library,
                          item.platform
                        );
                      }}
                      className="h-14 w-10 rounded object-cover shrink-0 bg-[#0b0f1a]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-white truncate text-xs">{item.title}</div>
                      <div className="text-[10px] text-[#38bdf8] truncate">{item.library}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#2C3A67] bg-[#0b0f1a] px-4 py-3 shrink-0">
          <button
            onClick={onClose}
            className="rounded-lg border border-[#3e6184] px-4 py-2 text-xs font-semibold text-[#94a3b8] hover:text-white"
          >
            Close
          </button>
          <button
            onClick={handleCommitImport}
            disabled={stagedGames.filter((g) => g.selected).length === 0}
            className="flex items-center gap-1.5 rounded-lg bg-[#38bdf8] px-5 py-2 text-xs font-bold text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-40"
          >
            <Check className="h-4 w-4" />
            <span>
              Import Selected ({stagedGames.filter((g) => g.selected).length})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
