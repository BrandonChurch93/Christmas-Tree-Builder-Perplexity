#!/usr/bin/env bash
# Downloads Blender 4.5.17 LTS (Linux x64) from an official mirror, checks its SHA-256, extracts it.
set -euo pipefail
V=4.5.17
F=blender-$V-linux-x64.tar.xz
SHA=b7d09d1aa7c346fed1e56390e815dbf1589d47324734fbad9e2007fe75ca0b8d
DEST=${1:-/home/user/tools}
mkdir -p "$DEST" && cd "$DEST"
if [ -x "blender-$V-linux-x64/blender" ]; then echo "PRESENT"; exit 0; fi
curl -sS -L -m 1500 -o "$F" "https://mirrors.ocf.berkeley.edu/blender/release/Blender4.5/$F"
echo "$SHA  $F" | sha256sum -c -
tar -xJf "$F"
rm -f "$F"
echo "EXTRACTED"
