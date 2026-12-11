#!/usr/bin/env bash
# The Phase 0 measuring run, one browser job after another. Detached; log in out/work/phase0-run.log.
set -u
cd "$(dirname "$0")/.."
mkdir -p out/work/stills
echo "start $(TZ=America/Boise date '+%-I:%M %p MT')"
node tools/still.mjs --format hd --tier preview --frame 300 --out out/work/stills/test-wide-hd.png
node tools/still.mjs --format hd --tier look --frame 300 --view glow --out out/work/stills/test-glow-hd.png
node tools/caps.mjs > out/work/caps.log 2>&1; echo "caps exit $?"
node tools/determinism.mjs; echo "determinism exit $?"
node tools/budget.mjs --formats preview,hd,uhd,square,tall --cap 150; echo "budget exit $?"
echo "end $(TZ=America/Boise date '+%-I:%M %p MT')"
