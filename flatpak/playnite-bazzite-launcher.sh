#!/usr/bin/env bash
# ====================================================================================================
# PlayniteGemiZite — Universal Bazzite Flatpak, AppImage, Snap & Native Linux Package Entrypoint
# ====================================================================================================
set -euo pipefail

SCRIPT_PATH="$(readlink -f "${BASH_SOURCE[0]}" 2>/dev/null || echo "${BASH_SOURCE[0]}")"
SCRIPT_DIR="$(cd "$(dirname "$SCRIPT_PATH")" && pwd)"
PREFIX_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

# Resolve the directory containing index.html across Flatpak (/app), Native (/usr), Snap ($SNAP), and Portable builds
APP_ROOT=""
for CANDIDATE in \
  "${PLAYNITE_WEB_ROOT:-}" \
  "/app/share/playnite-bazzite" \
  "/app/share/playnite-gemizite" \
  "${SNAP:-}/usr/share/playnite-gemizite" \
  "${SNAP:-}/usr/share/playnite-bazzite" \
  "$PREFIX_DIR/share/playnite-bazzite" \
  "$PREFIX_DIR/share/playnite-gemizite" \
  "/usr/share/playnite-gemizite" \
  "/usr/share/playnite-bazzite" \
  "$SCRIPT_DIR"; do
  if [ -n "$CANDIDATE" ] && [ -f "$CANDIDATE/index.html" ]; then
    APP_ROOT="$CANDIDATE"
    break
  fi
done

if [ -z "$APP_ROOT" ]; then
  echo "PlayniteGemiZite Error: Could not locate web bundle (index.html)." >&2
  exit 1
fi

BASE_PORT="${PLAYNITE_PORT:-31745}"

open_ui() {
  local target_url="$1"
  if [ -f "/.flatpak-info" ] && command -v flatpak-spawn >/dev/null 2>&1; then
    flatpak-spawn --host xdg-open "$target_url" >/dev/null 2>&1 &
    return
  fi
  if command -v garcon-url-handler >/dev/null 2>&1; then
    garcon-url-handler "$target_url" >/dev/null 2>&1 &
    return
  fi
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$target_url" >/dev/null 2>&1 &
    return
  fi
  if command -v gio >/dev/null 2>&1; then
    gio open "$target_url" >/dev/null 2>&1 &
    return
  fi
}

# Clean up any broken legacy `python3 -m http.server` process from older builds
pkill -f "python3 -m http.server" >/dev/null 2>&1 || true
if [ -f "/.flatpak-info" ] && command -v flatpak-spawn >/dev/null 2>&1; then
  flatpak-spawn --host pkill -f "python3 -m http.server 31745" >/dev/null 2>&1 || true
fi

# Check whether a healthy PlayniteGemiZite server is already running on a port (must serve BOTH index.html and /api/host-library with HTTP 200)
is_healthy_playnite_server() {
  local check_port="$1"
  python3 - "$check_port" <<'PYEOF' >/dev/null 2>&1
import sys, urllib.request
port = sys.argv[1]
with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/host-library", timeout=0.6) as r1:
    if r1.status != 200:
        sys.exit(1)
with urllib.request.urlopen(f"http://127.0.0.1:{port}/index.html", timeout=0.6) as r2:
    if r2.status != 200:
        sys.exit(1)
sys.exit(0)
PYEOF
}

is_port_free() {
  local check_port="$1"
  python3 - "$check_port" <<'PYEOF' >/dev/null 2>&1
import socket, sys
port = int(sys.argv[1])
s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
try:
    s.bind(("127.0.0.1", port))
    sys.exit(0)
except OSError:
    sys.exit(1)
finally:
    s.close()
PYEOF
}

PORT="$BASE_PORT"
for CANDIDATE_PORT in "$BASE_PORT" 31746 31747 31748 31749 43210; do
  if is_healthy_playnite_server "$CANDIDATE_PORT"; then
    open_ui "http://127.0.0.1:${CANDIDATE_PORT}"
    exit 0
  fi
  if is_port_free "$CANDIDATE_PORT"; then
    PORT="$CANDIDATE_PORT"
    break
  fi
done

URL="http://127.0.0.1:${PORT}"

# Launch the PlayniteGemiZite local host server pointing explicitly at $APP_ROOT
if [ -f "$APP_ROOT/playnite-host-server.py" ]; then
  python3 "$APP_ROOT/playnite-host-server.py" --port "$PORT" --web-root "$APP_ROOT" >/dev/null 2>&1 &
else
  python3 -m http.server "$PORT" --directory "$APP_ROOT" --bind 127.0.0.1 >/dev/null 2>&1 &
fi
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT

# Wait up to 3 seconds for the HTTP server to respond with 200 OK on /index.html before opening browser
for _ in 1 2 3 4 5 6 7 8 9 10 11 12; do
  if python3 -c "import urllib.request; r = urllib.request.urlopen('${URL}/index.html', timeout=0.4); assert r.status == 200" >/dev/null 2>&1; then
    break
  fi
  sleep 0.25
done

open_ui "$URL"

wait "$SERVER_PID"
