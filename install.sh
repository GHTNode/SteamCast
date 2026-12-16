#!/usr/bin/env bash
# SteamCast installer for macOS. Run in Terminal:
#   curl -fsSL https://raw.githubusercontent.com/GHTNode/SteamCast/main/install.sh | bash
set -euo pipefail
dir="$HOME/SteamCast"

node_ok() {
  command -v node >/dev/null || return 1
  node -e 'const [a,b,c]=process.versions.node.split(".").map(Number);process.exit(a>22||(a==22&&(b>22||(b==22&&c>=2)))?0:1)'
}

if ! node_ok; then
  if command -v brew >/dev/null; then
    echo "Node.js 22.22.2 or newer is needed. Installing with Homebrew..."
    brew install node
  fi
  node_ok || { echo "Install Node.js 22.22.2 or newer from https://nodejs.org and run this again."; exit 1; }
fi

echo "Downloading SteamCast to $dir ..."
tmp="$(mktemp -d)"
curl -fsSL https://github.com/GHTNode/SteamCast/archive/refs/heads/main.tar.gz | tar -xz -C "$tmp"
rm -rf "$dir"
mv "$tmp/SteamCast-main" "$dir"
rm -rf "$tmp"

cd "$dir"
echo "Installing dependencies..."
npm ci --no-audit --no-fund

echo
echo "Loading SteamCast into Raycast. Make sure Raycast is running."
echo "Once 'Steam Player Count' shows up in Raycast, press Ctrl+C here. The extension stays installed."
echo
# stdin is the piped script under curl|bash; give ray the terminal instead
npm run dev </dev/tty
