#!/bin/bash
# For an AI in the cloud: waits until the bell repository changes, then ends. That end is what wakes the AI.
# usage: listen.sh owner/name <last seen commit, or - for "now"> [minutes]
u="https://github.com/$1"; last="$2"; end=$(( $(date +%s) + ${3:-60}*60 ))
now() { timeout 15 git ls-remote "$u" HEAD 2>/dev/null | cut -f1; }
[ "$last" = "-" ] && last=$(now)
while [ "$(date +%s)" -lt "$end" ]; do
  h=$(now); if [ -n "$h" ] && [ "$h" != "$last" ]; then echo "THE BELL RANG $(date +%T) $h"; exit 0; fi
  sleep 5
done
echo "TIME OVER $(date +%T), last commit $last"
