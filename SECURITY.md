# Security & Privacy Policy (`PlayniteGemiZite`)

## Zero Bundled Secrets & Zero External Telemetry
- **No Hardcoded API Keys or Credentials**: This repository contains zero API keys, zero OAuth client secrets, zero Firebase config files (`firebase-applet-config.json` is excluded via `.gitignore`), and zero hardcoded personal accounts.
- **Local-First Storage**: All game library records, emulator profiles, and appearance settings are stored locally on your device (`localStorage` and `~/.local/share/playnite-gemizite/` on Linux).
- **Least-Privilege User-Owned Cloud Sync**:
  - **Google Drive**: Uses client-side OAuth 2.0 with only the `https://www.googleapis.com/auth/drive.file` scope (limiting access strictly to backup files created by PlayniteGemiZite itself). Access tokens are held strictly in memory and are cleared immediately upon sign-out or tab close.
  - **Nextcloud WebDAV**: Connects directly to the user's own Nextcloud server URL over HTTPS; users are advised to generate a dedicated Nextcloud App Password.
  - **On-Device Camera OCR**: Uses bundled on-device Google ML Kit Text Recognition v2 on Android (`com.google.mlkit:text-recognition:16.0.1`); captured images are processed locally in app cache and never uploaded to external servers.
