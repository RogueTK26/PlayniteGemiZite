import { crossPlatformHttpRequest } from './androidNativeBridge';

const LEGACY_WRONG_ART_PATTERNS = [
  '/assets/DesignCover.jpg',
  '/assets/DesignBackground.jpg',
  '/assets/DesignIcon.png',
  '/assets/images/cover_',
  '/src/assets/images/cover_'
];

export function isLegacyWrongBoxartUrl(url?: string | null): boolean {
  if (!url) return true;
  const trimmed = url.trim();
  if (!trimmed) return true;
  return LEGACY_WRONG_ART_PATTERNS.some((pattern) => trimmed.includes(pattern));
}

function escapeXml(text: string): string {
  return (text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function hashTitleToPalette(title: string): { bg1: string; bg2: string; accent: string } {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) | 0;
  }
  const palettes = [
    { bg1: '#0f172a', bg2: '#1e3a5f', accent: '#38bdf8' },
    { bg1: '#111827', bg2: '#1f2937', accent: '#60a5fa' },
    { bg1: '#141b2d', bg2: '#25314d', accent: '#55cdff' },
    { bg1: '#0d1520', bg2: '#1b2e4b', accent: '#34d399' },
    { bg1: '#18181b', bg2: '#27272a', accent: '#a78bfa' },
    { bg1: '#171923', bg2: '#2d3748', accent: '#f472b6' }
  ];
  return palettes[Math.abs(hash) % palettes.length];
}

function wrapTitleLines(title: string, maxCharsPerLine = 18, maxLines = 4): string[] {
  const words = (title || 'Untitled Game').trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxCharsPerLine) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxCharsPerLine ? `${word.slice(0, maxCharsPerLine - 1)}…` : word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines.length > 0 ? lines : ['Game'];
}

