import { Capacitor, registerPlugin } from '@capacitor/core';

const PlayniteAndroid = registerPlugin<any>("PlayniteAndroid");
function isNativeAndroidRuntime() {
  try {
    return Capacitor.isNativePlatform() && Capacitor.getPlatform() === "android";
  } catch {
    return false;
  }
}
const KNOWN_ANDROID_EMULATORS = [
  { packageName: "com.retroarch", label: "RetroArch (Android)", systems: ["NES", "SNES", "GBA", "N64", "PS1", "DS", "Arcade"] },
  { packageName: "com.retroarch.aarch64", label: "RetroArch 64-bit", systems: ["NES", "SNES", "GBA", "N64", "PS1", "DS", "PSP"] },
  { packageName: "org.dolphinemu.dolphinemu", label: "Dolphin Emulator", systems: ["Nintendo Wii", "Nintendo GameCube"] },
  { packageName: "io.github.lime3ds.android", label: "Lime3DS / Azahar", systems: ["Nintendo 3DS / 2DS", "New Nintendo 3DS / N2DS"] },
  { packageName: "org.citra.citra_emu", label: "Citra (Legacy 3DS)", systems: ["Nintendo 3DS / 2DS", "New Nintendo 3DS / N2DS"] },
  { packageName: "me.magnum.melonds", label: "melonDS (DS / DSi)", systems: ["Nintendo DSi", "Nintendo DS"] },
  { packageName: "com.dsemu.drastic", label: "DraStic DS Emulator", systems: ["Nintendo DS"] },
  { packageName: "org.ppsspp.ppsspp", label: "PPSSPP", systems: ["PlayStation Portable"] },
  { packageName: "xyz.aethersx2.android", label: "AetherSX2 / NetherSX2", systems: ["PlayStation 2"] },
  { packageName: "com.github.stenzek.duckstation", label: "DuckStation", systems: ["PlayStation 1"] },
  { packageName: "org.yuzu.yuzu_emu", label: "Switch Emulator (Sudachi/Eden)", systems: ["Nintendo Switch"] }
];
async function scanAndroidDeviceApps(_includePreviewSamples = false) {
  if (isNativeAndroidRuntime()) {
    const res = await PlayniteAndroid.scanInstalledGames();
    return { isNativeScan: true, apps: res.apps || [] };
  }
  return { isNativeScan: false, apps: [] };
}
async function launchAndroidApp(packageName: string, romUri?: string) {
  if (isNativeAndroidRuntime()) {
    const res = await PlayniteAndroid.launchPackage({ packageName, romUri });
    return {
      launched: res.launched,
      message: res.launched ? `Launched ${packageName} via Android Activity Intent.` : res.error || `Could not resolve launch intent for ${packageName}.`
    };
  }
  return {
    launched: false,
    message: `Android launch intent ready: am start -p ${packageName}${romUri ? ` -d "${romUri}"` : ""} (Install APK on Android to launch directly).`
  };
}
async function runNativeAndroidOcr(mode) {
  if (!isNativeAndroidRuntime()) {
    return null;
  }
  return await PlayniteAndroid.captureAndRecognizeText({ mode });
}
async function checkPendingAndroidShare() {
  if (!isNativeAndroidRuntime()) return null;
  try {
    const res = await PlayniteAndroid.getPendingShare();
    if (res.share) {
      await PlayniteAndroid.clearPendingShare();
      return res.share;
    }
  } catch {
  }
  return null;
}
async function subscribeAndroidShareSheet(handler) {
  if (!isNativeAndroidRuntime()) {
    return () => {
    };
  }
  try {
    const handle = await PlayniteAndroid.addListener("playniteShareReceived", handler);
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {
    };
  }
}
async function syncAndroidSystemBars(isDark, backgroundColor) {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", backgroundColor);
  }
  if (!isNativeAndroidRuntime()) return;
  try {
    await PlayniteAndroid.setSystemBarsAppearance({ isDark, backgroundColor });
  } catch {
  }
}
async function crossPlatformHttpRequest(options) {
  if (isNativeAndroidRuntime()) {
    return await PlayniteAndroid.nativeHttpRequest(options);
  }
  const res = await fetch(options.url, {
    method: options.method,
    headers: options.headers,
    body: options.body
  });
  const body = await res.text();
  const headers = {};
  res.headers.forEach((v, k) => {
    headers[k.toLowerCase()] = v;
  });
  return {
    status: res.status,
    ok: res.ok,
    body,
    headers
  };
}

export { isNativeAndroidRuntime, KNOWN_ANDROID_EMULATORS, scanAndroidDeviceApps, launchAndroidApp, runNativeAndroidOcr, checkPendingAndroidShare, subscribeAndroidShareSheet, syncAndroidSystemBars, crossPlatformHttpRequest };
