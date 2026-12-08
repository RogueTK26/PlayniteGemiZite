import type { Game } from '../types/playnite';

const INITIAL_GAMES: Game[] = [];

const INITIAL_PRESETS = [
  {
    id: "preset-all",
    name: "All Games",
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
    id: "preset-crossplay-split",
    name: "Cross-Play & Storefront Splits",
    settings: {
      isInstalledOnly: false,
      isUninstalledOnly: false,
      favoriteOnly: false,
      multiPlatformOnly: false,
      crossPlayOnly: true,
      libraries: [],
      runners: [],
      platforms: [],
      genres: [],
      completionStatuses: []
    },
    grouping: "CrossPlayTier",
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
    name: "SuccessStory Achievements (.pext)",
    author: "Lacro59",
    version: "3.3.2",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "GenericPlugin",
    description: "Displays Steam, GOG, Epic, and RetroAchievements progress directly in game details.",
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
    name: "HowLongToBeat Integration (.pext)",
    author: "Lacro59",
    version: "3.2.5",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "GenericPlugin",
    description: "Displays Main Story and Completionist time bars inside Details View.",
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
    name: "DuplicateHider Multi-Platform Merger (.pext)",
    author: "felixkmh",
    version: "3.12.0",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PlayniteSDK .NET/Mono Shim",
    type: "GenericPlugin",
    description: "Groups and cross-references duplicate games owned across multiple libraries so you can view and switch platforms at a glance.",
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
    name: "Ludusavi Cloud & Save Backup (.pext)",
    author: "mtkennerly",
    version: "0.18.0",
    sdkVersion: "6.11.0",
    packageFormat: ".pext",
    runtimeBridge: "PowerShell Core (pwsh-linux)",
    type: "ScriptExtension",
    description: "Automatically backs up game saves across Proton prefixes, itch.io, and EmuDeck on game exit.",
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
    description: "High-contrast carbon & emerald neon Playnite .pthm theme with full support for SuccessStory and HowLongToBeat.",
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
    text: "PlayniteGemiZite ready: Scan installed games, add games manually, import libraries, or sync across devices.",
    type: "Info",
    timestamp: "Just now"
  }
];

export { INITIAL_GAMES, INITIAL_PRESETS, INITIAL_EMULATORS, INITIAL_ADDONS, INITIAL_NOTIFICATIONS };
