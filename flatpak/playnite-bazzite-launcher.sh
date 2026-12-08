#!/usr/bin/env bash
# Universal Native Linux Package Entrypoint for PlayniteGemiZite (.deb / .rpm / .pkg.tar.zst)
set -euo pipefail

APP_ROOT="/usr/share/playnite-gemizite"
PORT=31745
URL="http://127.0.0.1:${PORT}"

open_ui() {
  if command -v xdg-open &>/dev/null; then
    xdg-open "$URL" >/dev/null 2>&1 &
  elif command -v gio &>/dev/null; then
    gio open "$URL" >/dev/null 2>&1 &
  fi
}

# If an instance of the local server is already listening on $PORT, open the UI window immediately
if python3 -c "import urllib.request; urllib.request.urlopen('${URL}', timeout=0.5)" >/dev/null 2>&1; then
  open_ui
  exit 0
fi

# Start embedded local HTTP & Linux Host Storefront Scanner server
if [ -f "$APP_ROOT/playnite-host-server.py" ]; then
  python3 "$APP_ROOT/playnite-host-server.py" "$PORT" "$APP_ROOT" >/dev/null 2>&1 &
else
  python3 -m http.server "$PORT" --directory "$APP_ROOT" --bind 127.0.0.1 >/dev/null 2>&1 &
fi
SERVER_PID=$!
trap "kill $SERVER_PID 2>/dev/null || true" EXIT

sleep 0.4
open_ui

wait $SERVER_PID
