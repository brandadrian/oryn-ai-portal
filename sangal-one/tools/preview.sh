#!/bin/sh
# Shows a working copy of src under /vorschau/ of the live address, without touching the live version.
# Usage: tools/preview.sh FOLDER_WITH_SRC
set -e
cd "$(dirname "$0")/.."; mkdir -p src/vorschau
rsync -a --delete --exclude data --exclude assets --exclude versionen --exclude vorschau "$1/" src/vorschau/
ln -sfn ../data src/vorschau/data; ln -sfn ../assets src/vorschau/assets
