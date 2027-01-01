#!/bin/sh
# Opens a separate browser profile with every extension in this repo loaded.
# Run it again after changing code: it restarts that browser so the new code
# loads. The main browser profile is never touched.
#
# Google Chrome ignores --load-extension since version 137. Chromium, Helium
# and Chrome for Testing still accept it. Set BROWSER to use another one.
set -eu
cd "$(dirname "$0")"

BROWSER="${BROWSER:-/Applications/Helium.app/Contents/MacOS/Helium}"
PROFILE="${PROFILE:-$HOME/.helium-dev}"
# Remote debugging lets scripts drive this profile for testing. It listens on
# 127.0.0.1 only.
PORT="${PORT:-9333}"

exts=""
for manifest in */manifest.json; do
  # Chromium no longer loads Manifest V2, which bangs needs to redirect searches.
  grep -q '"manifest_version": 2' "$manifest" && continue
  exts="$exts,$PWD/${manifest%/manifest.json}"
done
exts="${exts#,}"

pid=$(lsof -tnP -iTCP:"$PORT" -sTCP:LISTEN | head -n 1 || true)
if [ -n "$pid" ]; then
  if ps -o args= -p "$pid" | grep -q -- "--user-data-dir=$PROFILE"; then
    kill "$pid"
    while kill -0 "$pid" 2>/dev/null; do sleep 0.2; done
  else
    echo "Port $PORT is in use by another process (PID $pid). Set PORT to a free one." >&2
    exit 1
  fi
fi

nohup "$BROWSER" \
  --user-data-dir="$PROFILE" \
  --no-first-run \
  --no-default-browser-check \
  --hide-crash-restore-bubble \
  --remote-debugging-port="$PORT" \
  --load-extension="$exts" \
  "$@" >/dev/null 2>&1 &

echo "Loaded: $(echo "$exts" | tr ',' '\n' | sed 's|.*/||' | paste -sd ' ' -)"
