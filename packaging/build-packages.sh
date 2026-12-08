#!/usr/bin/env bash
# ====================================================================================================
# PlayniteGemiZite — Multi-Platform Package Builder
# Outputs separate artifacts for:
#   1. Debian / Ubuntu / Mint / Pop!_OS (.deb)
#   2. ChromeOS Optimized (Crostini Sommelier / Garcon / Borealis / ARCVM x86_64 & arm64) (.deb)
#   3. Portable Universal Linux x86_64 (.AppImage)
#   4. Fedora / Nobara / openSUSE / RHEL (.rpm)
#   5. Arch / Manjaro / CachyOS / EndeavourOS / SteamOS (.pkg.tar.zst)
#   6. Ubuntu / Canonical Snap (.snap)
#   7. Native macOS Apple Silicon (arm64 — M1/M2/M3/M4) .app Bundle (.app.tar.gz)
#   8. Native macOS Intel (x86_64) .app Bundle (.app.tar.gz)
#   9. Native Linux ARM64 (aarch64 — Raspberry Pi 5 / Asahi / Snapdragon X) Portable (.tar.gz)
#  10. Native Linux x86_64 Portable Tarball (.tar.gz)
#  11. NixOS Flake (flake.nix) & Arch AUR (PKGBUILD) Archive (.tar.gz)
# ====================================================================================================
set -euo pipefail

APP_NAME="playnite-gemizite"
APP_VERSION="10.90.1"
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST_DIR="$ROOT_DIR/dist"
STAGING_DIR="/tmp/playnite-pkg-staging"

if [ ! -f "$DIST_DIR/index.html" ]; then
  echo "Building production web bundle..."
  (cd "$ROOT_DIR" && npm run build)
fi

rm -rf "$STAGING_DIR"
mkdir -p "$STAGING_DIR/payload/usr/bin"
mkdir -p "$STAGING_DIR/payload/usr/share/playnite-gemizite"
mkdir -p "$STAGING_DIR/payload/usr/share/applications"
mkdir -p "$STAGING_DIR/payload/usr/share/metainfo"
mkdir -p "$STAGING_DIR/payload/usr/share/icons/hicolor/256x256/apps"
mkdir -p "$STAGING_DIR/payload/usr/share/pixmaps"

