import { Terminal, X } from 'lucide-react';

function buildBazziteLaunchCommand(game) {
  const cfg = game.bazziteConfig;
  const parts = [];
  const envTokens = [];
  if (cfg.performance.dxvkAsync) {
    envTokens.push("DXVK_ASYNC=1");
  }
  if (cfg.winePrefix && ["GE-Proton", "UMU-Launcher", "Proton-Experimental", "Epic-Launcher-UMU", "Wine-GE"].includes(cfg.runnerType)) {
    envTokens.push(`WINEPREFIX="${cfg.winePrefix}"`);
  }
  if (cfg.umuGameId && (cfg.runnerType === "UMU-Launcher" || cfg.runnerType === "Epic-Launcher-UMU")) {
    envTokens.push(`GAMEID="${cfg.umuGameId}"`);
    envTokens.push(`PROTONPATH="${cfg.protonVersion}"`);
  }
  if (cfg.performance.envVars.trim()) {
    envTokens.push(cfg.performance.envVars.trim());
  }
  if (envTokens.length > 0) {
    parts.push(envTokens.join(" "));
  }
  if (cfg.gamescope.enabled) {
    const gs = cfg.gamescope;
    const gsFlags = [
      "gamescope",
      `-w ${gs.internalWidth}`,
      `-h ${gs.internalHeight}`,
      `-W ${gs.outputWidth}`,
      `-H ${gs.outputHeight}`,
      `-F ${gs.upscaler}`
    ];
    if (gs.upscaler === "fsr" || gs.upscaler === "nis") {
      gsFlags.push(`--sharpness ${gs.fsrSharpness}`);
    }
    if (gs.hdrEnabled) {
      gsFlags.push("--hdr-enabled");
    }
    if (gs.fpsLimit && gs.fpsLimit > 0) {
      gsFlags.push(`-r ${gs.fpsLimit}`);
    }
    gsFlags.push("-f --");
    parts.push(gsFlags.join(" "));
  }
  if (cfg.performance.gamemodeEnabled) {
    parts.push("gamemoderun");
  }
  if (cfg.performance.mangohudEnabled) {
    parts.push("mangohud");
  }
  switch (cfg.runnerType) {
    case "Epic-Launcher-UMU":
      parts.push(
        `umu-run "${cfg.winePrefix}/drive_c/Program Files (x86)/Epic Games/Launcher/Portal/Binaries/Win64/EpicGamesLauncher.exe" ${cfg.launchArgs || `-com.epicgames.launcher://apps/${cfg.umuGameId}?action=launch&silent=true`}`
      );
      break;
    case "Itch-Sandbox":
      parts.push(`itch --launch "${cfg.executablePath}" ${cfg.launchArgs}`.trim());
      break;
    case "UMU-Launcher":
      parts.push(`umu-run "${cfg.executablePath}" ${cfg.launchArgs}`.trim());
      break;
    case "GE-Proton":
    case "Proton-Experimental":
      parts.push(`proton-run --version="${cfg.protonVersion}" "${cfg.executablePath}" ${cfg.launchArgs}`.trim());
      break;
    case "Flatpak":
      parts.push(`flatpak run ${cfg.executablePath} ${cfg.launchArgs}`.trim());
      break;
    case "Waydroid":
      parts.push(`waydroid app launch ${cfg.executablePath}`.trim());
      break;
    case "Distrobox":
      parts.push(`distrobox-enter -n bazzite-arch -- ${cfg.executablePath} ${cfg.launchArgs}`.trim());
      break;
    case "EmuDeck":
      parts.push(`${cfg.executablePath} ${cfg.launchArgs} "${game.romPath || ""}"`.trim());
      break;
    case "AppImage":
    case "Native-Linux":
    default:
      parts.push(`"${cfg.executablePath}" ${cfg.launchArgs}`.trim());
      break;
  }
  return parts.join(" ");
}
function buildDesktopFileEntry(game) {
  const cmd = buildBazziteLaunchCommand(game);
  return `[Desktop Entry]
Name=${game.name}
Comment=Managed by Playnite for Linux & Bazzite (${game.library})
Exec=${cmd}
Path=${game.installDirectory || "/home/bazzite/Games"}
Icon=${game.id}
Terminal=false
Type=Application
Categories=Game;X-Bazzite-Playnite;
X-Steam-Controller-Template=${game.bazziteConfig.controller.steamInputProfile}
`;
}
function buildSteamShortcutsVdfPreview(game) {
  const cmd = buildBazziteLaunchCommand(game);
  return `"shortcuts"
{
  "0"
  {
    "AppName"           "${game.name}"
    "Exe"               "/usr/bin/env"
    "StartDir"          "${game.installDirectory || "/home/bazzite/Games"}"
    "LaunchOptions"     "${cmd.replace(/"/g, '\\"')}"
    "IsHidden"          "0"
    "AllowDesktopConfig" "1"
    "OpenVR"            "0"
    "tags"
    {
      "0"               "Playnite Bazzite"
      "1"               "${game.library}"
    }
  }
}`;
}

export { buildBazziteLaunchCommand, buildDesktopFileEntry, buildSteamShortcutsVdfPreview };
