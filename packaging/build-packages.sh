#!/usr/bin/env bash
# ====================================================================================================
# PlayniteGemiZite — Universal Linux GUI Package Builder (.AppImage, .deb, .rpm, .pkg.tar.zst)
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
install -Dm755 "$ROOT_DIR/packaging/playnite-host-server.py" "$STAGING_DIR/payload/usr/share/playnite-gemizite/playnite-host-server.py"
install -Dm755 "$ROOT_DIR/flatpak/playnite-bazzite-launcher.sh" "$STAGING_DIR/payload/usr/bin/playnite-gemizite"
ln -sf playnite-gemizite "$STAGING_DIR/payload/usr/bin/playnite-bazzite"

install -Dm644 "$ROOT_DIR/flatpak/link.playnite.PlayniteBazzite.desktop" "$STAGING_DIR/payload/usr/share/applications/link.playnite.PlayniteBazzite.desktop"
sed -i 's/Exec=playnite-bazzite/Exec=playnite-gemizite/g' "$STAGING_DIR/payload/usr/share/applications/link.playnite.PlayniteBazzite.desktop"
install -Dm644 "$ROOT_DIR/flatpak/link.playnite.PlayniteBazzite.metainfo.xml" "$STAGING_DIR/payload/usr/share/metainfo/link.playnite.PlayniteBazzite.metainfo.xml"
install -Dm644 "$ROOT_DIR/flatpak/link.playnite.PlayniteBazzite.metainfo.xml" "$STAGING_DIR/payload/usr/share/metainfo/link.playnite.PlayniteBazzite.appdata.xml"
install -Dm644 "$ROOT_DIR/public/assets/applogo.png" "$STAGING_DIR/payload/usr/share/icons/hicolor/256x256/apps/link.playnite.PlayniteBazzite.png"
install -Dm644 "$ROOT_DIR/public/assets/applogo.png" "$STAGING_DIR/payload/usr/share/pixmaps/link.playnite.PlayniteBazzite.png"

# 1. Build Debian/Ubuntu/Mint/Pop!_OS/Zorin/Elementary/KDE neon/Linux Lite/MX (.deb)
echo "==> Building Debian/Ubuntu GUI Package: ${APP_NAME}_${APP_VERSION}_all.deb"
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
Description: Unified Linux, Bazzite & Android Game Library Manager
 PlayniteGemiZite is an open-source video game library manager with support for
 Steam, itch.io, Epic Games Launcher (UMU), Heroic, Lutris, Nintendo Digital Shops,
 Flatpak, EmuDeck/RetroArch, Waydroid, Distrobox, and cross-device Backup & Sync.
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

# 2. Build Portable Universal AppImage (PlayniteGemiZite-10.90.1-x86_64.AppImage)
echo "==> Building Universal AppImage: PlayniteGemiZite-${APP_VERSION}-x86_64.AppImage"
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

# 3. Build Fedora / Nobara / openSUSE / Mageia RPM (.rpm) if rpmbuild is available
if command -v rpmbuild >/dev/null 2>&1; then
  echo "==> Building RPM GUI Package: ${APP_NAME}-${APP_VERSION}-1.noarch.rpm"
  RPM_TOP="$STAGING_DIR/rpmbuild"
  mkdir -p "$RPM_TOP"/{BUILD,RPMS,SOURCES,SPECS,SRPMS}
  cat > "$RPM_TOP/SPECS/${APP_NAME}.spec" <<EOF
Name:           ${APP_NAME}
Version:        ${APP_VERSION}
Release:        1
Summary:        Unified Linux, Bazzite & Android Game Library Manager
License:        MIT
BuildArch:      noarch
Requires:       python3, xdg-utils

%description
Open-source video game library manager for Linux, Bazzite, SteamOS, and Android.

%install
mkdir -p %{buildroot}
cp -a ${STAGING_DIR}/payload/usr %{buildroot}/

%files
/usr/bin/playnite-gemizite
/usr/bin/playnite-bazzite
/usr/share/playnite-gemizite
/usr/share/applications/link.playnite.PlayniteBazzite.desktop
/usr/share/metainfo/link.playnite.PlayniteBazzite.metainfo.xml
/usr/share/metainfo/link.playnite.PlayniteBazzite.appdata.xml
/usr/share/icons/hicolor/256x256/apps/link.playnite.PlayniteBazzite.png
/usr/share/pixmaps/link.playnite.PlayniteBazzite.png
EOF
  rpmbuild --define "_topdir $RPM_TOP" -bb "$RPM_TOP/SPECS/${APP_NAME}.spec"
  cp "$RPM_TOP/RPMS/noarch/${APP_NAME}-${APP_VERSION}-1.noarch.rpm" "$ROOT_DIR/"
fi

# 4. Build Manjaro / Arch / EndeavourOS / Garuda / CachyOS Pacman Package (.pkg.tar.zst)
if command -v zstd >/dev/null 2>&1; then
  echo "==> Building Arch/Manjaro Pacman Package: ${APP_NAME}-${APP_VERSION}-1-any.pkg.tar.zst"
  ARCH_ROOT="$STAGING_DIR/arch-root"
  mkdir -p "$ARCH_ROOT"
  cp -a "$STAGING_DIR/payload/usr" "$ARCH_ROOT/"
  PKG_BYTES="$(du -sb "$ARCH_ROOT/usr" | awk '{print $1}')"
  cat > "$ARCH_ROOT/.PKGINFO" <<EOF
pkgname = ${APP_NAME}
pkgbase = ${APP_NAME}
pkgver = ${APP_VERSION}-1
pkgdesc = Unified Linux, Bazzite & Android Game Library Manager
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

echo "==> Packaging complete."