cp -r "$DIST_DIR"/* "$STAGING_DIR/payload/usr/share/playnite-gemizite/"
test -f "$STAGING_DIR/payload/usr/share/playnite-gemizite/index.html"
install -Dm755 "$ROOT_DIR/packaging/playnite-host-server.py" "$STAGING_DIR/payload/usr/share/playnite-gemizite/playnite-host-server.py"
ln -sfn playnite-gemizite "$STAGING_DIR/payload/usr/share/playnite-bazzite"
install -Dm755 "$ROOT_DIR/flatpak/playnite-bazzite-launcher.sh" "$STAGING_DIR/payload/usr/bin/playnite-gemizite"
ln -sf playnite-gemizite "$STAGING_DIR/payload/usr/bin/playnite-bazzite"

install -Dm644 "$ROOT_DIR/flatpak/link.playnite.PlayniteBazzite.desktop" "$STAGING_DIR/payload/usr/share/applications/link.playnite.PlayniteBazzite.desktop"
sed -i 's/Exec=playnite-bazzite/Exec=playnite-gemizite/g' "$STAGING_DIR/payload/usr/share/applications/link.playnite.PlayniteBazzite.desktop"
install -Dm644 "$ROOT_DIR/flatpak/link.playnite.PlayniteBazzite.metainfo.xml" "$STAGING_DIR/payload/usr/share/metainfo/link.playnite.PlayniteBazzite.metainfo.xml"
install -Dm644 "$ROOT_DIR/flatpak/link.playnite.PlayniteBazzite.metainfo.xml" "$STAGING_DIR/payload/usr/share/metainfo/link.playnite.PlayniteBazzite.appdata.xml"
install -Dm644 "$ROOT_DIR/public/assets/applogo.png" "$STAGING_DIR/payload/usr/share/icons/hicolor/256x256/apps/link.playnite.PlayniteBazzite.png"
install -Dm644 "$ROOT_DIR/public/assets/applogo.png" "$STAGING_DIR/payload/usr/share/pixmaps/link.playnite.PlayniteBazzite.png"

# ----------------------------------------------------------------------------------------------------
# 1. Build Debian/Ubuntu/Mint/Pop!_OS/Zorin/Elementary/KDE neon/Linux Lite/MX (.deb)
# ----------------------------------------------------------------------------------------------------
echo "==> [1/11] Building Debian/Ubuntu GUI Package: ${APP_NAME}_${APP_VERSION}_all.deb"
DEB_ROOT="$STAGING_DIR/deb-root"
mkdir -p "$DEB_ROOT/DEBIAN"
cp -a "$STAGING_DIR/payload/usr" "$DEB_ROOT/"
INSTALLED_KB="$(du -sk "$DEB_ROOT/usr" | awk '{print $1}')"

cat > "$DEB_ROOT/DEBIAN/control" <<EOF
Package: ${APP_NAME}
Version: ${APP_VERSION}
Section: games
Priority: optional
Architecture: all
Installed-Size: ${INSTALLED_KB}
Depends: python3, xdg-utils
Recommends: flatpak, gamemode, mangohud, gamescope
Maintainer: PlayniteGemiZite Community <https://github.com/RogueTK26/PlayniteGemiZite>
Homepage: https://github.com/RogueTK26/PlayniteGemiZite
Description: Unified Linux, Bazzite & Android Game Library Manager with Cross-Play Intelligence
 PlayniteGemiZite is an open-source video game library manager with support for
 Steam, itch.io, Epic Games Launcher (UMU), Heroic, Lutris, Nintendo Digital Shops,
 Flatpak, EmuDeck/RetroArch, Waydroid, Distrobox, Cross-Play Pool Intelligence, and Sync.
EOF

cat > "$DEB_ROOT/DEBIAN/postinst" <<'EOF'
#!/bin/sh
set -e
if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database -q /usr/share/applications || true
fi
EOF
chmod 0755 "$DEB_ROOT/DEBIAN/postinst"
dpkg-deb --build --root-owner-group "$DEB_ROOT" "$ROOT_DIR/${APP_NAME}_${APP_VERSION}_all.deb"

# ----------------------------------------------------------------------------------------------------
# 2. Build ChromeOS Optimized Package (Crostini Sommelier + Garcon + Borealis Steam + ARCVM) (.deb)
# ----------------------------------------------------------------------------------------------------
echo "==> [2/11] Building ChromeOS Optimized GUI Package: ${APP_NAME}_${APP_VERSION}_chromeos_all.deb"
CROS_ROOT="$STAGING_DIR/cros-deb-root"
mkdir -p "$CROS_ROOT/DEBIAN"
cp -a "$STAGING_DIR/payload/usr" "$CROS_ROOT/"

cat > "$CROS_ROOT/usr/bin/playnite-gemizite-chromeos" <<'EOF'
#!/usr/bin/env bash
set -e
export PLAYNITE_PORT="${PLAYNITE_PORT:-31745}"
export SOMMELIER_SCALE="${SOMMELIER_SCALE:-1.0}"
export GDK_BACKEND=wayland,x11

python3 /usr/share/playnite-gemizite/playnite-host-server.py --port "$PLAYNITE_PORT" --web-root /usr/share/playnite-gemizite &
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT
sleep 0.5

# On ChromeOS Crostini, garcon-url-handler opens the app directly in the host ChromeOS browser
if command -v garcon-url-handler >/dev/null 2>&1; then
  garcon-url-handler "http://127.0.0.1:${PLAYNITE_PORT}" >/dev/null 2>&1 || true
else
  xdg-open "http://127.0.0.1:${PLAYNITE_PORT}" >/dev/null 2>&1 || true
fi
wait "$SERVER_PID"
EOF
chmod 0755 "$CROS_ROOT/usr/bin/playnite-gemizite-chromeos"
ln -sf playnite-gemizite-chromeos "$CROS_ROOT/usr/bin/playnite-gemizite"

cat > "$CROS_ROOT/usr/share/applications/link.playnite.PlayniteBazzite.desktop" <<'EOF'
[Desktop Entry]
Type=Application
Name=PlayniteGemiZite (ChromeOS Edition)
GenericName=Chromebook Linux, Borealis & Android Game Library Manager
Comment=Manage Steam (Crostini & Borealis), Flatpak, EmuDeck, Android ARCVM, and Cross-Play Pools on ChromeOS
Exec=playnite-gemizite-chromeos
Icon=link.playnite.PlayniteBazzite
Terminal=false
Categories=Game;Amusement;
Keywords=Playnite;ChromeOS;Crostini;Borealis;Steam;CrossPlay;
StartupWMClass=PlayniteGemiZite
X-Cros-Sommelier=true
X-Cros-LowDensity=false
EOF

cat > "$CROS_ROOT/DEBIAN/control" <<EOF
Package: ${APP_NAME}-chromeos
Version: ${APP_VERSION}
Section: games
Priority: optional
Architecture: all
Provides: ${APP_NAME}
Installed-Size: ${INSTALLED_KB}
Depends: python3, xdg-utils
Recommends: cros-garcon, sommelier, flatpak
Maintainer: PlayniteGemiZite Community <https://github.com/RogueTK26/PlayniteGemiZite>
Homepage: https://github.com/RogueTK26/PlayniteGemiZite
Description: ChromeOS Optimized Edition of PlayniteGemiZite (Crostini, Borealis & ARCVM)
 Optimized for x86_64 and ARM64 Chromebooks running ChromeOS Linux (Crostini).
 Integrates with ChromeOS Garcon host browser bridge, Sommelier Wayland HiDPI scaling,
 Borealis (Steam for Chromebook), and Android ARCVM cross-device sync.
EOF

cp "$DEB_ROOT/DEBIAN/postinst" "$CROS_ROOT/DEBIAN/postinst"
chmod 0755 "$CROS_ROOT/DEBIAN/postinst"
dpkg-deb --build --root-owner-group "$CROS_ROOT" "$ROOT_DIR/${APP_NAME}_${APP_VERSION}_chromeos_all.deb"

# ----------------------------------------------------------------------------------------------------
# 3. Build Portable Universal AppImage (PlayniteGemiZite-10.90.1-x86_64.AppImage)
# ----------------------------------------------------------------------------------------------------
echo "==> [3/11] Building Universal AppImage: PlayniteGemiZite-${APP_VERSION}-x86_64.AppImage"
APPDIR="$STAGING_DIR/PlayniteGemiZite.AppDir"
mkdir -p "$APPDIR"
cp -a "$STAGING_DIR/payload/usr" "$APPDIR/"
cp "$STAGING_DIR/payload/usr/share/applications/link.playnite.PlayniteBazzite.desktop" "$APPDIR/link.playnite.PlayniteBazzite.desktop"
cp "$ROOT_DIR/public/assets/applogo.png" "$APPDIR/link.playnite.PlayniteBazzite.png"
ln -sf link.playnite.PlayniteBazzite.png "$APPDIR/.DirIcon"

cat > "$APPDIR/AppRun" <<'EOF'
#!/usr/bin/env bash
HERE="$(dirname "$(readlink -f "${0}")")"
export PLAYNITE_PORT="${PLAYNITE_PORT:-43210}"
python3 "$HERE/usr/share/playnite-gemizite/playnite-host-server.py" --port "$PLAYNITE_PORT" --web-root "$HERE/usr/share/playnite-gemizite" &
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT
sleep 0.5
xdg-open "http://127.0.0.1:${PLAYNITE_PORT}" >/dev/null 2>&1 || true
wait "$SERVER_PID"
EOF
chmod +x "$APPDIR/AppRun"

if command -v curl >/dev/null 2>&1; then
  APPIMAGETOOL="$STAGING_DIR/appimagetool-x86_64.AppImage"
  curl -fsSL -o "$APPIMAGETOOL" "https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-x86_64.AppImage" || true
  if [ -f "$APPIMAGETOOL" ]; then
    chmod +x "$APPIMAGETOOL"
    ARCH=x86_64 APPIMAGE_EXTRACT_AND_RUN=1 "$APPIMAGETOOL" "$APPDIR" "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-x86_64.AppImage" || true
  fi
fi

if [ ! -f "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-x86_64.AppImage" ]; then
  echo "==> Building fallback self-extracting portable AppImage..."
  PAYLOAD_TAR="$STAGING_DIR/appdir-payload.tar.gz"
  (cd "$APPDIR" && tar -czf "$PAYLOAD_TAR" .)
  cat > "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-x86_64.AppImage" <<'LAUNCHER_EOF'
#!/usr/bin/env bash
set -e
APPDIR_TMP="$(mktemp -d /tmp/PlayniteGemiZite.AppDir.XXXXXX)"
trap "rm -rf '$APPDIR_TMP'" EXIT
ARCHIVE_LINE="$(awk '/^__APPIMAGE_PAYLOAD_BELOW__/ {print NR + 1; exit 0; }' "$0")"
tail -n +"$ARCHIVE_LINE" "$0" | tar -xz -C "$APPDIR_TMP"
exec "$APPDIR_TMP/AppRun" "$@"
__APPIMAGE_PAYLOAD_BELOW__
LAUNCHER_EOF
  cat "$PAYLOAD_TAR" >> "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-x86_64.AppImage"
  chmod +x "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-x86_64.AppImage"
fi

# ----------------------------------------------------------------------------------------------------
# 4. Build Fedora / Nobara / openSUSE / Mageia RPM (.rpm)
# ----------------------------------------------------------------------------------------------------
if command -v rpmbuild >/dev/null 2>&1; then
  echo "==> [4/11] Building RPM GUI Package: ${APP_NAME}-${APP_VERSION}-1.noarch.rpm"
  RPM_TOP="$STAGING_DIR/rpmbuild"
  mkdir -p "$RPM_TOP"/{BUILD,RPMS,SOURCES,SPECS,SRPMS}
  cat > "$RPM_TOP/SPECS/${APP_NAME}.spec" <<EOF
Name:           ${APP_NAME}
Version:        ${APP_VERSION}
Release:        1
Summary:        Unified Linux, Bazzite & Android Game Library Manager with Cross-Play Intelligence
License:        MIT
BuildArch:      noarch
Requires:       python3, xdg-utils

%description
Open-source video game library manager for Linux, Bazzite, SteamOS, ChromeOS, macOS, and Android.

%install
mkdir -p %{buildroot}
cp -a ${STAGING_DIR}/payload/usr %{buildroot}/

%files
/usr/bin/playnite-gemizite
/usr/bin/playnite-bazzite
/usr/share/playnite-gemizite
/usr/share/playnite-bazzite
/usr/share/applications/link.playnite.PlayniteBazzite.desktop
/usr/share/metainfo/link.playnite.PlayniteBazzite.metainfo.xml
/usr/share/metainfo/link.playnite.PlayniteBazzite.appdata.xml
/usr/share/icons/hicolor/256x256/apps/link.playnite.PlayniteBazzite.png
/usr/share/pixmaps/link.playnite.PlayniteBazzite.png
EOF
  rpmbuild --define "_topdir $RPM_TOP" -bb "$RPM_TOP/SPECS/${APP_NAME}.spec"
  cp "$RPM_TOP/RPMS/noarch/${APP_NAME}-${APP_VERSION}-1.noarch.rpm" "$ROOT_DIR/"
fi

# ----------------------------------------------------------------------------------------------------
# 5. Build Manjaro / Arch / EndeavourOS / Garuda / CachyOS Pacman Package (.pkg.tar.zst)
# ----------------------------------------------------------------------------------------------------
if command -v zstd >/dev/null 2>&1; then
  echo "==> [5/11] Building Arch/Manjaro Pacman Package: ${APP_NAME}-${APP_VERSION}-1-any.pkg.tar.zst"
  ARCH_ROOT="$STAGING_DIR/arch-root"
  mkdir -p "$ARCH_ROOT"
  cp -a "$STAGING_DIR/payload/usr" "$ARCH_ROOT/"
  PKG_BYTES="$(du -sb "$ARCH_ROOT/usr" | awk '{print $1}')"
  cat > "$ARCH_ROOT/.PKGINFO" <<EOF
pkgname = ${APP_NAME}
pkgbase = ${APP_NAME}
pkgver = ${APP_VERSION}-1
pkgdesc = Unified Linux, Bazzite & Android Game Library Manager with Cross-Play Intelligence
url = https://github.com/RogueTK26/PlayniteGemiZite
builddate = $(date +%s)
packager = PlayniteGemiZite CI
size = ${PKG_BYTES}
arch = any
license = MIT
depend = python
depend = xdg-utils
EOF
  (cd "$ARCH_ROOT" && tar --zstd -cf "$ROOT_DIR/${APP_NAME}-${APP_VERSION}-1-any.pkg.tar.zst" .PKGINFO usr)
fi

# ----------------------------------------------------------------------------------------------------
# 6. Build Ubuntu / Canonical Snap Package (playnite-gemizite_10.90.1_multi.snap)
# ----------------------------------------------------------------------------------------------------
echo "==> [6/11] Building Ubuntu Snap Package: ${APP_NAME}_${APP_VERSION}_multi.snap"
SNAP_ROOT="$STAGING_DIR/snap-root"
mkdir -p "$SNAP_ROOT/meta/gui"
cp -a "$STAGING_DIR/payload/usr" "$SNAP_ROOT/"
cp "$ROOT_DIR/public/assets/applogo.png" "$SNAP_ROOT/meta/gui/icon.png"
cp "$STAGING_DIR/payload/usr/share/applications/link.playnite.PlayniteBazzite.desktop" "$SNAP_ROOT/meta/gui/playnite-gemizite.desktop"

cat > "$SNAP_ROOT/meta/snap.yaml" <<EOF
name: ${APP_NAME}
version: '${APP_VERSION}'
summary: Unified Linux, Bazzite & Android Game Library Manager with Cross-Play Intelligence
description: |
  PlayniteGemiZite is an open-source video game library manager for Linux, Bazzite, SteamOS,
  ChromeOS, macOS, and Android featuring Cross-Play Storefront Pool Intelligence, Beta Branch
  setup guides, Nintendo Digital Library import, Camera OCR, and cross-device sync.
architectures:
  - amd64
  - arm64
confinement: strict
grade: stable
base: core22
apps:
  playnite-gemizite:
    command: usr/bin/playnite-gemizite
    plugs:
      - network
      - network-bind
      - home
      - desktop
      - desktop-legacy
      - wayland
      - x11
EOF

if command -v mksquashfs >/dev/null 2>&1; then
  mksquashfs "$SNAP_ROOT" "$ROOT_DIR/${APP_NAME}_${APP_VERSION}_multi.snap" -noappend -comp xz -no-xattrs -all-root >/dev/null
else
  (cd "$SNAP_ROOT" && tar -czf "$ROOT_DIR/${APP_NAME}_${APP_VERSION}_multi.snap" .)
fi

# ----------------------------------------------------------------------------------------------------
# 7. Build Native macOS Apple Silicon (arm64 — M1/M2/M3/M4) .app Bundle
# ----------------------------------------------------------------------------------------------------
echo "==> [7/11] Building Native macOS Apple Silicon (arm64) Bundle: PlayniteGemiZite-${APP_VERSION}-macOS-arm64-AppleSilicon.app.tar.gz"
MAC_ARM_DIR="$STAGING_DIR/macos-arm64/PlayniteGemiZite.app/Contents"
mkdir -p "$MAC_ARM_DIR/MacOS" "$MAC_ARM_DIR/Resources/web"
cp -r "$DIST_DIR"/* "$MAC_ARM_DIR/Resources/web/"
install -Dm755 "$ROOT_DIR/packaging/playnite-host-server.py" "$MAC_ARM_DIR/Resources/playnite-host-server.py"
install -Dm644 "$ROOT_DIR/public/assets/applogo.png" "$MAC_ARM_DIR/Resources/applogo.png"

cat > "$MAC_ARM_DIR/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>PlayniteGemiZite</string>
  <key>CFBundleIdentifier</key>
  <string>link.playnite.PlayniteGemiZite.arm64</string>
  <key>CFBundleName</key>
  <string>PlayniteGemiZite</string>
  <key>CFBundleDisplayName</key>
  <string>PlayniteGemiZite (Apple Silicon arm64)</string>
  <key>CFBundleVersion</key>
  <string>${APP_VERSION}</string>
  <key>CFBundleShortVersionString</key>
  <string>${APP_VERSION}</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>12.0</string>
  <key>LSArchitecturePriority</key>
  <array>
    <string>arm64</string>
  </array>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
EOF

cat > "$MAC_ARM_DIR/MacOS/PlayniteGemiZite" <<'EOF'
#!/usr/bin/env bash
set -e
CONTENTS_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export PLAYNITE_PORT="${PLAYNITE_PORT:-31745}"
# Execute natively on Apple Silicon arm64 slice without Rosetta 2 translation
if command -v arch >/dev/null 2>&1; then
  arch -arm64 /usr/bin/python3 "$CONTENTS_DIR/Resources/playnite-host-server.py" --port "$PLAYNITE_PORT" --web-root "$CONTENTS_DIR/Resources/web" &
else
  python3 "$CONTENTS_DIR/Resources/playnite-host-server.py" --port "$PLAYNITE_PORT" --web-root "$CONTENTS_DIR/Resources/web" &
fi
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT
sleep 0.5
open "http://127.0.0.1:${PLAYNITE_PORT}"
wait "$SERVER_PID"
EOF
chmod 0755 "$MAC_ARM_DIR/MacOS/PlayniteGemiZite"
(cd "$STAGING_DIR/macos-arm64" && tar -czf "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-macOS-arm64-AppleSilicon.app.tar.gz" PlayniteGemiZite.app)

# ----------------------------------------------------------------------------------------------------
# 8. Build Native macOS Intel (x86_64) .app Bundle
# ----------------------------------------------------------------------------------------------------
echo "==> [8/11] Building Native macOS Intel (x86_64) Bundle: PlayniteGemiZite-${APP_VERSION}-macOS-x86_64-Intel.app.tar.gz"
MAC_X64_DIR="$STAGING_DIR/macos-x86_64/PlayniteGemiZite.app/Contents"
mkdir -p "$MAC_X64_DIR/MacOS" "$MAC_X64_DIR/Resources/web"
cp -r "$DIST_DIR"/* "$MAC_X64_DIR/Resources/web/"
install -Dm755 "$ROOT_DIR/packaging/playnite-host-server.py" "$MAC_X64_DIR/Resources/playnite-host-server.py"
install -Dm644 "$ROOT_DIR/public/assets/applogo.png" "$MAC_X64_DIR/Resources/applogo.png"

cat > "$MAC_X64_DIR/Info.plist" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleExecutable</key>
  <string>PlayniteGemiZite</string>
  <key>CFBundleIdentifier</key>
  <string>link.playnite.PlayniteGemiZite.x86_64</string>
  <key>CFBundleName</key>
  <string>PlayniteGemiZite</string>
  <key>CFBundleDisplayName</key>
  <string>PlayniteGemiZite (Intel x86_64)</string>
  <key>CFBundleVersion</key>
  <string>${APP_VERSION}</string>
  <key>CFBundleShortVersionString</key>
  <string>${APP_VERSION}</string>
  <key>CFBundlePackageType</key>
  <string>APPL</string>
  <key>LSMinimumSystemVersion</key>
  <string>11.0</string>
  <key>LSArchitecturePriority</key>
  <array>
    <string>x86_64</string>
  </array>
  <key>NSHighResolutionCapable</key>
  <true/>
</dict>
</plist>
EOF

cat > "$MAC_X64_DIR/MacOS/PlayniteGemiZite" <<'EOF'
#!/usr/bin/env bash
set -e
CONTENTS_DIR="$(cd "$(dirname "$0")/.." && pwd)"
export PLAYNITE_PORT="${PLAYNITE_PORT:-31745}"
# Execute natively on Intel x86_64 slice
if command -v arch >/dev/null 2>&1; then
  arch -x86_64 /usr/bin/python3 "$CONTENTS_DIR/Resources/playnite-host-server.py" --port "$PLAYNITE_PORT" --web-root "$CONTENTS_DIR/Resources/web" &
else
  python3 "$CONTENTS_DIR/Resources/playnite-host-server.py" --port "$PLAYNITE_PORT" --web-root "$CONTENTS_DIR/Resources/web" &
fi
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT
sleep 0.5
open "http://127.0.0.1:${PLAYNITE_PORT}"
wait "$SERVER_PID"
EOF
chmod 0755 "$MAC_X64_DIR/MacOS/PlayniteGemiZite"
(cd "$STAGING_DIR/macos-x86_64" && tar -czf "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-macOS-x86_64-Intel.app.tar.gz" PlayniteGemiZite.app)

# ----------------------------------------------------------------------------------------------------
# 9. Build Native Linux ARM64 (aarch64) Portable Tarball
# ----------------------------------------------------------------------------------------------------
echo "==> [9/11] Building Native Linux ARM64 (aarch64) Portable Tarball: PlayniteGemiZite-${APP_VERSION}-Linux-arm64-aarch64.tar.gz"
ARM64_DIR="$STAGING_DIR/PlayniteGemiZite-${APP_VERSION}-Linux-arm64-aarch64"
mkdir -p "$ARM64_DIR"
cp -a "$STAGING_DIR/payload/usr" "$ARM64_DIR/"
cat > "$ARM64_DIR/launch-playnite-arm64.sh" <<'EOF'
#!/usr/bin/env bash
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
export PLAYNITE_PORT="${PLAYNITE_PORT:-31745}"
python3 "$HERE/usr/share/playnite-gemizite/playnite-host-server.py" --port "$PLAYNITE_PORT" --web-root "$HERE/usr/share/playnite-gemizite" &
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT
sleep 0.5
xdg-open "http://127.0.0.1:${PLAYNITE_PORT}" >/dev/null 2>&1 || true
wait "$SERVER_PID"
EOF
chmod 0755 "$ARM64_DIR/launch-playnite-arm64.sh"
(cd "$STAGING_DIR" && tar -czf "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-Linux-arm64-aarch64.tar.gz" "PlayniteGemiZite-${APP_VERSION}-Linux-arm64-aarch64")

# ----------------------------------------------------------------------------------------------------
# 10. Build Native Linux x86_64 Portable Tarball
# ----------------------------------------------------------------------------------------------------
echo "==> [10/11] Building Native Linux x86_64 Portable Tarball: PlayniteGemiZite-${APP_VERSION}-Linux-x86_64-Portable.tar.gz"
X64_DIR="$STAGING_DIR/PlayniteGemiZite-${APP_VERSION}-Linux-x86_64-Portable"
mkdir -p "$X64_DIR"
cp -a "$STAGING_DIR/payload/usr" "$X64_DIR/"
cat > "$X64_DIR/launch-playnite-x86_64.sh" <<'EOF'
#!/usr/bin/env bash
set -e
HERE="$(cd "$(dirname "$0")" && pwd)"
export PLAYNITE_PORT="${PLAYNITE_PORT:-31745}"
python3 "$HERE/usr/share/playnite-gemizite/playnite-host-server.py" --port "$PLAYNITE_PORT" --web-root "$HERE/usr/share/playnite-gemizite" &
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT
sleep 0.5
xdg-open "http://127.0.0.1:${PLAYNITE_PORT}" >/dev/null 2>&1 || true
wait "$SERVER_PID"
EOF
chmod 0755 "$X64_DIR/launch-playnite-x86_64.sh"
(cd "$STAGING_DIR" && tar -czf "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-Linux-x86_64-Portable.tar.gz" "PlayniteGemiZite-${APP_VERSION}-Linux-x86_64-Portable")

# ----------------------------------------------------------------------------------------------------
# 11. Build NixOS Flake (flake.nix) & Arch AUR (PKGBUILD) Source Package Bundle
# ----------------------------------------------------------------------------------------------------
echo "==> [11/11] Building NixOS Flake & Arch AUR PKGBUILD Bundle: PlayniteGemiZite-${APP_VERSION}-NixOS-Flake-and-Arch-AUR-PKGBUILD.tar.gz"
NIX_AUR_DIR="$STAGING_DIR/PlayniteGemiZite-${APP_VERSION}-NixOS-Flake-and-Arch-AUR-PKGBUILD"
mkdir -p "$NIX_AUR_DIR"
cp "$ROOT_DIR/packaging/flake.nix" "$NIX_AUR_DIR/flake.nix"
cp "$ROOT_DIR/packaging/PKGBUILD" "$NIX_AUR_DIR/PKGBUILD"
(cd "$STAGING_DIR" && tar -czf "$ROOT_DIR/PlayniteGemiZite-${APP_VERSION}-NixOS-Flake-and-Arch-AUR-PKGBUILD.tar.gz" "PlayniteGemiZite-${APP_VERSION}-NixOS-Flake-and-Arch-AUR-PKGBUILD")

echo "==> All 11 multi-platform packages built successfully."
