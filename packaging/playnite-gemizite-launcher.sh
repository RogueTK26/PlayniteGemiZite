#!/usr/bin/env bash
# PlayniteGemiZite — Native Linux Desktop & Gamescope Host Launcher
set -euo pipefail

PORT="${PLAYNITE_PORT:-43210}"
SHARE_DIR="/usr/share/playnite-gemizite"
if [ ! -d "$SHARE_DIR" ]; then
  SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
  SHARE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
fi

python3 "$SHARE_DIR/playnite-host-server.py" --port "$PORT" --web-root "$SHARE_DIR" &
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT

sleep 0.5
URL="http://127.0.0.1:${PORT}"

for BROWSER in xdg-open flatpak-spawn google-chrome chromium firefox; do
  if command -v "$BROWSER" >/dev/null 2>&1; then
    if [ "$BROWSER" = "flatpak-spawn" ]; then
      flatpak-spawn --host xdg-open "$URL" >/dev/null 2>&1 || true
    else
      "$BROWSER" "$URL" >/dev/null 2>&1 &
    fi
    break
  fi
done

wait "$SERVER_PID"