export function generateCleanGameCoverDataUri(
  title: string,
  library = 'Library',
  platform = '',
  iconDataUrl?: string
): string {
  const safeTitle = title || 'Game';
  const pal = hashTitleToPalette(safeTitle);
  const lines = wrapTitleLines(safeTitle, 17, 4);
  const badgeText = escapeXml((library || platform || 'Game').toUpperCase().slice(0, 22));
  const subText = escapeXml((platform && platform !== library ? platform : '').slice(0, 26));

  const hasEmbeddedIcon = Boolean(
    iconDataUrl && (iconDataUrl.startsWith('data:image/') || iconDataUrl.startsWith('http'))
  );

  const textStartY = hasEmbeddedIcon ? 480 : 340;
  const lineElements = lines
    .map((line, idx) => {
      const y = textStartY + idx * 46;
      return `<text x="300" y="${y}" text-anchor="middle" fill="#f8fafc" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="34">${escapeXml(line)}</text>`;
    })
    .join('');

  const iconMarkup = hasEmbeddedIcon
    ? `<rect x="204" y="210" width="192" height="192" rx="42" fill="#0b0f1a" fill-opacity="0.55" stroke="${pal.accent}" stroke-opacity="0.45" stroke-width="3"/>
       <image href="${escapeXml(iconDataUrl!)}" x="216" y="222" width="168" height="168" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle cx="300" cy="230" r="56" fill="${pal.accent}" fill-opacity="0.14" stroke="${pal.accent}" stroke-opacity="0.4" stroke-width="2"/>
       <text x="300" y="246" text-anchor="middle" fill="${pal.accent}" font-family="system-ui, -apple-system, sans-serif" font-weight="800" font-size="44">${escapeXml(
         safeTitle.trim().slice(0, 2).toUpperCase()
       )}</text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900" width="600" height="900">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pal.bg1}"/>
        <stop offset="100%" stop-color="${pal.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="600" height="900" fill="url(#bg)"/>
    <rect x="24" y="24" width="552" height="852" rx="24" fill="none" stroke="${pal.accent}" stroke-opacity="0.25" stroke-width="2"/>
    <rect x="170" y="72" width="260" height="44" rx="22" fill="#0b0f1a" fill-opacity="0.65" stroke="${pal.accent}" stroke-opacity="0.45" stroke-width="1.5"/>
    <text x="300" y="100" text-anchor="middle" fill="${pal.accent}" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="18" letter-spacing="1.5">${badgeText}</text>
    ${iconMarkup}
    ${lineElements}
    ${
      subText
        ? `<text x="300" y="815" text-anchor="middle" fill="#94a3b8" font-family="system-ui, -apple-system, sans-serif" font-weight="600" font-size="20">${subText}</text>`
        : ''
    }
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateCleanGameHeroDataUri(title: string, library = 'Library'): string {
  const safeTitle = title || 'Game';
  const pal = hashTitleToPalette(safeTitle);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 540" width="1280" height="540">
    <defs>
      <linearGradient id="hbg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${pal.bg1}"/>
        <stop offset="100%" stop-color="${pal.bg2}"/>
      </linearGradient>
    </defs>
    <rect width="1280" height="540" fill="url(#hbg)"/>
    <circle cx="1060" cy="140" r="260" fill="${pal.accent}" fill-opacity="0.07"/>
    <text x="72" y="430" fill="#f8fafc" fill-opacity="0.14" font-family="system-ui, -apple-system, sans-serif" font-weight="900" font-size="76">${escapeXml(
      safeTitle.slice(0, 28)
    )}</text>
    <text x="74" y="472" fill="${pal.accent}" fill-opacity="0.28" font-family="system-ui, -apple-system, sans-serif" font-weight="700" font-size="24" letter-spacing="2">${escapeXml(
      library.toUpperCase()
    )}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function sanitizeGameArtwork<T extends {
  name: string;
  library?: string;
  platforms?: string[];
  coverImage?: string;
  backgroundImage?: string;
  icon?: string;
}>(game: T): T {
  const platform = (game.platforms && game.platforms[0]) || '';
  const cleanIcon =
    game.icon && !isLegacyWrongBoxartUrl(game.icon) ? game.icon : '/assets/applogo.png';
  const cleanCover =
    game.coverImage && !isLegacyWrongBoxartUrl(game.coverImage)
      ? game.coverImage
      : generateCleanGameCoverDataUri(
          game.name,
          game.library || 'Library',
          platform,
          cleanIcon !== '/assets/applogo.png' ? cleanIcon : undefined
        );
  const cleanBg =
    game.backgroundImage && !isLegacyWrongBoxartUrl(game.backgroundImage)
      ? game.backgroundImage
      : generateCleanGameHeroDataUri(game.name, game.library || 'Library');

  return {
    ...game,
    coverImage: cleanCover,
    backgroundImage: cleanBg,
    icon: cleanIcon
  };
}

export async function fetchRealGameArtworkOnline(
  title: string,
  options?: { isAndroid?: boolean; steamAppId?: string | number }
): Promise<{ coverImage?: string; backgroundImage?: string; icon?: string } | null> {
  const cleanTitle = (title || '')
    .replace(/\(.*?\)/g, '')
    .replace(/\[.*?\]/g, '')
    .trim();
  if (!cleanTitle) return null;

  // 1. Direct Steam AppID if known
  if (options?.steamAppId) {
    const appId = String(options.steamAppId).trim();
    return {
      coverImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`,
      backgroundImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`,
      icon: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/capsule_231x87.jpg`
    };
  }

  // 2. For Android / Mobile games, check iTunes / Mobile App Store high-res artwork API (CORS-enabled JSON)
  if (options?.isAndroid) {
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
        cleanTitle
      )}&entity=software&limit=3`;
      const res = await crossPlatformHttpRequest({ url, method: 'GET' });
      if (res.ok && res.body) {
        const data = JSON.parse(res.body);
        const match = Array.isArray(data.results) ? data.results[0] : null;
        if (match && match.artworkUrl512) {
          const hiResIcon = String(match.artworkUrl512);
          const screenshot =
            Array.isArray(match.screenshotUrls) && match.screenshotUrls[0]
              ? String(match.screenshotUrls[0])
              : hiResIcon;
          return {
            coverImage: generateCleanGameCoverDataUri(title, 'Android', 'Android', hiResIcon),
            backgroundImage: screenshot,
            icon: hiResIcon
          };
        }
      }
    } catch {
      // Ignore network errors and try next source
    }
  }

  // 3. Try GOG public catalog API (CORS-friendly & native HTTP)
  try {
    const gogUrl = `https://catalog.gog.com/v1/catalog?limit=3&query=like%3A${encodeURIComponent(
      cleanTitle
    )}&order=desc%3Ascore&productType=in%3Agame%2Cpack`;
    const res = await crossPlatformHttpRequest({ url: gogUrl, method: 'GET' });
    if (res.ok && res.body) {
      const data = JSON.parse(res.body);
      const prod = Array.isArray(data.products) ? data.products[0] : null;
      if (prod && (prod.coverVertical || prod.coverHorizontal)) {
        return {
          coverImage: prod.coverVertical || prod.coverHorizontal,
          backgroundImage: prod.coverHorizontal || prod.coverVertical,
          icon: prod.coverHorizontal || prod.coverVertical
        };
      }
    }
  } catch {
    // Ignore and try Steam store search
  }

  // 4. Try Steam Store Search API
  try {
    const steamUrl = `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(
      cleanTitle
    )}&l=english&cc=US`;
    const res = await crossPlatformHttpRequest({ url: steamUrl, method: 'GET' });
    if (res.ok && res.body) {
      const data = JSON.parse(res.body);
      const item = Array.isArray(data.items) ? data.items[0] : null;
      if (item && item.id) {
        const appId = item.id;
        return {
          coverImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_600x900.jpg`,
          backgroundImage: `https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`,
          icon: item.tiny_image || `/assets/applogo.png`
        };
      }
    }
  } catch {
    // Offline or blocked by CORS
  }

  return null;
}
