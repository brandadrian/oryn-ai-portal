#!/bin/sh
# Runs the browser tests in a container and prints only failures. Details: test-results/
#
# tools/test.sh                        all browser tests, PC and phone
<<<<<<< HEAD
# tools/test.sh hotspots               one group: start, hotspots, play, pipo, trudi, menus, phone, football, missions, stadium, sound, transit, traffic, bus, windows, years, session, pictures, memory, speed
=======
# tools/test.sh hotspots               one group: start, loading, hotspots, play, pipo, trudi, menus, phone, football, stadium, sound, transit, traffic, windows, years, session, pictures, memory, speed
>>>>>>> bebdf82aab29b5bcba52186aafd8a30e9a57139d
# tools/test.sh hotspots Olma          one place or one test, part of the name is enough
# tools/test.sh pictures Olma --accept takes the new picture as the reference
#
# GAME_URL=https://… tests a published version that was built with "npm run build:test"
# RENDER_DEVICE=/dev/dri/renderD128 chooses another graphics card
set -e
cd "$(dirname "$0")/.."
group=${1:-all}
[ $# -gt 0 ] && shift
name=
options=
for argument in "$@"; do
  case $argument in
    --accept) options="$options --update-snapshots" ;;
    --*) options="$options $argument" ;;
    *) name=$argument ;;
  esac
done

mkdir -p test-results
if [ -z "$GAME_URL" ]; then
  tools/node.sh npm run build:test > test-results/build.log 2>&1 || { tail -30 test-results/build.log; exit 1; }
fi
docker image inspect sangal-browser > /dev/null 2>&1 ||
  docker build -q -t sangal-browser -f tools/browser.Dockerfile tools > /dev/null

device=${RENDER_DEVICE:-$(ls /dev/dri/renderD* | tail -1)}
# shellcheck disable=SC2086
exec docker run --rm --init --network host --memory 5g \
  --user "$(id -u):$(id -g)" --group-add "$(stat -c %g "$device")" --device "$device" \
  -e HOME=/tmp -e GAME_URL -e GAME_PORT -v "$PWD:/app" -w /app \
  -e NODE_NO_WARNINGS=1 sangal-browser \
  npm run --silent "test:$group" -- ${name:+--grep "$name"} $options
