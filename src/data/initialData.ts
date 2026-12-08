import { Cloud, Info, Library, Star } from 'lucide-react';

const IMG_CYBERPUNK = "/assets/images/cover_cyberpunk_nightcity_1796693711608.jpg";
const IMG_WITCHER = "/assets/images/cover_dark_fantasy_witcher_1796693714054.jpg";
const IMG_INDIE_PEAK = "/assets/images/cover_indie_celeste_peak_1796693714914.jpg";
const IMG_ALAN_WAKE = "/assets/images/cover_alan_wake_forest_1796693720976.jpg";
const IMG_METROID = "/assets/images/cover_retro_emudeck_metroid_1796693730785.jpg";
const INITIAL_GAMES = [
  {
    id: "kotor-design-sample",
    name: "Star Wars: Knights of the Old Republic",
    canonicalTitle: "Star Wars: Knights of the Old Republic",
    coverImage: "/assets/DesignCover.jpg",
    backgroundImage: "/assets/DesignBackground.jpg",
    icon: "/assets/DesignIcon.png",
    isInstalled: true,
    favorite: true,
    hidden: false,
    playtime: 115200,
    // 32h (exact value from GameDatabase.GenerateSampleData)
    playCount: 20,
    lastActivity: (/* @__PURE__ */ new Date()).toISOString().split("T")[0],
    added: "2024-03-14",
    releaseDate: "2003-07-15",
    completionStatus: "Completed",
    library: "Heroic",
    source: "GOG (Heroic Linux)",
    platforms: ["Linux (Proton / UMU)", "PC (Windows)"],
    additionalOwnedCopies: [
      {
        library: "Steam",
        platform: "Linux (Proton / SteamOS)",
        isInstalled: false,
        runnerType: "GE-Proton",
        installDirectory: "/var/home/bazzite/.local/share/Steam/steamapps/common/swkotor"
      },
      {
        library: "Waydroid",
        platform: "Android (Waydroid LXC)",
        isInstalled: true,
        runnerType: "Waydroid",
        installDirectory: "/var/lib/waydroid/data/app/com.aspyr.swkotor"
      }
    ],
    genres: ["RPG", "Sci-Fi"],
    developers: ["BioWare"],
    publishers: ["LucasArts"],
    categories: ["Favorites", "BioWare Classics", "Bazzite Verified"],
    tags: ["Star Wars", "Party-Based RPG", "Story Rich"],
    features: ["Single Player", "Cloud Saves", "Steam Input Gyro"],
    series: ["Star Wars: Knights of the Old Republic"],
    ageRatings: ["PEGI 12", "ESRB T"],
    regions: ["EU", "North America"],
    version: "1.2-umu",
    installDirectory: "/var/home/bazzite/Games/Heroic/StarWarsKotOR",
    installSizeBytes: 3865470566,
    communityScore: 95,
    criticScore: 93,
    userScore: 96,
    description: "<p><strong>Star Wars: Knights of the Old Republic</strong> (often abbreviated as <em>KotOR</em>) is the first installment in the Knights of the Old Republic series. Configured on Bazzite via <code>umu-run</code> and <code>GE-Proton9-20</code> with Gamescope FSR upscaling and Widescreen UI fix.</p>",
    notes: "Running via UMU-Launcher prefix with UniWS 1280x800 handheld resolution patch. Also owned on Steam and Android (Waydroid).",
    links: [
      { name: "ProtonDB", url: "https://www.protondb.com" },
      { name: "PCGamingWiki", url: "https://www.pcgamingwiki.com/wiki/Star_Wars:_Knights_of_the_Old_Republic" }
    ],
    bazziteConfig: {
      runnerType: "UMU-Launcher",
      protonVersion: "GE-Proton9-20",
      winePrefix: "/var/home/bazzite/.local/share/playnite/prefixes/kotor",
      umuGameId: "umu-32370",
      executablePath: "/var/home/bazzite/Games/Heroic/StarWarsKotOR/swkotor.exe",
      launchArgs: "-fullscreen",
      gamescope: {
        enabled: true,
        internalWidth: 1280,
        internalHeight: 800,
        outputWidth: 1920,
        outputHeight: 1080,
        upscaler: "fsr",
        fsrSharpness: 4,
        hdrEnabled: false,
        fpsLimit: 60
      },
      performance: {
        mangohudEnabled: true,
        mangohudPreset: "horizontal",
        gamemodeEnabled: true,
        dxvkAsync: true,
        envVars: "PROTON_USE_WINED3D=0"
      },
      controller: {
        steamInputProfile: "Gamepad with Gyro",
        deckyTdpLimitWatts: 10,
        protonDbTier: "Platinum"
      }
    },
    addonData: {
      hltbMainHours: 29,
      hltbCompletionistHours: 47,
      achievementsUnlocked: 34,
      achievementsTotal: 34,
      ludusaviBackedUp: true
    }
  },
  {
    id: "alan-wake-2-epic-native",
    name: "Alan Wake 2",
    canonicalTitle: "Alan Wake 2",
    coverImage: IMG_ALAN_WAKE,
    backgroundImage: IMG_ALAN_WAKE,
    icon: "/assets/applogo.png",
    isInstalled: true,
    favorite: true,
    hidden: false,
    playtime: 86400,
    // 24 hours
    playCount: 16,
    lastActivity: "2026-12-06",
    added: "2024-10-27",
    releaseDate: "2023-10-27",
    completionStatus: "Playing",
    library: "Epic Games Launcher",
    source: "Native Epic Games Launcher (UMU)",
    platforms: ["Linux (Proton / UMU)"],
    additionalOwnedCopies: [
      {
        library: "Heroic",
        platform: "Linux (Legendary / Heroic Flatpak)",
        isInstalled: false,
        runnerType: "UMU-Launcher"
      }
    ],
    genres: ["Survival Horror", "Adventure"],
    developers: ["Remedy Entertainment"],
    publishers: ["Epic Games Publishing"],
    categories: ["Horror", "HDR Showcase"],
    tags: ["Psychological Horror", "Mystery", "EOS Overlay"],
    features: ["Single Player", "HDR", "Cloud Saves"],
    series: ["Alan Wake", "Remedy Connected Universe"],
    ageRatings: ["PEGI 18", "ESRB M"],
    regions: ["World"],
    version: "1.1.5-epic",
    installDirectory: "/var/home/bazzite/Games/epic-games-store/drive_c/Program Files/Epic Games/AlanWake2",
    installSizeBytes: 88112654336,
    communityScore: 91,
    criticScore: 89,
    userScore: 93,
    description: "<p>Launched directly through the <strong>Native Epic Games Launcher</strong> inside a managed Bazzite UMU prefix (`EpicGamesLauncher.exe -com.epicgames.launcher://apps/Rosemallow?action=launch&silent=true`) to preserve full Epic Online Services overlay, cloud saves, and achievements.</p>",
    notes: "Requires VKD3D_CONFIG=dxr11 for mesh shaders on RDNA3 / Bazzite Mesa.",
    links: [
      { name: "Epic Games Store", url: "https://store.epicgames.com" },
      { name: "Lutris Epic Script", url: "https://lutris.net" }
    ],
    bazziteConfig: {
      runnerType: "Epic-Launcher-UMU",
      protonVersion: "GE-Proton9-20",
      winePrefix: "/var/home/bazzite/Games/epic-games-store",
      umuGameId: "Rosemallow",
      executablePath: "/var/home/bazzite/Games/epic-games-store/drive_c/Program Files (x86)/Epic Games/Launcher/Portal/Binaries/Win64/EpicGamesLauncher.exe",
      launchArgs: "-com.epicgames.launcher://apps/Rosemallow?action=launch&silent=true",
      gamescope: {
        enabled: true,
        internalWidth: 1280,
        internalHeight: 720,
        outputWidth: 1920,
        outputHeight: 1080,
        upscaler: "fsr",
        fsrSharpness: 3,
        hdrEnabled: true,
        fpsLimit: 60
      },
      performance: {
        mangohudEnabled: true,
        mangohudPreset: "full",
        gamemodeEnabled: true,
        dxvkAsync: false,
        envVars: "VKD3D_CONFIG=dxr11 PROTON_ENABLE_NVAPI=1"
      },
      controller: {
        steamInputProfile: "Gamepad with Gyro",
        deckyTdpLimitWatts: 25,
        protonDbTier: "Gold"
      }
    },
    addonData: {
      hltbMainHours: 19,
      hltbCompletionistHours: 31,
      achievementsUnlocked: 48,
      achievementsTotal: 66,
      ludusaviBackedUp: true
    }
  },
  {
    id: "celeste-itch-linux",
    name: "Celeste: Aurora Peak Edition",
    canonicalTitle: "Celeste: Aurora Peak Edition",
    coverImage: IMG_INDIE_PEAK,
    backgroundImage: IMG_INDIE_PEAK,
    icon: "/assets/applogo.png",
    isInstalled: true,
    favorite: true,
    hidden: false,
    playtime: 68400,
    // 19 hours
    playCount: 34,
    lastActivity: "2026-12-07",
    added: "2024-05-19",
    releaseDate: "2018-01-25",
    completionStatus: "Playing",
    library: "itch.io",
    source: "itch.io Linux Client (Butler)",
    platforms: ["Linux Native (ELF x86_64)"],
    additionalOwnedCopies: [
      {
        library: "Steam",
        platform: "Linux Native (Steam Runtime)",
        isInstalled: true,
        runnerType: "Native-Linux",
        installDirectory: "/var/home/bazzite/.local/share/Steam/steamapps/common/Celeste"
      },
      {
        library: "Epic Games Launcher",
        platform: "Windows (Proton / UMU)",
        isInstalled: false,
        runnerType: "Epic-Launcher-UMU"
      }
    ],
    genres: ["Platformer", "Indie"],
    developers: ["Maddy Makes Games"],
    publishers: ["Maddy Makes Games"],
    categories: ["Indie Gems", "Handheld Perfect", "Favorites"],
    tags: ["Precision Platformer", "Pixel Art", "itch.io Native"],
    features: ["Single Player", "Full Controller Support", "Butler Auto-Update"],
    series: ["Celeste"],
    ageRatings: ["ESRB E10+"],
    regions: ["World"],
    version: "1.4.0.0-linux",
    installDirectory: "/var/home/bazzite/.config/itch/apps/celeste",
    installSizeBytes: 1258291200,
    communityScore: 97,
    criticScore: 94,
    userScore: 98,
    description: "<p>Imported automatically from the Bazzite <strong>itch.io Linux Client</strong> (`~/.config/itch/db/butler.db`). Runs as a native 64-bit Linux FNA binary with zero translation overhead and sub-millisecond input latency under Gamescope.</p>",
    notes: "Strawberry Jam Collab mod pack loaded via Olympus Linux AppImage. Also owned on Steam & Epic Games Launcher.",
    links: [
      { name: "itch.io Page", url: "https://maddymakesgamesinc.itch.io/celeste" },
      { name: "PCGamingWiki", url: "https://www.pcgamingwiki.com" }
    ],
    bazziteConfig: {
      runnerType: "Itch-Sandbox",
      protonVersion: "System Native",
      winePrefix: "",
      umuGameId: "itch-celeste",
      executablePath: "/var/home/bazzite/.config/itch/apps/celeste/Celeste.bin.x86_64",
      launchArgs: "--graphics Vulkan",
      gamescope: {
        enabled: true,
        internalWidth: 1280,
        internalHeight: 800,
        outputWidth: 1280,
        outputHeight: 800,
        upscaler: "pixel",
        fsrSharpness: 0,
        hdrEnabled: false,
        fpsLimit: 90
      },
      performance: {
        mangohudEnabled: true,
        mangohudPreset: "battery",
        gamemodeEnabled: true,
        dxvkAsync: false,
        envVars: "SDL_VIDEODRIVER=wayland"
      },
      controller: {
        steamInputProfile: "Gamepad Standard",
        deckyTdpLimitWatts: 7,
        protonDbTier: "Native"
      }
    },
    addonData: {
      hltbMainHours: 8,
      hltbCompletionistHours: 39,
      achievementsUnlocked: 28,
      achievementsTotal: 32,
      ludusaviBackedUp: true
    }
  },
  {
    id: "cyberpunk-2077-steam",
    name: "Cyberpunk 2077: Phantom Liberty",
    canonicalTitle: "Cyberpunk 2077: Phantom Liberty",
    coverImage: IMG_CYBERPUNK,
    backgroundImage: IMG_CYBERPUNK,
    icon: "/assets/applogo.png",
    isInstalled: true,
    favorite: true,
    hidden: false,
    playtime: 237600,
    // 66 hours
    playCount: 41,
    lastActivity: "2026-12-04",
    added: "2024-01-10",
    releaseDate: "2020-12-10",
    completionStatus: "Beaten",
    library: "Steam",
    source: "Steam Linux (Proton-GE)",
    platforms: ["Linux (Proton / UMU)"],
    additionalOwnedCopies: [
      {
        library: "Heroic",
        platform: "GOG Galaxy Cross-Save (Heroic)",
        isInstalled: false,
        runnerType: "UMU-Launcher"
      }
    ],
    genres: ["RPG", "Shooter", "Sci-Fi"],
    developers: ["CD PROJEKT RED"],
    publishers: ["CD PROJEKT RED"],
    categories: ["Open World", "HDR Showcase"],
    tags: ["Cyberpunk", "First-Person", "Steam Deck Verified"],
    features: ["Single Player", "Full Controller Support", "HDR", "Gyro Aiming"],
    series: ["Cyberpunk"],
    ageRatings: ["PEGI 18", "ESRB M"],
    regions: ["World"],
    version: "2.12a",
    installDirectory: "/var/home/bazzite/.local/share/Steam/steamapps/common/Cyberpunk 2077",
    installSizeBytes: 76235669504,
    communityScore: 90,
    criticScore: 86,
    userScore: 92,
    description: "<p>Cyberpunk 2077 is an open-world, action-adventure RPG set in Night City. Configured on Bazzite with <code>GE-Proton9-20</code>, Gamescope HDR10 scRGB passthrough, and Steam Input gyro-on-ADS profile.</p>",
    notes: "Steam Deck / Bazzite handheld preset locks 45 FPS in 90Hz OLED container.",
    links: [
      { name: "Steam Store", url: "https://store.steampowered.com" },
      { name: "ProtonDB Report", url: "https://www.protondb.com/app/1091500" }
    ],
    bazziteConfig: {
      runnerType: "GE-Proton",
      protonVersion: "GE-Proton9-20",
      winePrefix: "/var/home/bazzite/.local/share/Steam/steamapps/compatdata/1091500/pfx",
      umuGameId: "umu-1091500",
      executablePath: "/var/home/bazzite/.local/share/Steam/steamapps/common/Cyberpunk 2077/bin/x64/Cyberpunk2077.exe",
      launchArgs: "--launcher-skip -skipStartScreen",
      gamescope: {
        enabled: true,
        internalWidth: 1280,
        internalHeight: 800,
        outputWidth: 1920,
        outputHeight: 1080,
        upscaler: "fsr",
        fsrSharpness: 3,
        hdrEnabled: true,
        fpsLimit: 45
      },
      performance: {
        mangohudEnabled: true,
        mangohudPreset: "horizontal",
        gamemodeEnabled: true,
        dxvkAsync: false,
        envVars: "PROTON_ENABLE_AMD_AGS=1 ENABLE_HDR_WSI=1"
      },
      controller: {
        steamInputProfile: "Gamepad with Gyro",
        deckyTdpLimitWatts: 15,
        protonDbTier: "Platinum"
      }
    },
    addonData: {
      hltbMainHours: 25,
      hltbCompletionistHours: 104,
      achievementsUnlocked: 49,
      achievementsTotal: 57,
      ludusaviBackedUp: true
    }
  },
  {
    id: "witcher-3-lutris",
    name: "The Witcher 3: Wild Hunt - Complete Edition",
    canonicalTitle: "The Witcher 3: Wild Hunt - Complete Edition",
    coverImage: IMG_WITCHER,
    backgroundImage: IMG_WITCHER,
    icon: "/assets/applogo.png",
    isInstalled: true,
    favorite: true,
    hidden: false,
    playtime: 410400,
    // 114 hours
    playCount: 68,
    lastActivity: "2026-12-05",
    added: "2023-11-20",
    releaseDate: "2015-05-18",
    completionStatus: "Playing",
    library: "Lutris",
    source: "Lutris (UMU / GOG)",
    platforms: ["Linux (Proton / UMU)"],
    additionalOwnedCopies: [
      {
        library: "Steam",
        platform: "Linux (Proton 9.0)",
        isInstalled: false,
        runnerType: "GE-Proton"
      },
      {
        library: "Heroic",
        platform: "GOG Direct Installer (Heroic)",
        isInstalled: true,
        runnerType: "UMU-Launcher",
        installDirectory: "/var/home/bazzite/Games/Heroic/TheWitcher3"
      }
    ],
    genres: ["RPG", "Action", "Adventure"],
    developers: ["CD PROJEKT RED"],
    publishers: ["CD PROJEKT RED"],
    categories: ["Open World", "RPG Masterpieces"],
    tags: ["Dark Fantasy", "Witcher", "Story Rich"],
    features: ["Single Player", "Controller Support", "HDR"],
    series: ["The Witcher"],
    ageRatings: ["PEGI 18", "ESRB M"],
    regions: ["World"],
    version: "4.04",
    installDirectory: "/var/home/bazzite/Games/lutris/the-witcher-3",
    installSizeBytes: 58411555225,
    communityScore: 96,
    criticScore: 94,
    userScore: 98,
    description: "<p>You are Geralt of Rivia, mercenary monster slayer. Synchronized from Bazzite Lutris SQLite database (`~/.local/share/lutris/pga.db`) using UMU-Launcher and DX12 FSR2 pipeline.</p>",
    notes: "Blood and Wine expansion started. Ludusavi Playnite extension syncs saves to Nextcloud.",
    links: [{ name: "Official Site", url: "https://www.thewitcher.com" }],
    bazziteConfig: {
      runnerType: "UMU-Launcher",
      protonVersion: "GE-Proton9-20",
      winePrefix: "/var/home/bazzite/Games/lutris/the-witcher-3/pfx",
      umuGameId: "umu-292030",
      executablePath: "/var/home/bazzite/Games/lutris/the-witcher-3/bin/x64_dx12/witcher3.exe",
      launchArgs: "--launcher-skip",
      gamescope: {
        enabled: true,
        internalWidth: 1280,
        internalHeight: 800,
        outputWidth: 1920,
        outputHeight: 1080,
        upscaler: "fsr",
        fsrSharpness: 2,
        hdrEnabled: true,
        fpsLimit: 60
      },
      performance: {
        mangohudEnabled: true,
        mangohudPreset: "fps",
        gamemodeEnabled: true,
        dxvkAsync: true,
        envVars: ""
      },
      controller: {
        steamInputProfile: "Gamepad Standard",
        deckyTdpLimitWatts: 15,
        protonDbTier: "Platinum"
      }
    },
    addonData: {
      hltbMainHours: 51,
      hltbCompletionistHours: 173,
      achievementsUnlocked: 68,
      achievementsTotal: 78,
      ludusaviBackedUp: true
    }
  },
  {
    id: "metroid-prime-emudeck",
    name: "Metroid Prime (EmuDeck / PrimeHack)",
    canonicalTitle: "Metroid Prime",
    coverImage: IMG_METROID,
    backgroundImage: IMG_METROID,
    icon: "/assets/applogo.png",
    isInstalled: true,
    favorite: true,
    hidden: false,
    playtime: 50400,
    // 14 hours
    playCount: 15,
    lastActivity: "2026-11-30",
    added: "2024-06-12",
    releaseDate: "2002-11-17",
    completionStatus: "Playing",
    library: "EmuDeck",
    source: "EmuDeck SRM / Dolphin Flatpak",
    platforms: ["Nintendo GameCube"],
    genres: ["Action", "Adventure", "Shooter"],
    developers: ["Retro Studios"],
    publishers: ["Nintendo"],
    categories: ["Emulation", "Metroidvania", "Bazzite Verified"],
    tags: ["First-Person Adventure", "Sci-Fi", "EmuDeck"],
    features: ["Single Player", "PrimeHack Dual-Stick & Gyro"],
    series: ["Metroid"],
    ageRatings: ["ESRB T"],
    regions: ["North America"],
    version: "Rev 0 (GM8E01)",
    installDirectory: "/var/home/bazzite/Emulation/roms/gc",
    installSizeBytes: 1457520640,
    communityScore: 96,
    criticScore: 97,
    userScore: 96,
    description: "<p>Step into the suit of bounty hunter Samus Aran on Tallon IV. Managed by Playnite EmuDeck Scanner using Bazzite Flatpak PrimeHack (`io.github.shiiion.primehack`) and Steam Input gyro aiming.</p>",
    notes: "Configured with 3x internal resolution (1080p) and Vulkan backend.",
    links: [{ name: "EmuDeck Wiki", url: "https://emudeck.github.io" }],
    emulatorProfile: "EmuDeck Dolphin / PrimeHack (Flatpak)",
    romPath: "/var/home/bazzite/Emulation/roms/gc/Metroid Prime (USA).rvz",
    bazziteConfig: {
      runnerType: "EmuDeck",
      protonVersion: "System Native",
      winePrefix: "",
      umuGameId: "",
      executablePath: "flatpak run io.github.shiiion.primehack",
      launchArgs: "-b -e",
      gamescope: {
        enabled: false,
        internalWidth: 1280,
        internalHeight: 800,
        outputWidth: 1280,
        outputHeight: 800,
        upscaler: "linear",
        fsrSharpness: 0,
        hdrEnabled: false,
        fpsLimit: 60
      },
      performance: {
        mangohudEnabled: true,
        mangohudPreset: "battery",
        gamemodeEnabled: true,
        dxvkAsync: false,
        envVars: ""
      },
      controller: {
        steamInputProfile: "Flick Stick",
        deckyTdpLimitWatts: 9,
        protonDbTier: "Native"
      }
    },
    addonData: {
      hltbMainHours: 14,
      hltbCompletionistHours: 18,
      achievementsUnlocked: 41,
      achievementsTotal: 45,
      ludusaviBackedUp: true
    }
  },
  {
    id: "shattered-pixel-flatpak",
    name: "Shattered Pixel Dungeon",
    canonicalTitle: "Shattered Pixel Dungeon",
    coverImage: "/assets/DesignCover.jpg",
    backgroundImage: "/assets/DesignBackground.jpg",
    icon: "/assets/applogo.png",
    isInstalled: true,
    favorite: false,
    hidden: false,
    playtime: 43200,
    // 12 hours
    playCount: 29,
    lastActivity: "2026-11-25",
    added: "2024-08-01",
    releaseDate: "2014-08-05",
    completionStatus: "Played",
    library: "Flatpak",
    source: "Bazzite Flathub System",
    platforms: ["Linux Native (Flatpak)"],
    additionalOwnedCopies: [
      {
        library: "itch.io",
        platform: "Linux Native JAR / itch.io",
        isInstalled: false,
        runnerType: "Itch-Sandbox"
      },
      {
        library: "Waydroid",
        platform: "Android (F-Droid / Waydroid)",
        isInstalled: true,
        runnerType: "Waydroid"
      }
    ],
    genres: ["Roguelike", "RPG"],
    developers: ["Shattered Pixel"],
    publishers: ["Shattered Pixel"],
    categories: ["Roguelikes", "Handheld Perfect"],
    tags: ["Turn-Based", "Dungeon Crawler", "Open Source"],
    features: ["Single Player", "Touch & Controller Support"],
    series: ["Pixel Dungeon"],
    ageRatings: ["PEGI 7"],
    regions: ["World"],
    version: "2.5.2",
    installDirectory: "/var/lib/flatpak/app/com.shatteredpixel.shatteredpixeldungeon",
    installSizeBytes: 184549376,
    communityScore: 94,
    criticScore: 88,
    userScore: 95,
    description: "<p>Traditional roguelike dungeon crawler packaged natively on Bazzite via Flathub (`com.shatteredpixel.shatteredpixeldungeon`).</p>",
    notes: "6-challenge amulet run completed on Bazzite handheld mode.",
    links: [{ name: "Flathub", url: "https://flathub.org" }],
    bazziteConfig: {
      runnerType: "Flatpak",
      protonVersion: "System Native",
      winePrefix: "",
      umuGameId: "",
      executablePath: "com.shatteredpixel.shatteredpixeldungeon",
      launchArgs: "",
      gamescope: {
        enabled: false,
        internalWidth: 1280,
        internalHeight: 800,
        outputWidth: 1280,
        outputHeight: 800,
        upscaler: "pixel",
        fsrSharpness: 0,
        hdrEnabled: false,
        fpsLimit: 60
      },
      performance: {
        mangohudEnabled: false,
        mangohudPreset: "fps",
        gamemodeEnabled: false,
        dxvkAsync: false,
        envVars: ""
      },
      controller: {
        steamInputProfile: "Mouse & Trackpad",
        deckyTdpLimitWatts: 5,
        protonDbTier: "Native"
      }
    },
    addonData: {
      hltbMainHours: 16,
      hltbCompletionistHours: 85,
      achievementsUnlocked: 22,
      achievementsTotal: 30,
      ludusaviBackedUp: true
    }
  },
  {
    id: "waydroid-deadcells-android",
    name: "Dead Cells",
    canonicalTitle: "Dead Cells",
    coverImage: IMG_CYBERPUNK,
    backgroundImage: IMG_CYBERPUNK,
    icon: "/assets/applogo.png",
    isInstalled: true,
    favorite: false,
    hidden: false,
    playtime: 28800,
    // 8 hours
    playCount: 14,
    lastActivity: "2026-11-18",
    added: "2024-09-10",
    releaseDate: "2020-06-03",
    completionStatus: "Playing",
    library: "Waydroid",
    source: "Bazzite Waydroid LXC Container",
    platforms: ["Android (Waydroid x86_64 / libndk)"],
    additionalOwnedCopies: [
      {
        library: "Steam",
        platform: "Linux Native (ELF x86_64)",
        isInstalled: true,
        runnerType: "Native-Linux",
        installDirectory: "/var/home/bazzite/.local/share/Steam/steamapps/common/Dead Cells"
      },
      {
        library: "Epic Games Launcher",
        platform: "Windows (Proton / UMU)",
        isInstalled: false,
        runnerType: "Epic-Launcher-UMU"
      }
    ],
    genres: ["Action", "Roguelike", "Metroidvania"],
    developers: ["Motion Twin", "Playdigious"],
    publishers: ["Playdigious"],
    categories: ["Waydroid Android", "Handheld Perfect"],
    tags: ["Fast-Paced", "2D Action", "Waydroid"],
    features: ["Single Player", "Controller Passthrough"],
    series: ["Dead Cells"],
    ageRatings: ["PEGI 16"],
    regions: ["World"],
    version: "3.3.15-android",
    installDirectory: "/var/lib/waydroid/data/app/com.playdigious.deadcells.mobile",
    installSizeBytes: 1124073472,
    communityScore: 91,
    criticScore: 90,
    userScore: 92,
    description: "<p>Running inside Bazzite’s pre-configured <strong>Waydroid</strong> container (`ujust setup-waydroid`) with hardware Vulkan redirection and Xbox/Steam Input controller passthrough.</p>",
    notes: "Waydroid cage session launches seamlessly inside Gamescope.",
    links: [{ name: "Bazzite Waydroid Docs", url: "https://docs.bazzite.gg" }],
    bazziteConfig: {
      runnerType: "Waydroid",
      protonVersion: "Waydroid LineageOS 20",
      winePrefix: "",
      umuGameId: "",
      executablePath: "com.playdigious.deadcells.mobile",
      launchArgs: "",
      gamescope: {
        enabled: true,
        internalWidth: 1280,
        internalHeight: 800,
        outputWidth: 1280,
        outputHeight: 800,
        upscaler: "linear",
        fsrSharpness: 0,
        hdrEnabled: false,
        fpsLimit: 60
      },
      performance: {
        mangohudEnabled: false,
        mangohudPreset: "battery",
        gamemodeEnabled: true,
        dxvkAsync: false,
        envVars: ""
      },
      controller: {
        steamInputProfile: "Gamepad Standard",
        deckyTdpLimitWatts: 8,
        protonDbTier: "Native"
      }
    },
    addonData: {
      hltbMainHours: 14,
      hltbCompletionistHours: 90,
      achievementsUnlocked: 19,
      achievementsTotal: 54,
      ludusaviBackedUp: false
    }
  }
];
const INITIAL_PRESETS = [
  {
    id: "preset-all",
    name: "All Bazzite Games",
    settings: {
      isInstalledOnly: false,
      isUninstalledOnly: false,
      favoriteOnly: false,
      multiPlatformOnly: false,
      libraries: [],
      runners: [],
      platforms: [],
      genres: [],
      completionStatuses: []
    },
    grouping: "None",
    sorting: "Name",
    sortAsc: true
  },
  {
    id: "preset-multi-platform",
    name: "Owned on Multiple Platforms",
    settings: {
      isInstalledOnly: false,
      isUninstalledOnly: false,
      favoriteOnly: false,
      multiPlatformOnly: true,
      libraries: [],
      runners: [],
      platforms: [],
      genres: [],
      completionStatuses: []
    },
    grouping: "None",
    sorting: "Playtime",
    sortAsc: false
  },
  {
    id: "preset-itch-epic",
    name: "itch.io & Epic Native",
    settings: {
      isInstalledOnly: false,
      isUninstalledOnly: false,
      favoriteOnly: false,
      multiPlatformOnly: false,
      libraries: ["itch.io", "Epic Games Launcher"],
      runners: [],
      platforms: [],
      genres: [],
      completionStatuses: []
    },
    grouping: "Library",
    sorting: "LastActivity",
    sortAsc: false
  },
  {
    id: "preset-proton-umu",
    name: "Proton-GE & UMU",
    settings: {
      isInstalledOnly: false,
      isUninstalledOnly: false,
      favoriteOnly: false,
      multiPlatformOnly: false,
      libraries: [],
      runners: ["GE-Proton", "UMU-Launcher", "Epic-Launcher-UMU"],
      platforms: [],
      genres: [],
      completionStatuses: []
    },
    grouping: "Runner",
    sorting: "Playtime",
    sortAsc: false
  },
  {
    id: "preset-emudeck-waydroid",
    name: "EmuDeck & Waydroid",
    settings: {
      isInstalledOnly: false,
      isUninstalledOnly: false,
      favoriteOnly: false,
      multiPlatformOnly: false,
      libraries: ["EmuDeck", "Waydroid"],
      runners: [],
      platforms: [],
      genres: [],
      completionStatuses: []
    },
    grouping: "Library",
    sorting: "Name",
    sortAsc: true
  }
];
const INITIAL_EMULATORS = [
  {
    id: "emu-emudeck-dolphin",
    name: "EmuDeck Dolphin / PrimeHack (Flatpak)",
    builtInId: "Dolphin",
    installDir: "/var/lib/flatpak/app/org.DolphinEmu.dolphin-emu",
    executable: "flatpak run org.DolphinEmu.dolphin-emu",
    arguments: '-b -e "{ImagePath}"',
    supportedPlatforms: ["Nintendo GameCube", "Nintendo Wii"],
    imageExtensions: ["iso", "gcz", "rvz", "wbfs", "ciso"]
  },
  {
    id: "emu-emudeck-pcsx2",
    name: "EmuDeck PCSX2-Qt (AppImage)",
    builtInId: "PCSX2",
    installDir: "/var/home/bazzite/Applications",
    executable: "/var/home/bazzite/Applications/pcsx2-Qt.AppImage",
    arguments: '-fullscreen -nogui "{ImagePath}"',
    supportedPlatforms: ["Sony PlayStation 2"],
    imageExtensions: ["iso", "chd", "bin", "cso"]
  },
  {
    id: "emu-emudeck-rpcs3",
    name: "EmuDeck RPCS3 (AppImage)",
    builtInId: "RPCS3",
    installDir: "/var/home/bazzite/Applications",
    executable: "/var/home/bazzite/Applications/rpcs3.AppImage",
    arguments: '--no-gui "{ImagePath}"',
    supportedPlatforms: ["Sony PlayStation 3"],
    imageExtensions: ["sfb", "bin"]
  },
  {
    id: "emu-retroarch-flatpak",
    name: "RetroArch Linux (Flathub / EmuDeck)",
    builtInId: "RetroArch",
    installDir: "/var/lib/flatpak/app/org.libretro.RetroArch",
    executable: "flatpak run org.libretro.RetroArch",
    arguments: '-L ~/.var/app/org.libretro.RetroArch/config/retroarch/cores/snes9x_libretro.so "{ImagePath}"',
    supportedPlatforms: ["Super Nintendo (SNES)", "Sega Genesis", "Nintendo 64", "Game Boy Advance"],
    imageExtensions: ["sfc", "smc", "md", "z64", "gba", "zip"]
  }
];
const INITIAL_ADDONS = [
  {
    id: "ItchIoLibrary_Bazzite",
    name: "itch.io Client Library Plugin (Butler DB)",
    author: "Playnite Official / Bazzite Port",
    version: "2.14.0",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "LibraryPlugin",
    description: "Reads ~/.config/itch/db/butler.db and ~/.config/itch/apps/* to import indie Linux native binaries, HTML5 packages, and Proton titles from the itch.io client.",
    linuxPath: "~/.config/itch/db/butler.db",
    extensionYaml: `Id: ItchIoLibrary_Bazzite
Name: itch.io library integration
Author: Playnite
Version: 2.14.0
Module: ItchLibrary.dll
Type: GameLibrary`,
    installed: true,
    enabled: true,
    sourceKey: "itch.io"
  },
  {
    id: "EpicGamesLauncher_NativeUMU",
    name: "Native Epic Games Launcher Plugin (UMU Prefix)",
    author: "Playnite Official / Bazzite Port",
    version: "2.19.2",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "LibraryPlugin",
    description: "Parses ProgramData/Epic/UnrealEngineLauncher/LauncherInstalled.dat inside your Bazzite UMU/Proton prefix and launches games via EpicGamesLauncher.exe with EOS overlay support.",
    linuxPath: "~/Games/epic-games-store/drive_c/ProgramData/Epic/UnrealEngineLauncher/LauncherInstalled.dat",
    extensionYaml: `Id: EpicLibrary_NativeUMU
Name: Epic Games Launcher (Native UMU)
Author: Playnite
Version: 2.19.2
Module: EpicLibrary.dll
Type: GameLibrary`,
    installed: true,
    enabled: true,
    sourceKey: "Epic Games Launcher"
  },
  {
    id: "Builtin_SteamLibrary_Linux",
    name: "Steam Linux & Proton VDF Integration",
    author: "Playnite Official",
    version: "2.21.0",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "LibraryPlugin",
    description: "Scans ~/.local/share/Steam/steamapps/libraryfolders.vdf, appmanifest_*.acf, and compatdata Proton prefixes.",
    linuxPath: "~/.local/share/Steam/steamapps/libraryfolders.vdf",
    extensionYaml: `Id: Builtin_SteamLibrary
Name: Steam library integration
Author: Playnite
Version: 2.21.0
Module: SteamLibrary.dll
Type: GameLibrary`,
    installed: true,
    enabled: true,
    sourceKey: "Steam"
  },
  {
    id: "HeroicGogEpic_Bazzite",
    name: "Heroic Games Launcher Integration (GOG / Epic / Amazon)",
    author: "Bazzite Community",
    version: "1.8.4",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PowerShell Core (pwsh-linux)",
    type: "LibraryPlugin",
    description: "Synchronizes installed GOG, Epic, and Nile games from Heroic Flatpak (~/.var/app/com.heroicgameslauncher.hgl/config/heroic).",
    linuxPath: "~/.var/app/com.heroicgameslauncher.hgl/config/heroic/installed.json",
    extensionYaml: `Id: HeroicLibrary_Pwsh
Name: Heroic Games Launcher
Author: Bazzite Community
Version: 1.8.4
Module: HeroicLibrary.psm1
Type: Script`,
    installed: true,
    enabled: true,
    sourceKey: "Heroic"
  },
  {
    id: "LutrisPga_Bazzite",
    name: "Lutris SQLite Database & UMU Bridge",
    author: "Playnite Linux Team",
    version: "1.6.1",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "LibraryPlugin",
    description: "Imports games, Wine/UMU prefixes, and runner YAML configs directly from ~/.local/share/lutris/pga.db.",
    linuxPath: "~/.local/share/lutris/pga.db",
    extensionYaml: `Id: LutrisLibrary_Linux
Name: Lutris Library Integration
Author: Playnite Linux
Version: 1.6.1
Module: LutrisLibrary.dll
Type: GameLibrary`,
    installed: true,
    enabled: true,
    sourceKey: "Lutris"
  },
  {
    id: "WaydroidDistrobox_Bazzite",
    name: "Bazzite Waydroid, Flatpak, Distrobox & AppImage Scanner",
    author: "Universal Blue / Bazzite",
    version: "1.4.0",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "Bazzite Native Bridge",
    type: "LibraryPlugin",
    description: "Detects Android games in Waydroid LXC containers, Flathub gaming packages, Distrobox exported binaries, and ~/Applications/*.AppImage.",
    linuxPath: "/var/lib/waydroid/data/app & ~/Applications",
    extensionYaml: `Id: BazziteContainers_Plugin
Name: Bazzite Containers & AppImage
Author: Universal Blue
Version: 1.4.0
Module: BazziteScanner.dll
Type: GameLibrary`,
    installed: true,
    enabled: true,
    sourceKey: "Waydroid"
  },
  {
    id: "SuccessStory_PlaynitePext",
    name: "SuccessStory Achievements (.pext Compatible)",
    author: "Lacro59",
    version: "3.3.2",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "GenericPlugin",
    description: "Original Playnite .pext plugin running via PlayniteSDK Mono/Linux shim. Displays Steam, GOG, Epic, and RetroAchievements progress directly in game details.",
    linuxPath: "~/.config/playnite/Extensions/SuccessStory_cebe6d32",
    extensionYaml: `Id: playnite-successstory-plugin
Name: SuccessStory
Author: Lacro59
Version: 3.3.2
Module: SuccessStory.dll
Type: GenericPlugin`,
    installed: true,
    enabled: true
  },
  {
    id: "HowLongToBeat_PlaynitePext",
    name: "HowLongToBeat Integration (.pext Compatible)",
    author: "Lacro59",
    version: "3.2.5",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "GenericPlugin",
    description: "Original Playnite .pext plugin displaying Main Story and Completionist time bars inside Details View via PlayniteSDK IPlayniteAPI bridge.",
    linuxPath: "~/.config/playnite/Extensions/HowLongToBeat_e08cd51f",
    extensionYaml: `Id: playnite-howlongtobeat-plugin
Name: HowLongToBeat
Author: Lacro59
Version: 3.2.5
Module: HowLongToBeat.dll
Type: GenericPlugin`,
    installed: true,
    enabled: true
  },
  {
    id: "DuplicateHider_PlaynitePext",
    name: "DuplicateHider Multi-Platform Merger (.pext Compatible)",
    author: "felixkmh",
    version: "3.12.0",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "GenericPlugin",
    description: "Groups and cross-references duplicate games owned across multiple libraries (Steam, itch.io, Epic, Heroic, Lutris, Waydroid) so you can view and switch platforms at a glance.",
    linuxPath: "~/.config/playnite/Extensions/DuplicateHider_f8a01b24",
    extensionYaml: `Id: DuplicateHider_Plugin
Name: DuplicateHider
Author: felixkmh
Version: 3.12.0
Module: DuplicateHider.dll
Type: GenericPlugin`,
    installed: true,
    enabled: true
  },
  {
    id: "LudusaviBackup_PlaynitePext",
    name: "Ludusavi Cloud & Btrfs Save Backup (.pext)",
    author: "mtkennerly",
    version: "0.18.0",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PowerShell Core (pwsh-linux)",
    type: "ScriptExtension",
    description: "Automatically backs up game saves across Proton prefixes, itch.io, and EmuDeck on game exit using the native Linux Ludusavi binary.",
    linuxPath: "~/.config/playnite/Extensions/ludusavi-playnite",
    extensionYaml: `Id: ludusavi-playnite
Name: Ludusavi Save Backup
Author: mtkennerly
Version: 0.18.0
Module: LudusaviPlaynite.psm1
Type: Script`,
    installed: true,
    enabled: true
  },
  {
    id: "DefaultDesktop_PlaynitePthm",
    name: "Playnite 10 Default Classic Theme (.pthm)",
    author: "Josef Nemec (Playnite Official)",
    version: "2.6.0",
    sdkVersion: "2.6.0",
    packageFormat: ".pthm",
    runtimeBridge: "XAML Theme Translator",
    type: "ThemeDesktop",
    description: "Official Playnite 10 Desktop & Fullscreen default theme translated from Themes/Desktop/Default/Constants.xaml (#0D1225 dark navy & #55CDFF cyan).",
    linuxPath: "~/.config/playnite/Themes/Desktop/Default",
    extensionYaml: `Id: Playnite_Default_Desktop_Theme
Name: Default
Author: Playnite
Version: 2.6.0
ThemeApiVersion: 2.6.0
Mode: Desktop`,
    constantsXaml: `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Color x:Key="MainColorDarkColor">#FF0D1225</Color>
    <Color x:Key="WindowBackgourndTopColor">#FF202b4d</Color>
    <Color x:Key="MainColor">#FF2C3A67</Color>
    <Color x:Key="GridItemBackgroundColor">#FF151e3d</Color>
    <Color x:Key="PopupBackgroundColor">#FF171e26</Color>
    <Color x:Key="PopupBorderColor">#FF3e6184</Color>
    <Color x:Key="GlyphColor">#FF55CDFF</Color>
</ResourceDictionary>`,
    themePalette: {
      mainColorDark: "#0D1225",
      windowBgTop: "#202b4d",
      mainColor: "#2C3A67",
      gridItemBg: "#151e3d",
      popupBg: "#171e26",
      popupBorder: "#3e6184",
      glyphAccent: "#55CDFF"
    },
    installed: true,
    enabled: true
  },
  {
    id: "Helium_PlaynitePthm",
    name: "Helium Desktop Theme (.pthm)",
    author: "darklinkpower",
    version: "1.52.0",
    sdkVersion: "2.6.0",
    packageFormat: ".pthm",
    runtimeBridge: "XAML Theme Translator",
    type: "ThemeDesktop",
    description: "Popular Playnite community .pthm theme by darklinkpower featuring an obsidian slate surface (#10131c) and electric periwinkle glyphs (#7aa2f7).",
    linuxPath: "~/.config/playnite/Themes/Desktop/Helium_8b12c9",
    extensionYaml: `Id: Helium_8b12c9
Name: Helium
Author: darklinkpower
Version: 1.52.0
ThemeApiVersion: 2.6.0
Mode: Desktop`,
    constantsXaml: `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Color x:Key="MainColorDarkColor">#FF10131C</Color>
    <Color x:Key="WindowBackgourndTopColor">#FF1D2335</Color>
    <Color x:Key="MainColor">#FF29324E</Color>
    <Color x:Key="GridItemBackgroundColor">#FF171C2B</Color>
    <Color x:Key="PopupBackgroundColor">#FF141824</Color>
    <Color x:Key="PopupBorderColor">#FF41507B</Color>
    <Color x:Key="GlyphColor">#FF7AA2F7</Color>
</ResourceDictionary>`,
    themePalette: {
      mainColorDark: "#10131C",
      windowBgTop: "#1D2335",
      mainColor: "#29324E",
      gridItemBg: "#171C2B",
      popupBg: "#141824",
      popupBorder: "#41507B",
      glyphAccent: "#7AA2F7"
    },
    installed: true,
    enabled: false
  },
  {
    id: "eMixedNiteMC_PlaynitePthm",
    name: "eMixedNiteMC Desktop Theme (.pthm)",
    author: "McClintock / Playnite Community",
    version: "2.18.0",
    sdkVersion: "2.6.0",
    packageFormat: ".pthm",
    runtimeBridge: "XAML Theme Translator",
    type: "ThemeDesktop",
    description: "High-contrast carbon & emerald neon Playnite .pthm theme with full support for SuccessStory and HowLongToBeat telemetry.",
    linuxPath: "~/.config/playnite/Themes/Desktop/eMixedNiteMC",
    extensionYaml: `Id: eMixedNiteMC_Theme
Name: eMixedNiteMC
Author: McClintock
Version: 2.18.0
ThemeApiVersion: 2.6.0
Mode: Desktop`,
    constantsXaml: `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Color x:Key="MainColorDarkColor">#FF0A1412</Color>
    <Color x:Key="WindowBackgourndTopColor">#FF132A24</Color>
    <Color x:Key="MainColor">#FF1D4037</Color>
    <Color x:Key="GridItemBackgroundColor">#FF10211C</Color>
    <Color x:Key="PopupBackgroundColor">#FF0E1B17</Color>
    <Color x:Key="PopupBorderColor">#FF2B6354</Color>
    <Color x:Key="GlyphColor">#FF38EF7D</Color>
</ResourceDictionary>`,
    themePalette: {
      mainColorDark: "#0A1412",
      windowBgTop: "#132A24",
      mainColor: "#1D4037",
      gridItemBg: "#10211C",
      popupBg: "#0E1B17",
      popupBorder: "#2B6354",
      glyphAccent: "#38EF7D"
    },
    installed: true,
    enabled: false
  },
  {
    id: "BazziteDeckOS_PlaynitePthm",
    name: "Bazzite Atomic Purple & Deck Theme (.pthm)",
    author: "Universal Blue / Bazzite Community",
    version: "1.4.0",
    sdkVersion: "2.6.0",
    packageFormat: ".pthm",
    runtimeBridge: "XAML Theme Translator",
    type: "ThemeDesktop",
    description: "Custom Bazzite & SteamOS inspired .pthm theme matching Universal Blue atomic purple (#130F24 / #A87FFB).",
    linuxPath: "~/.config/playnite/Themes/Desktop/BazziteDeckOS",
    extensionYaml: `Id: BazziteDeckOS_Theme
Name: Bazzite Atomic Purple
Author: Universal Blue
Version: 1.4.0
ThemeApiVersion: 2.6.0
Mode: Desktop`,
    constantsXaml: `<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml">
    <Color x:Key="MainColorDarkColor">#FF130F24</Color>
    <Color x:Key="WindowBackgourndTopColor">#FF241B46</Color>
    <Color x:Key="MainColor">#FF342763</Color>
    <Color x:Key="GridItemBackgroundColor">#FF1B1533</Color>
    <Color x:Key="PopupBackgroundColor">#FF17122B</Color>
    <Color x:Key="PopupBorderColor">#FF5943A6</Color>
    <Color x:Key="GlyphColor">#FFA87FFB</Color>
</ResourceDictionary>`,
    themePalette: {
      mainColorDark: "#130F24",
      windowBgTop: "#241B46",
      mainColor: "#342763",
      gridItemBg: "#1B1533",
      popupBg: "#17122B",
      popupBorder: "#5943A6",
      glyphAccent: "#A87FFB"
    },
    installed: true,
    enabled: false
  }
];
const INITIAL_NOTIFICATIONS = [
  {
    id: "notif-bazzite-1",
    text: "Bazzite Library Sync finished: 8 canonical titles (18 total cross-platform copies) indexed across Steam, itch.io client, Native Epic Games Launcher (UMU), Heroic, Lutris, Flatpak, EmuDeck, and Waydroid.",
    type: "Info",
    timestamp: "Just now"
  },
  {
    id: "notif-addons-2",
    text: "PlayniteSDK Linux Bridge loaded 10 .pext/.pthm add-ons (DuplicateHider, SuccessStory, HowLongToBeat, Ludusavi, itch.io, Native Epic UMU).",
    type: "Update",
    timestamp: "2m ago"
  }
];

export { INITIAL_GAMES, INITIAL_PRESETS, INITIAL_EMULATORS, INITIAL_ADDONS, INITIAL_NOTIFICATIONS };
