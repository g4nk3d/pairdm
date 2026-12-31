#!/bin/sh
# Opens the room on macOS and Linux. It runs only on this computer. Ctrl+C or closing this window closes the room.
cd "$(dirname "$0")" || exit 1
command -v node >/dev/null 2>&1 || { echo "pAIrDM needs Node.js. Please get the LTS version from https://nodejs.org and try again."; exit 1; }
node server.mjs --check && exec node server.mjs
