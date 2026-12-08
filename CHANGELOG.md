# PlayniteGemiZite (`RogueTK26/PlayniteGemiZite`) — Full Changelog & Developer Architecture Guide

> **Tagline:** **`PlayniteGemiZite`** = **`Playnite`** + **`Gemini`** + **`Bazzite`** — A 100% autonomously AI-engineered Linux, Bazzite, and Android port of Playnite 10.

---

## 1. What Was Done (In Simple, Everyday Terms)

If you just want to know what this project does without reading technical jargon:

1. **Runs Natively on Linux & Bazzite (23 Linux Distros)**:
   - Playnite originally only ran on Windows. PlayniteGemiZite brings the Playnite Desktop and Fullscreen controller experience to **Bazzite**, **SteamOS (Steam Deck)**, **Manjaro**, **Ubuntu**, **Fedora**, **Debian**, **Linux Mint**, **Arch**, and 15 other Linux distros with double-click `.flatpak`, `.AppImage`, `.deb`, `.rpm`, and `.pkg.tar.zst` installers.
2. **Runs on Android Phones, Tablets & Handhelds (Single Universal APK)**:
   - A single adaptive Android app (`PlayniteGemiZite-10.91.0-Android-universal.apk`) automatically adjusts its layout for phones, foldables, tablets, and Android gaming handhelds. You can switch anytime between a clean **Material 3 Gaming Hub** and a gamepad-driven **Console Launcher Mode**.
3. **Dark Mode, AMOLED True Black & Daylight Light Mode**:
   - Switch between **System**, **Dark**, **AMOLED True Black (`#000000`)**, and **Daylight Light** modes on both Desktop and Android. Desktop `.pthm` themes automatically adapt to Android with a built-in contrast guard so text is never unreadable.
4. **Point-and-Shoot Offline Camera OCR Scanner**:
   - Use your Android phone or tablet camera (or upload a photo on Desktop) to scan your Nintendo Switch / 3DS / Wii U screen or physical game box spines. Built-in on-device OCR reads the game titles and adds them to your library without needing any cloud AI API keys.
5. **User-Owned Backup, Restore & Smart Cross-Device Sync**:
   - Back up and sync your library, add-ons, emulators, and theme settings across **Google Drive** (each user signs into their own Google account), **Nextcloud**, and your **Linux Desktop PC over Wi-Fi**. You decide whether sync happens automatically, at set intervals, never, or with a simple prompt asking which direction to sync (`Both Ways`, `Push`, or `Pull`), and you can filter sync down to specific platforms, pinned games, or tracked features (like Favorites or games with playtime).
6. **Imports All 7 Generations of Nintendo Games**:
   - Import your Nintendo Wii, DSi, 3DS, New 3DS, Wii U, Switch, and Switch 2 purchases from eShop email receipts, browser purchase history, SD card Title IDs, or directly via the Android Share Sheet from your email app.

---

## 2. Release History & Technical Milestones

### `v10.91.0` — Android Edition, Camera OCR, Dark/AMOLED/Light Modes & Symmetrical 3-Target Sync
- **Single Adaptive Android Universal APK (`android/`)**:
  - Capacitor 9.1.1 + AGP 9.4.1 + Gradle 9.8.2 + Java 21 project targeting **API 36 (Android 16)** (`compileSdk = 37`, `minSdk = 29` Android 10) with **16 KB ELF memory page alignment** (`useLegacyPackaging = false`).
  - Native Kotlin plugin (`PlayniteAndroidPlugin.kt`) providing:
    - `scanInstalledGames()`: Queries `PackageManager` (`ApplicationInfo.CATEGORY_GAME` + 11 known Android emulators) using Play-Store-compliant `<queries>`.
    - `launchPackage()`: Launches installed Android games and emulators via native `Intent`.
    - `captureAndRecognizeText()`: Requests runtime `Manifest.permission.CAMERA`, captures full-resolution photos via `FileProvider`, and executes **100% offline on-device Google ML Kit Text Recognition v2** (`com.google.mlkit:text-recognition:16.0.1`).
    - `nativeHttpRequest()`: Executes WebDAV (`MKCOL`, `PROPFIND`, `PUT`, `GET`) and Linux LAN sync over native `OkHttpClient` to eliminate WebView CORS blocks.
    - `setSystemBarsAppearance()` & `Intent.ACTION_SEND` Share Sheet receiver in `MainActivity.kt`.
- **Android Theme Adapter & WCAG 2.1 Contrast Guard (`src/utils/androidThemeAdapter.ts`)**:
  - Supports `full-palette`, `accent-tint-only`, and `native-material3` adaptation of desktop `.pthm` `Constants.xaml` palettes across `dark`, `amoled`, `light`, and `system` appearance modes while guaranteeing `>= 4.5:1` text and accent contrast on card surfaces.
- **Symmetrical Backup, Restore & Opportunistic Sync Engine (`src/utils/backupSyncEngine.ts`, `src/utils/googleDriveSync.ts`, `src/components/BackupSyncCenter.tsx`)**:
  - Zero hardcoded secrets or personal accounts in source control.
  - Client-side Google Identity Services (GIS) OAuth2 (`https://www.googleapis.com/auth/drive.file` least-privilege scope, strictly in-memory token cache) + Nextcloud WebDAV + Linux Desktop LAN (`/api/backup-sync` and `/api/backup-sync/manifest` in `packaging/playnite-host-server.py`).
  - Supports `prompt`, `always`, `interval`, and `never` contact triggers; `bidirectional`, `push`, and `pull` merge directions; platform/provider/pinned-game/feature filters (`favoritesOnly`, `withPlaytimeOnly`, `installedOnly`, `completionStatuses`, `withAchievementsOnly`, `withHltbOnly`); and mandatory user confirmation dialogs before any mutating operation.

### `v10.90.1` — Bazzite & 23-Distro Linux Port, `.pext`/`.pthm` Parity & Nintendo 7-Generation Importer
- **Linux Host Discovery & Bazzite Launch Pipeline (`packaging/playnite-host-server.py`, `src/utils/bazziteCommand.ts`)**:
  - Real-time scanning for Steam, itch.io, Heroic, Lutris, Flatpak, AppImages, and EmuDeck ROMs, plus `gamescope` + `umu-run` + `mangohud` + `gamemoderun` command synthesis.
- **Universal Nintendo Importer (`src/utils/nintendoParser.ts`, `src/components/NintendoImportModal.tsx`)**:
  - 3-method importer covering Nintendo Switch 2, Switch, Wii U, New 3DS/N2DS, 3DS/2DS, Wii, and DSi across Nintendo eShop, Nintendo Store, Wii Shop Channel, and Nintendo DSi Shop.
- **Multi-Platform Ownership Matrix Exporter (`src/utils/libraryExporter.ts`)**:
  - At-a-glance cross-library duplicate matrix and CSV, JSON, and Markdown exports.
