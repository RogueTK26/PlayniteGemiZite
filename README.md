# PlayniteGemiZite (`RogueTK26/PlayniteGemiZite`) — Native Linux, Bazzite & Android Edition

> **🏷️ Why "PlayniteGemiZite"?**
> **`PlayniteGemiZite`** is a portmanteau of **`Playnite` + `Gemini` + `Bazzite`** — honoring **[Playnite](https://github.com/JosefNemec/Playnite)** (Josef Nemec's open-source game library manager), **Google Gemini** (the AI models that autonomously engineered this Linux, Bazzite, and Android port end-to-end), and **[Bazzite](https://bazzite.gg/)** (the lead Fedora Atomic gaming OS for desktops and handhelds, alongside support for 22 additional Linux distributions and Android phones, tablets, and handhelds).

An open-source video game library manager and launcher with support for 3rd-party Linux, Bazzite, and Android libraries like **Steam**, **itch.io**, **Native Epic Games Launcher**, **Heroic (GOG/Epic/Amazon)**, **Lutris**, **Nintendo Digital Shops (Wii/DSi → Switch 2)**, **Android Installed Games & Emulators**, **Flatpak**, **EmuDeck / RetroArch**, **Waydroid**, and **Distrobox**, providing unified **Linux Desktop**, **Gamescope Handheld**, **Android Material 3 Hub**, and **Android Console Launcher** interfaces with full cross-device **Backup, Restore & Policy-Driven Sync**.

*If you find Playnite useful, please consider supporting the original creator and lead developer **[Josef Nemec on Patreon](https://www.patreon.com/playnite)**.*

> **⬇️ [1-Click Public Downloads — Tagged `v10.91.0` GitHub Release](https://github.com/RogueTK26/PlayniteGemiZite/releases/tag/v10.91.0)** (No GitHub login required):
> - **Bazzite / SteamOS / Flatpak**: [`playnite-bazzite.flatpak`](https://github.com/RogueTK26/PlayniteGemiZite/releases/download/v10.91.0/playnite-bazzite.flatpak)
> - **Universal Linux Portable AppImage (`x86_64`)**: [`PlayniteGemiZite-10.90.1-x86_64.AppImage`](https://github.com/RogueTK26/PlayniteGemiZite/releases/download/v10.91.0/PlayniteGemiZite-10.90.1-x86_64.AppImage)
> - **Android Universal Phone / Tablet / Handheld APK**: [`PlayniteGemiZite-10.91.0-Android-universal.apk`](https://github.com/RogueTK26/PlayniteGemiZite/releases/download/v10.91.0/PlayniteGemiZite-10.91.0-Android-universal.apk)
> - **📄 [Full Changelog & Developer Architecture Guide (`CHANGELOG.md`)](./CHANGELOG.md)**

### 📸 UI Screenshots: Linux Desktop, Bazzite Gamescope Handheld & Android Material 3

| 1. Linux & Bazzite Desktop Library (`gamescope` + `umu-run` Synthesizer) | 2. Bazzite Gamescope Handheld & Console Carousel Mode | 3. Android Phone & Tablet Material 3 Hub (GOG/Steam/Epic OAuth Scanner) |
| :---: | :---: | :---: |
| ![Linux & Bazzite Desktop Mode](./media/screenshot-desktop-library.svg) | ![Gamescope Handheld Mode](./media/screenshot-gamescope-handheld.svg) | ![Android Material 3 Hub](./media/screenshot-android-material3.svg) |

---

## 🤖 100% Autonomous AI Engineering Attribution & Community Notice

Please read the following before using, forking, or contributing to **`RogueTK26/PlayniteGemiZite`**:

1. **100% Autonomously Engineered by AI**:
   - This entire Linux, Bazzite & Android port (`PlayniteGemiZite` = `Playnite` + `Gemini` + `Bazzite`) was **not** merely "AI-assisted"—100% of the architecture, WPF/XAML-to-Linux Web/Wayland UI port, adaptive Android Phone/Tablet/Handheld Capacitor + Kotlin APK, on-device ML Kit Camera OCR, symmetrical Google Drive / Nextcloud / Linux LAN Backup & Opportunistic Sync engine, live `.pthm` `Constants.xaml`-to-CSS Theme Translator & Android Theme Adapter, Bazzite `gamescope`/`umu-run` command synthesizer, `.pext` add-on compatibility shims, multi-platform ownership matrix exporter, and automated CI/CD packaging (`.flatpak`, `.AppImage`, `.deb`, `.rpm`, `.pkg.tar.zst`, and `.apk`) was **autonomously engineered end-to-end by AI**:
     - **AI Engine & Platform**: Google AI Studio Build
     - **Repository**: [`https://github.com/RogueTK26/PlayniteGemiZite`](https://github.com/RogueTK26/PlayniteGemiZite) (forked from [`JosefNemec/Playnite`](https://github.com/JosefNemec/Playnite))
   - Experienced **C# / .NET**, **Linux / Flatpak**, **Android / Kotlin**, and **TypeScript** developers are warmly invited to audit the code, submit improvements, or adapt any of these modules for the upcoming cross-platform **Playnite 11** rewrite.

2. **Unofficial Fork — Keep Upstream Playnite Separate**:
   - **PlayniteGemiZite** is an **unofficial, standalone fork** and is **not** affiliated with or endorsed by **Josef Nemec** or the official Playnite project ([https://github.com/JosefNemec/Playnite](https://github.com/JosefNemec/Playnite)).
   - **Please DO NOT report bugs, Linux/Flatpak/Android issues, or support questions from this fork to the official Playnite GitHub, Discord, or Reddit.** Keep all issues and discussions inside `RogueTK26/PlayniteGemiZite` so we never create noise or extra work for upstream maintainers.

3. **Security, Privacy & Credential Handling**:
   - Playnite itself doesn't store any user information on external servers, and you generally don't need to provide any account credentials to import installed games. All game library data is stored locally on your device.
   - Cloud backup (Google Drive or self-hosted Nextcloud) is 100% optional and user-owned: each user signs into their own personal Google account (least-privilege `drive.file` scope, in-memory access token) or self-hosted Nextcloud App Password. Zero personal accounts or API keys are hardcoded.
   - While this repository has been audited to contain **zero hardcoded personal paths, API keys, or session tokens** (see [`SECURITY.md`](./SECURITY.md)), users should always review the source, Android manifest, and Flatpak sandbox permissions (`flatpak/link.playnite.PlayniteBazzite.yml`) with standard caution.

4. **Maintenance Boundaries ("As-Is" Snapshot)**:
   - This repository is shared **"as-is"** under the MIT License as a working snapshot demonstrating a complete, AI-built native Linux, Bazzite, and Android port for the community to use, fork, and build upon.

---

## 🐧 Linux & Bazzite Edition (Lead Platform — 23 Linux Distributions)

PlayniteGemiZite brings the full Playnite 10 Desktop & Fullscreen experience to **Bazzite** (Fedora Atomic / Universal Blue gaming OS), **SteamOS 3 (Holo)**, **Manjaro**, **Ubuntu**, **Fedora**, **Debian**, **Linux Mint**, **Pop!_OS**, **Arch Linux**, **openSUSE**, **Nobara**, **CachyOS**, **Garuda**, **EndeavourOS**, **ChimeraOS**, **Zorin OS**, **Elementary OS**, **KDE neon**, **MX Linux**, **Solus**, **Mageia**, **Linux Lite**, and **NixOS**.

### Core Linux & Bazzite Features
- **Live Local Host Auto-Discovery (`packaging/playnite-host-server.py`)**:
  - Automatically scans installed games and libraries across **Steam** (`libraryfolders.vdf` + `appmanifest_*.acf`), **itch.io** (`~/.config/itch/apps`), **Heroic Games Launcher** (GOG, Epic, Amazon), **Lutris** (`pga.db` + YAML configs), **Flatpak**, **AppImages** (`~/Applications`), **EmuDeck / RetroArch** (`~/Emulation/roms`), **Waydroid**, and **Distrobox**.
- **Bazzite Launch Command Synthesizer (`src/utils/bazziteCommand.ts`)**:
  - Generates real-time `gamescope` (HDR, VRR, FSR/NIS/Integer upscaling, custom internal/output resolutions, frame limits), `umu-run` (`PROTONPATH=GE-Proton9-25`, `GAMEID=umu-...`), `mangohud`, `gamemoderun`, and `ENABLE_VKBASALT=1` launch pipelines, plus `.desktop` and Steam `shortcuts.vdf` exports.
- **Built-In Parity for Popular `.pext` Add-Ons & Live `.pthm` Theme Translation**:
  - Rather than executing arbitrary third-party Windows C# `.dll` plugins directly, PlayniteGemiZite provides native built-in parity for Playnite's most popular extensions — **DuplicateHider**, **SuccessStory** (achievements), **HowLongToBeat**, and **Ludusavi** (save backup telemetry) — plus a live `.pthm` `Constants.xaml`-to-CSS theme translator and manifest inspector.
- **Interactive Storefront Account Sign-In & Library Scanner (`src/components/StorefrontConnectModal.tsx`)**:
  - Connect and scan your owned libraries directly in the app across **GOG.com** (official GOG OAuth2 sign-in & code exchange + GOG Catalog search), **Steam** (SteamID64 / custom URL XML feed, Steam Web API key, and live Steam Store search with 600x900 boxart), **Epic Games / Heroic** (Epic OAuth authorization code exchange & Legendary/Heroic JSON manifest import), **itch.io** (API key owned-keys scan), and **Installed Android Apps & Emulators** with automatic real boxart resolution.
- **Cross-Play, Storefront Ecosystem & Setup Complexity Intelligence (`src/utils/crossPlayEngine.ts` + `src/components/CrossPlayHubView.tsx`)**:
  - Powered by a verified cross-play catalog plus live **PCGamingWiki Cargo API**, **ProtonDB**, and **AreWeAntiCheatYet** synchronization.
  - Highlights **Storefront-Locked Cross-Play Splits** on the same OS (for example, *Monster Hunter Rise: Sunbreak* and *Deep Rock Galactic*, which support Xbox cross-play **only** via the Microsoft Store / PC Game Pass edition while leaving the Steam version in an isolated Steam-only matchmaking pool).
  - Explains **Cross-Play Setup Complexity** in detail: whether cross-platform play is **Simple (Plug-and-Play)** or requires special actions such as opting into a **Steam Beta Branch** (`experimental`, `opengl`, `legacypc`, `v34_legacy`), passing UMU/Proton launch flags, linking a 3rd-party account, or converting save files.
  - Includes a dedicated top-level **Cross-Play Hub View** for all owned/synced cross-platform games and exports all cross-play fields across **CSV**, **JSON**, **Markdown**, and **HTML**.

### 📦 All 14 Separate GitHub Actions Build Artifacts & Supported Platforms
Every package format is uploaded as its own **individual downloadable artifact** in GitHub Actions (`.github/workflows/build-flatpak.yml` & `.github/workflows/build-android-apk.yml`) — never bundled together:

| Artifact Name | File Output | Target OS, Architecture & Ecosystem |
| :--- | :--- | :--- |
| `PlayniteGemiZite-10.90.1-Bazzite-Linux-flatpak` | `playnite-bazzite.flatpak` | **Bazzite**, **SteamOS 3**, Fedora Atomic, ChimeraOS, Flathub Linux |
| `PlayniteGemiZite-10.90.1-x86_64-AppImage` | `PlayniteGemiZite-10.90.1-x86_64.AppImage` | Portable zero-install AppImage for all `x86_64` Linux distributions |
| `PlayniteGemiZite-10.90.1-Debian-Ubuntu-deb` | `playnite-gemizite_10.90.1_all.deb` | **Debian**, **Ubuntu**, **Linux Mint**, **Pop!_OS**, **Zorin**, **Elementary**, **MX** |
| `PlayniteGemiZite-10.90.1-ChromeOS-Crostini-Borealis-deb` | `playnite-gemizite_10.90.1_chromeos_all.deb` | **ChromeOS Optimized** (Crostini Sommelier HiDPI, Garcon host browser bridge, Borealis Steam & ARCVM on `x86_64` & `arm64` Chromebooks) |
| `PlayniteGemiZite-10.90.1-Fedora-openSUSE-rpm` | `playnite-gemizite-10.90.1-1.noarch.rpm` | **Fedora**, **Nobara**, **openSUSE**, **RHEL**, **Mageia** |
| `PlayniteGemiZite-10.90.1-Arch-Manjaro-pkg-tar-zst` | `playnite-gemizite-10.90.1-1-any.pkg.tar.zst` | **Arch Linux**, **Manjaro**, **CachyOS**, **EndeavourOS**, **Garuda** |
| `PlayniteGemiZite-10.90.1-Ubuntu-Snap-snap` | `playnite-gemizite_10.90.1_multi.snap` | **Ubuntu Snap Store** (`amd64` & `arm64` strict confinement) |
| `PlayniteGemiZite-10.90.1-macOS-arm64-AppleSilicon-app` | `PlayniteGemiZite-10.90.1-macOS-arm64-AppleSilicon.app.tar.gz` | **Native macOS Apple Silicon (`arm64` — M1 / M2 / M3 / M4)** `.app` bundle (`LSArchitecturePriority: arm64`, zero Rosetta 2 overhead) |
| `PlayniteGemiZite-10.90.1-macOS-x86_64-Intel-app` | `PlayniteGemiZite-10.90.1-macOS-x86_64-Intel.app.tar.gz` | **Native macOS Intel (`x86_64`)** `.app` bundle (`LSArchitecturePriority: x86_64`) |
| `PlayniteGemiZite-10.90.1-Linux-arm64-aarch64-tar-gz` | `PlayniteGemiZite-10.90.1-Linux-arm64-aarch64.tar.gz` | **Native Linux ARM64 (`aarch64`)** (Raspberry Pi 5, Asahi Linux on Apple Silicon, Snapdragon X Elite Linux laptops, ARM handhelds) |
| `PlayniteGemiZite-10.90.1-Linux-x86_64-Portable-tar-gz` | `PlayniteGemiZite-10.90.1-Linux-x86_64-Portable.tar.gz` | Portable `x86_64` Linux tarball |
| `PlayniteGemiZite-10.90.1-NixOS-Flake-and-Arch-AUR-PKGBUILD` | `PlayniteGemiZite-10.90.1-NixOS-Flake-and-Arch-AUR-PKGBUILD.tar.gz` | **NixOS Flake (`flake.nix`)** & **Arch User Repository (`PKGBUILD`)** |
| `PlayniteGemiZite-10.91.0-Android-Universal-apk` | `PlayniteGemiZite-10.91.0-Android-universal.apk` | **Android Universal Sideload APK** (Phones, Tablets, Foldables & Handhelds — API 36 / 16KB) |
| `PlayniteGemiZite-10.91.0-Android-PlayStore-aab` | `PlayniteGemiZite-10.91.0-Android-PlayStore.aab` | **Google Play Store Android App Bundle (`.aab`)** |
| **Installable Offline PWA** (`manifest.webmanifest` + `sw.js`) | Built into web bundle (`Install PWA` button) | **iOS / iPadOS**, **ChromeOS**, **macOS**, **Windows**, and **Linux** standalone offline web app |

---

## 📱 Android Edition (Phones, Tablets & Handhelds — Separate Universal `.apk` & Play Store `.aab`)

PlayniteGemiZite includes a full-featured **Android Edition** (`PlayniteGemiZite-10.91.0-Android-universal.apk` and `PlayniteGemiZite-10.91.0-Android-PlayStore.aab`) engineered with **Capacitor 9.1 + Native Kotlin (`PlayniteAndroidPlugin.kt`)** that runs across phones, foldables, tablets, and Android gaming handhelds (Retroid Pocket, AYN Odin, Razer Edge, Logitech G Cloud).

### Google Play Late-2026 Baseline Compliance
- **SDK Targets**: `compileSdk = 37`, `targetSdk = 36` (Android 16 — mandatory Google Play baseline effective August 31, 2026), and `minSdk = 29` (Android 10 — supporting midrange+ phones & tablets from the past 5–7 years).
- **16 KB Memory Page Size Alignment**: Configured with AGP 9.4.1 and `packaging.jniLibs.useLegacyPackaging = false` for Android 15/16+ 16 KB page size compliance.
- **Large Screen & Foldable Adaptive Ready**: `android:resizeableActivity="true"`, zero orientation lock, and full `configChanges` retention so rotating, folding/unfolding, or switching dark mode never loses state.
- **Edge-to-Edge & Predictive Back**: Native Android 15/16 `WindowCompat` system bar synchronization and `android:enableOnBackInvokedCallback="true"`.

### Dual Switchable Android UI Modes + 4 Appearance Modes
- **Material 3 Gaming Hub (Default)**: Adaptive bottom navigation bar on phones (< 600dp) and vertical navigation rail + split master-detail drawer on tablets/foldables (>= 600dp), with 48dp+ touch targets and smooth `content-visibility: auto` scrolling.
- **Console Launcher Mode (Optional 1-Tap Toggle)**: Fullscreen landscape carousel grouped by platform (`All Games`, `Android`, `Switch 2`, `Switch`, `Wii U`, `3DS / N3DS`, `Wii / DSi`, `Linux / PC`) with full Bluetooth & handheld gamepad navigation (`D-Pad` / Left Stick, `A` Launch/Details, `X` Favorite, `Y` Search, `L1`/`R1` Switch System).
- **Dark Mode, AMOLED True Black (`#000000`), Daylight Light & System Modes**: Plus a 3-mode **`.pthm` Theme Adapter** (`Full Palette`, `Accent & Tint Only`, `Native Material 3`) with an automatic **WCAG 2.1 >= 4.5:1 Contrast Guard**.

### Native Android Integrations (Zero Cloud API Keys Required)
- **Installed Android Games & Emulator Scanner**: Discovers installed Android games (`ApplicationInfo.CATEGORY_GAME`) and emulators (**RetroArch**, **Dolphin**, **Lime3DS**, **Citra**, **melonDS**, **DraStic**, **PPSSPP**, **AetherSX2**, **DuckStation**, **Yuzu**) using Play-Store-compliant `<queries>` and launches them directly via native Android Intents.
- **100% Offline On-Device Camera OCR Scanner (`CameraOcrModal.tsx` + Google ML Kit Text Recognition v2)**: Point your phone/tablet camera at a console screen (Nintendo Switch / Switch 2 / 3DS / Wii U library or eShop redownload list) or physical game box spines to extract titles, platforms, serial codes (`HAC-P-...`, `BEE-P-...`, `CTR-P-...`), and playtime hours 100% offline on-device.
- **Android Share Sheet Receiver (`Intent.ACTION_SEND`)**: Share Nintendo eShop receipt emails or backup files directly from Gmail, Outlook, FairEmail, or K-9 Mail into **PlayniteGemiZite**.

---

## ☁️ Symmetrical Backup, Restore & Policy-Driven Opportunistic Sync (Desktop ↔ Android)

Both the **Linux Desktop** client and **Android Edition** include the identical **Backup, Restore & Cross-Device Sync Center (`src/components/BackupSyncCenter.tsx`)**:

- **3 User-Owned Sync & Backup Targets + Offline JSON Bundles**:
  1. **Google Drive (User-Owned Sign-In)**: Each user signs into their own Google account via Google Identity Services OAuth2 (`drive.file` scope — PlayniteGemiZite can only access its own `PlayniteGemiZite Backups` folder, and access tokens stay strictly in memory). Zero API keys or personal accounts are bundled in the repository.
  2. **Nextcloud WebDAV**: Connects to any self-hosted or managed Nextcloud server using a dedicated App Password (routed through native Kotlin `OkHttpClient` on Android to bypass WebView CORS).
  3. **Linux Desktop LAN Peer (`/api/backup-sync`)**: Direct Wi-Fi/LAN sync between Android devices and `playnite-host-server.py` running on Bazzite or Linux Desktop.
- **Configurable Opportunistic Sync Rules**:
  - **When Contact Is Made**: Choose **Ask Every Time (Prompt)** (`Sync Both Ways`, `Push Local → Remote`, `Pull Remote → Local`, or `Skip`), **Always Auto-Sync**, **At Set Intervals** (`15m`, `1h`, `6h`, `24h`, `7d`), or **Never (Manual Only)**.
  - **Granular Scope Filtering**: Sync your **Entire Library**, or filter by **Selected Platforms**, **Pinned Specific Games**, and **Tracked Features** (`Favorites Only`, `Games with Playtime > 0`, `Installed Only`, `Completion Statuses`, `Games with Achievements`, `Games with HLTB Data`), plus independent toggles for syncing `.pext` add-ons, emulators, and `.pthm`/Dark Mode settings.
  - **Mandatory Confirmation Gate**: Every overwrite, restore, push, or delete action requires explicit user confirmation showing exact game and setting counts.

---

## 🎮 Universal Nintendo Digital Library Importer (Wii & DSi → Switch 2)

Import your digital and physical Nintendo collection across **7 console generations** (**Nintendo Switch 2**, **Nintendo Switch**, **Wii U**, **New Nintendo 3DS / N2DS**, **Nintendo 3DS / 2DS**, **Nintendo Wii**, **Nintendo DSi**) and **4 digital shops** (**Nintendo eShop**, **Nintendo Store**, **Wii Shop Channel**, **Nintendo DSi Shop**) with **zero Nintendo login credentials required**:

1. **Method 1 — Email Receipt Auto-Parser (`.eml` / `.mbox` / Text + 7 Copy-Paste Search Queries)**: Extracts titles, order numbers, purchase dates, prices, and console platforms from Nintendo eShop, My Nintendo Store, Club Nintendo, and Wii/DSi receipts.
2. **Method 2 — Browser Purchase History & JSON/CSV Import**: Includes a 1-click browser console snippet for `ec.nintendo.com/my/transactions/1` and `store.nintendo.com`, plus CSV/JSON import.
3. **Method 3 — Hardware / SD Card / EmuDeck Manifest Scanner**: Parses hexadecimal Title IDs (`00010001...` Wii, `00030004...` DSi, `00040000...` 3DS, `000400000F70...` New 3DS, `00050000...` Wii U, `0100...` Switch/Switch 2) and `.nsp`/`.xci`/`.wua`/`.cia`/`.wad` ROM directories.

---

## 🚀 Quick Start (Local Development & Packaging)

```bash
# 1. Install dependencies & start development preview on port 3000
npm install
npm run dev

# 2. Build production web bundle & sync into Capacitor Android project
npm run build
npx cap sync android

# 3. Build Linux GUI packages (.AppImage, .deb, .rpm, .pkg.tar.zst)
chmod +x packaging/build-packages.sh packaging/playnite-gemizite-launcher.sh
./packaging/build-packages.sh
```

### 🏷️ GitHub Repository "About" Sidebar & Search Topics
Both CI/CD release workflows automatically synchronize the GitHub repository **About** description and discovery topics via the GitHub API (`bazzite`, `playnite`, `linux-gaming`, `steamos`, `android`, `gamescope`, `flatpak`, `emudeck`).

## 📜 License
Released under the **MIT License** (see [`LICENSE.md`](./LICENSE.md)). Original Playnite copyright © Josef Nemec.
