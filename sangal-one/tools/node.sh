#!/bin/sh
# Runs npm or node for this project in a container, so that nothing has to be installed on the computer
# Usage: tools/node.sh npm run check
cd "$(dirname "$0")/.." && exec docker run --rm -u "$(id -u):$(id -g)" -e HOME=/tmp -e NPM_CONFIG_UPDATE_NOTIFIER=false -v "$PWD:/app" -w /app node:22-alpine "$@"
