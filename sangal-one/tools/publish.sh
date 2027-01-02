#!/bin/sh
# Makes the version of the preview the live version, exactly as it was seen there. The version before stays in site-before/.
# Usage: tools/publish.sh FOLDER_OF_THE_LIVE_GAME
# Back to the version before: rsync -a --delete --exclude vorschau site-before/ site/
set -e
cd "$1"
[ -f site/vorschau/index.html ] || { echo "There is no preview"; exit 1; }
rsync -a --delete --exclude /vorschau --link-dest="$PWD/site/" site/ site-before/
rsync -a --delete --delay-updates --exclude /vorschau site/vorschau/ site/
echo "Live version updated"
