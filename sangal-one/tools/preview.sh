#!/bin/sh
# Builds the game and shows it under /vorschau/ of the live address, without touching the live version.
# Data and pictures are shared with the live version: new files are added, existing ones stay as they are.
# Usage: tools/preview.sh FOLDER_OF_THE_LIVE_GAME (the folder with docker-compose.yml)
set -e
live=$(cd "$1" && pwd)/src
cd "$(dirname "$0")/.."
tools/node.sh npm run build > /tmp/sangal-build.log 2>&1 || { tail -30 /tmp/sangal-build.log; exit 1; }
mkdir -p "$live/vorschau"
rsync -a --ignore-existing public/data/ "$live/data/"
rsync -a --ignore-existing public/assets/ "$live/assets/"
rsync -a --delete --exclude data --exclude assets --exclude versionen dist/ "$live/vorschau/"
ln -sfn ../data "$live/vorschau/data"
ln -sfn ../assets "$live/vorschau/assets"
echo "Preview updated"
