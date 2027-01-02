#!/bin/sh
# Makes the version of the preview the live version, exactly as it was seen there. The version before stays in site-before/.
# Usage: tools/publish.sh FOLDER_OF_THE_LIVE_GAME
# Back to the version before: rsync -a --delete --exclude vorschau site-before/ site/
set -e
cd "$1"
[ -f site/vorschau/index.html ] || { echo "There is no preview"; exit 1; }
rsync -a --delete --exclude /vorschau --link-dest="$PWD/site/" site/ site-before/
rsync -a --delete --delay-updates --exclude /vorschau site/vorschau/ site/

# The address must answer with the new version every time, otherwise the version before comes back
address=https://sangalone.oryn.brandadrian.com/
build=$(grep -o 'code/index-[^"]*\.js' site/index.html)
for _ in 1 2 3 4 5 6 7 8 9 10; do
  if ! curl -fsS "$address" | grep -q "$build" || ! curl -fsS -o /dev/null "$address$build"; then
    rsync -a --delete --exclude /vorschau site-before/ site/
    echo "The address did not answer with the new version. The version before is live again."
    exit 1
  fi
done
echo "Live version updated and checked"
