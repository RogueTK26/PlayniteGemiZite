import { crossPlatformHttpRequest } from './androidNativeBridge';

const DEFAULT_SYNC_POLICY = {
  triggerMode: "prompt",
  intervalMinutes: 60,
  defaultDirection: "bidirectional",
  scopeMode: "all",
  allowedPlatforms: [],
  allowedProviders: [],
  pinnedGameIds: [],
  featureFilters: {
    favoritesOnly: false,
    withPlaytimeOnly: false,
    installedOnly: false,
    completionStatuses: [],
    withAchievementsOnly: false,
    withHltbOnly: false
  },
  includeSettings: {
    addons: true,
    emulators: true,
    themesAndAppearance: true
  },
  deviceLabel: "PlayniteGemiZite Device",
  lastSyncAt: null,
  lastKnownRevisions: {}
};
function computeContentHash(input) {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}
function normalizeGameMatchKey(game) {
  const title = (game.canonicalTitle || game.name || "").toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  const primaryPlatform = (game.platforms[0] || game.library || "").toLowerCase().trim();
  return `${title}::${primaryPlatform}`;
}
function filterGamesBySyncPolicy(games, policy) {
  if (policy.scopeMode === "all") {
    return games;
  }
  return games.filter((game) => {
    const hasPlatformRule = policy.allowedPlatforms.length > 0;
    const hasProviderRule = policy.allowedProviders.length > 0;
    const hasPinnedRule = policy.pinnedGameIds.length > 0;
    if (hasPinnedRule && policy.pinnedGameIds.includes(game.id)) { /* pinned */ }
    else if (hasPinnedRule && !hasPlatformRule && !hasProviderRule) {
      return false;
    } else {
      if (hasPlatformRule) {
        const matchesPlatform = game.platforms.some(
          (p) => policy.allowedPlatforms.some((allowed) => p.toLowerCase().includes(allowed.toLowerCase()))
        );
        if (!matchesPlatform) return false;
      }
      if (hasProviderRule && !policy.allowedProviders.includes(game.library)) {
        return false;
      }
    }
    const ff = policy.featureFilters;
    if (ff.favoritesOnly && !game.favorite) return false;
    if (ff.withPlaytimeOnly && (game.playtime || 0) <= 0) return false;
    if (ff.installedOnly && !game.isInstalled) return false;
    if (ff.completionStatuses.length > 0 && !ff.completionStatuses.includes(game.completionStatus)) {
      return false;
    }
    if (ff.withAchievementsOnly && !(game.addonData && (game.addonData.achievementsTotal || 0) > 0)) {
      return false;
    }
    if (ff.withHltbOnly && !(game.addonData && (game.addonData.hltbMainHours || 0) > 0)) {
      return false;
    }
    return true;
  });
}
function createBackupBundle(params) {
  const platformsSet = new Set<string>();
  params.games.forEach((g) => g.platforms.forEach((p) => platformsSet.add(p)));
  const fingerprintPayload = JSON.stringify({
    g: params.games.map((g) => {
      var _a;
      return {
        id: g.id,
        n: g.name,
        p: g.playtime,
        f: g.favorite,
        c: g.completionStatus,
        i: g.isInstalled,
        m: g.lastModifiedAt || g.lastActivity || g.added,
        k: ((_a = g.additionalOwnedCopies) == null ? void 0 : _a.length) || 0
      };
    }),
    a: params.addons.map((a) => `${a.id}:${a.enabled}`),
    s: params.settings
  });
  const contentHash = computeContentHash(fingerprintPayload);
  const updatedAt = (/* @__PURE__ */ new Date()).toISOString();
  const revisionId = `rev-${contentHash}-${Date.now().toString(36)}`;
  const manifest = {
    schemaVersion: 2,
    revisionId,
    contentHash,
    updatedAt,
    sourceDevice: params.sourceDevice,
    deviceLabel: params.deviceLabel || "PlayniteGemiZite Device",
    gameCount: params.games.length,
    platformsSummary: Array.from(platformsSet).slice(0, 12)
  };
  return {
    manifest,
    games: params.games,
    addons: params.addons,
    emulators: params.emulators,
    settings: params.settings
  };
}
function evaluateContactSyncTrigger(policy, backendKey, remoteManifest, localContentHash) {
  if (policy.triggerMode === "never") {
    return "skip";
  }
  const lastKnownRev = policy.lastKnownRevisions[backendKey];
  const remoteChanged = remoteManifest.revisionId !== lastKnownRev && remoteManifest.contentHash !== localContentHash;
  if (!remoteChanged) {
    return "skip";
  }
  if (policy.triggerMode === "interval" && policy.lastSyncAt) {
    const elapsedMs = Date.now() - new Date(policy.lastSyncAt).getTime();
    const requiredMs = policy.intervalMinutes * 60 * 1e3;
    if (elapsedMs < requiredMs) {
      return "skip";
    }
  }
  if (policy.triggerMode === "always") {
    return "auto-sync";
  }
  return "prompt";
}
function computeSyncDiff(backend, localGames, remoteBundle, policy) {
  const eligibleLocal = filterGamesBySyncPolicy(localGames, policy);
  const eligibleRemote = filterGamesBySyncPolicy(remoteBundle.games || [], policy);
  const localById = /* @__PURE__ */ new Map();
  const localByKey = /* @__PURE__ */ new Map();
  eligibleLocal.forEach((g) => {
    localById.set(g.id, g);
    localByKey.set(normalizeGameMatchKey(g), g);
  });
  const remoteById = /* @__PURE__ */ new Map();
  const remoteByKey = /* @__PURE__ */ new Map();
  eligibleRemote.forEach((g) => {
    remoteById.set(g.id, g);
    remoteByKey.set(normalizeGameMatchKey(g), g);
  });
  let localOnlyCount = 0;
  let remoteOnlyCount = 0;
  let updatedOnLocalCount = 0;
  let updatedOnRemoteCount = 0;
  for (const lg of eligibleLocal) {
    const rg = remoteById.get(lg.id) || remoteByKey.get(normalizeGameMatchKey(lg));
    if (!rg) {
      localOnlyCount++;
    } else {
      const lTime = new Date(lg.lastModifiedAt || lg.lastActivity || lg.added || 0).getTime();
      const rTime = new Date(rg.lastModifiedAt || rg.lastActivity || rg.added || 0).getTime();
      if (lg.playtime > rg.playtime || lTime > rTime + 1500) {
        updatedOnLocalCount++;
      } else if (rg.playtime > lg.playtime || rTime > lTime + 1500) {
        updatedOnRemoteCount++;
      }
    }
  }
  for (const rg of eligibleRemote) {
    const lg = localById.get(rg.id) || localByKey.get(normalizeGameMatchKey(rg));
    if (!lg) {
      remoteOnlyCount++;
    }
  }
  const hasLocalChanges = localOnlyCount > 0 || updatedOnLocalCount > 0;
  const hasRemoteChanges = remoteOnlyCount > 0 || updatedOnRemoteCount > 0;
  let status = "in-sync";
  if (hasLocalChanges && hasRemoteChanges) status = "diverged";
  else if (hasRemoteChanges) status = "remote-newer";
  else if (hasLocalChanges) status = "local-newer";
  return {
    backend,
    remoteManifest: remoteBundle.manifest,
    localOnlyCount,
    remoteOnlyCount,
    updatedOnLocalCount,
    updatedOnRemoteCount,
    eligibleLocalCount: eligibleLocal.length,
    eligibleRemoteCount: eligibleRemote.length,
    hasRemoteChanges,
    hasLocalChanges,
    status
  };
}
function mergeSingleGame(local, remote) {
  var _a, _b, _c, _d;
  const localTs = new Date(local.lastModifiedAt || local.lastActivity || local.added || 0).getTime();
  const remoteTs = new Date(remote.lastModifiedAt || remote.lastActivity || remote.added || 0).getTime();
  const remoteIsNewer = remoteTs > localTs;
  const mergedTags = Array.from(/* @__PURE__ */ new Set([...local.tags || [], ...remote.tags || []]));
  const mergedPlatforms = Array.from(/* @__PURE__ */ new Set([...local.platforms || [], ...remote.platforms || []]));
  const copyMap = /* @__PURE__ */ new Map();
  for (const c of [...local.additionalOwnedCopies || [], ...remote.additionalOwnedCopies || []]) {
    copyMap.set(`${c.library}::${c.platform}`, c);
  }
  if (remote.library !== local.library || remote.platforms[0] !== local.platforms[0]) {
    const remotePrimaryKey = `${remote.library}::${remote.platforms[0] || remote.library}`;
    if (!copyMap.has(remotePrimaryKey)) {
      copyMap.set(remotePrimaryKey, {
        library: remote.library,
        platform: remote.platforms[0] || remote.library,
        isInstalled: remote.isInstalled,
        runnerType: remote.bazziteConfig.runnerType,
        installDirectory: remote.installDirectory
      });
    }
  }
  return {
    ...remoteIsNewer ? remote : local,
    id: local.id,
    playtime: Math.max(local.playtime || 0, remote.playtime || 0),
    playCount: Math.max(local.playCount || 0, remote.playCount || 0),
    favorite: local.favorite || remote.favorite,
    isInstalled: local.isInstalled || remote.isInstalled,
    tags: mergedTags,
    platforms: mergedPlatforms,
    additionalOwnedCopies: Array.from(copyMap.values()),
    androidPackageName: local.androidPackageName || remote.androidPackageName,
    androidEmulatorPackage: local.androidEmulatorPackage || remote.androidEmulatorPackage,
    addonData: {
      ...local.addonData || {},
      ...remote.addonData || {},
      achievementsUnlocked: Math.max(
        ((_a = local.addonData) == null ? void 0 : _a.achievementsUnlocked) || 0,
        ((_b = remote.addonData) == null ? void 0 : _b.achievementsUnlocked) || 0
      ),
      achievementsTotal: Math.max(
        ((_c = local.addonData) == null ? void 0 : _c.achievementsTotal) || 0,
        ((_d = remote.addonData) == null ? void 0 : _d.achievementsTotal) || 0
      )
    },
    lastModifiedAt: new Date(Math.max(localTs, remoteTs, Date.now())).toISOString()
  };
}
function executePolicySyncMerge(params) {
  var _a, _b;
  const { direction, policy, localBundle, remoteBundle } = params;
  const eligibleLocal = filterGamesBySyncPolicy(localBundle.games, policy);
  const eligibleLocalIds = new Set(eligibleLocal.map((g) => g.id));
  const eligibleRemote = filterGamesBySyncPolicy(remoteBundle.games || [], policy);
  let nextLocalGames = [...localBundle.games];
  let nextRemoteGames = [...remoteBundle.games || []];
  let addedToLocal = 0;
  let updatedOnLocal = 0;
  let addedToRemote = 0;
  let updatedOnRemote = 0;
  if (direction === "pull" || direction === "bidirectional") {
    const localIdxById = /* @__PURE__ */ new Map();
    const localIdxByKey = /* @__PURE__ */ new Map();
    nextLocalGames.forEach((g, idx) => {
      localIdxById.set(g.id, idx);
      localIdxByKey.set(normalizeGameMatchKey(g), idx);
    });
    for (const rg of eligibleRemote) {
      const idx = localIdxById.get(rg.id) ?? localIdxByKey.get(normalizeGameMatchKey(rg));
      if (idx === void 0) {
        nextLocalGames.push(rg);
        localIdxById.set(rg.id, nextLocalGames.length - 1);
        addedToLocal++;
      } else {
        const merged = direction === "pull" ? { ...nextLocalGames[idx], ...rg, id: nextLocalGames[idx].id } : mergeSingleGame(nextLocalGames[idx], rg);
        nextLocalGames[idx] = merged;
        updatedOnLocal++;
      }
    }
  }
  if (direction === "push" || direction === "bidirectional") {
    const remoteIdxById = /* @__PURE__ */ new Map();
    const remoteIdxByKey = /* @__PURE__ */ new Map();
    nextRemoteGames.forEach((g, idx) => {
      remoteIdxById.set(g.id, idx);
      remoteIdxByKey.set(normalizeGameMatchKey(g), idx);
    });
    const sourceGamesForRemote = direction === "bidirectional" ? nextLocalGames.filter((g) => eligibleLocalIds.has(g.id) || eligibleRemote.some((r) => r.id === g.id)) : eligibleLocal;
    for (const lg of sourceGamesForRemote) {
      const idx = remoteIdxById.get(lg.id) ?? remoteIdxByKey.get(normalizeGameMatchKey(lg));
      if (idx === void 0) {
        nextRemoteGames.push(lg);
        remoteIdxById.set(lg.id, nextRemoteGames.length - 1);
        addedToRemote++;
      } else {
        const merged = direction === "push" ? lg : mergeSingleGame(nextRemoteGames[idx], lg);
        nextRemoteGames[idx] = merged;
        updatedOnRemote++;
      }
    }
  }
  const shouldPullSettings = direction === "pull" || direction === "bidirectional";
  const nextLocalAddons = shouldPullSettings && policy.includeSettings.addons && ((_a = remoteBundle.addons) == null ? void 0 : _a.length) ? mergeAddonLists(localBundle.addons, remoteBundle.addons, direction === "pull") : localBundle.addons;
  const nextLocalEmulators = shouldPullSettings && policy.includeSettings.emulators && ((_b = remoteBundle.emulators) == null ? void 0 : _b.length) ? mergeEmulatorLists(localBundle.emulators, remoteBundle.emulators) : localBundle.emulators;
  const nextLocalSettings = shouldPullSettings && policy.includeSettings.themesAndAppearance && remoteBundle.settings ? remoteBundle.settings : localBundle.settings;
  const outgoingRemoteBundle = createBackupBundle({
    games: nextRemoteGames,
    addons: policy.includeSettings.addons ? nextLocalAddons : remoteBundle.addons || localBundle.addons,
    emulators: policy.includeSettings.emulators ? nextLocalEmulators : remoteBundle.emulators || localBundle.emulators,
    settings: policy.includeSettings.themesAndAppearance ? nextLocalSettings : remoteBundle.settings || localBundle.settings,
    sourceDevice: localBundle.manifest.sourceDevice,
    deviceLabel: policy.deviceLabel
  });
  const summaryParts = [];
  if (direction === "bidirectional") {
    summaryParts.push(`Bidirectional sync complete`);
    if (addedToLocal > 0) summaryParts.push(`+${addedToLocal} added locally`);
    if (updatedOnLocal > 0) summaryParts.push(`${updatedOnLocal} merged locally`);
    if (addedToRemote > 0) summaryParts.push(`+${addedToRemote} pushed to remote`);
  } else if (direction === "pull") {
    summaryParts.push(`Pulled ${addedToLocal} new & ${updatedOnLocal} updated games from remote`);
  } else {
    summaryParts.push(`Pushed ${addedToRemote} new & ${updatedOnRemote} updated games to remote`);
  }
  return {
    nextLocalGames,
    nextLocalAddons,
    nextLocalEmulators,
    nextLocalSettings,
    outgoingRemoteBundle,
    summaryText: summaryParts.join(" · ")
  };
}
function mergeAddonLists(local, remote, preferRemote) {
  const byId = /* @__PURE__ */ new Map();
  local.forEach((a) => byId.set(a.id, a));
  remote.forEach((ra) => {
    const existing = byId.get(ra.id);
    if (!existing) {
      byId.set(ra.id, ra);
    } else if (preferRemote) {
      byId.set(ra.id, { ...existing, enabled: ra.enabled, installed: ra.installed });
    } else {
      byId.set(ra.id, { ...existing, installed: existing.installed || ra.installed });
    }
  });
  return Array.from(byId.values());
}
function mergeEmulatorLists(local, remote) {
  const byId = /* @__PURE__ */ new Map();
  local.forEach((e) => byId.set(e.id, e));
  remote.forEach((re) => {
    if (!byId.has(re.id)) byId.set(re.id, re);
  });
  return Array.from(byId.values());
}
function buildNextcloudBaseUrl(cfg) {
  const cleanServer = cfg.serverUrl.trim().replace(/\/+$/, "");
  const cleanUser = encodeURIComponent(cfg.username.trim());
  const cleanFolder = (cfg.remoteFolder || "PlayniteGemiZite").replace(/^\/+|\/+$/g, "");
  return `${cleanServer}/remote.php/dav/files/${cleanUser}/${cleanFolder}`;
}
function buildNextcloudAuthHeaders(cfg) {
  const encoded = btoa(`${cfg.username.trim()}:${cfg.appPassword}`);
  return {
    Authorization: `Basic ${encoded}`
  };
}
async function testNextcloudWebDav(cfg) {
  const folderUrl = buildNextcloudBaseUrl(cfg);
  const headers = buildNextcloudAuthHeaders(cfg);
  const mkcolRes = await crossPlatformHttpRequest({
    url: folderUrl,
    method: "MKCOL",
    headers
  });
  if (mkcolRes.status === 201 || mkcolRes.status === 405 || mkcolRes.ok) {
    return {
      ok: true,
      message: `Connected to Nextcloud WebDAV folder (${cfg.remoteFolder || "PlayniteGemiZite"}).`
    };
  }
  if (mkcolRes.status === 401 || mkcolRes.status === 403) {
    return {
      ok: false,
      message: "Authentication failed (401/403). Generate a dedicated App Password in Nextcloud → Settings → Security."
    };
  }
  return {
    ok: false,
    message: `Nextcloud responded with HTTP ${mkcolRes.status}. Verify server URL and WebDAV access.`
  };
}
async function checkNextcloudManifest(cfg) {
  const url = `${buildNextcloudBaseUrl(cfg)}/playnite-manifest.json`;
  const res = await crossPlatformHttpRequest({
    url,
    method: "GET",
    headers: buildNextcloudAuthHeaders(cfg)
  });
  if (!res.ok) return null;
  try {
    return JSON.parse(res.body);
  } catch {
    return null;
  }
}
async function uploadNextcloudBackup(cfg, bundle) {
  const baseUrl = buildNextcloudBaseUrl(cfg);
  const headers = buildNextcloudAuthHeaders(cfg);
  await crossPlatformHttpRequest({ url: baseUrl, method: "MKCOL", headers });
  const bundleRes = await crossPlatformHttpRequest({
    url: `${baseUrl}/playnite-gemizite-backup.json`,
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(bundle, null, 2)
  });
  if (!bundleRes.ok && bundleRes.status !== 201 && bundleRes.status !== 204) {
    throw new Error(`Nextcloud WebDAV upload failed (HTTP ${bundleRes.status}).`);
  }
  await crossPlatformHttpRequest({
    url: `${baseUrl}/playnite-manifest.json`,
    method: "PUT",
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(bundle.manifest, null, 2)
  });
}
async function downloadNextcloudBackup(cfg) {
  const res = await crossPlatformHttpRequest({
    url: `${buildNextcloudBaseUrl(cfg)}/playnite-gemizite-backup.json`,
    method: "GET",
    headers: buildNextcloudAuthHeaders(cfg)
  });
  if (!res.ok) {
    throw new Error(`No PlayniteGemiZite backup found on Nextcloud (HTTP ${res.status}).`);
  }
  const parsed = JSON.parse(res.body);
  if (!parsed || !Array.isArray(parsed.games)) {
    throw new Error("Nextcloud backup file is invalid or corrupted.");
  }
  return parsed;
}
function normalizeLinuxPeerBase(peerUrl) {
  const trimmed = peerUrl.trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) {
    return `http://${trimmed}`;
  }
  return trimmed;
}
async function pingLinuxDesktopPeer(peerUrl) {
  const base = normalizeLinuxPeerBase(peerUrl);
  if (!base) {
    return { ok: false, message: "Enter your Linux Desktop LAN address (e.g. http://192.168.1.42:31745)." };
  }
  const res = await crossPlatformHttpRequest({
    url: `${base}/api/backup-sync/manifest`,
    method: "GET"
  });
  if (!res.ok) {
    return { ok: false, message: `Linux Desktop peer unreachable (HTTP ${res.status}).` };
  }
  const data = JSON.parse(res.body);
  return {
    ok: true,
    hostname: data.hostname || "linux-desktop",
    manifest: data.manifest || null,
    message: `Connected to Linux Desktop host (${data.hostname || "Bazzite/Linux"}).`
  };
}
async function pushBackupToLinuxDesktop(peerUrl, bundle) {
  const base = normalizeLinuxPeerBase(peerUrl);
  const res = await crossPlatformHttpRequest({
    url: `${base}/api/backup-sync`,
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bundle)
  });
  if (!res.ok) {
    throw new Error(`Failed to push backup to Linux Desktop (HTTP ${res.status}).`);
  }
}
async function pullBackupFromLinuxDesktop(peerUrl) {
  const base = normalizeLinuxPeerBase(peerUrl);
  const res = await crossPlatformHttpRequest({
    url: `${base}/api/backup-sync`,
    method: "GET"
  });
  if (!res.ok) {
    throw new Error(`No sync backup stored on Linux Desktop peer yet (HTTP ${res.status}).`);
  }
  const parsed = JSON.parse(res.body);
  if (!parsed || !Array.isArray(parsed.games)) {
    throw new Error("Linux Desktop peer returned an empty or invalid backup bundle.");
  }
  return parsed;
}

export { DEFAULT_SYNC_POLICY, computeContentHash, normalizeGameMatchKey, filterGamesBySyncPolicy, createBackupBundle, evaluateContactSyncTrigger, computeSyncDiff, executePolicySyncMerge, testNextcloudWebDav, checkNextcloudManifest, uploadNextcloudBackup, downloadNextcloudBackup, pingLinuxDesktopPeer, pushBackupToLinuxDesktop, pullBackupFromLinuxDesktop };
