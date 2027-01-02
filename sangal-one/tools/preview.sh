#!/bin/sh
# Builds the game and shows it under /vorschau/ of the public address, without touching the live version.
# Usage: tools/preview.sh FOLDER_OF_THE_LIVE_GAME (the folder with docker-compose.yml and site/)
set -e
site=$(cd "$1" && pwd)/site
cd "$(dirname "$0")/.."
log=$(mktemp)
tools/node.sh npm run build > "$log" 2>&1 || { tail -30 "$log"; exit 1; }
rm "$log"
mkdir -p "$site/vorschau"
# Files that are the same as in the live version take no extra space
rsync -a --delete --delay-updates --link-dest="$site/" dist/ "$site/vorschau/"
echo "Preview updated"
