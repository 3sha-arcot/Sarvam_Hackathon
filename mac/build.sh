#!/bin/bash
# Builds Pakku.app and opens it. Needs a Mac with macOS 14 or newer, and Apple's command line tools (xcode-select --install).
#   ./mac/build.sh                          the pet of kal-pakka.vercel.app
#   ./mac/build.sh http://localhost:3000    your own copy, while `npm run dev` runs
set -euo pipefail
cd "$(dirname "$0")"
SITE="${1:-https://kal-pakka.vercel.app}"
[[ "$SITE" =~ ^https?://[A-Za-z0-9.:-]+/?$ ]] || { echo "That isn't a web address: $SITE" >&2; exit 1; }
command -v swiftc >/dev/null || { echo "Install Apple's command line tools first: xcode-select --install" >&2; exit 1; }

APP="build/Pakku.app"
rm -rf "$APP" build/icon.iconset
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources" build/icon.iconset
swiftc -O -swift-version 5 -target "$(uname -m)-apple-macos14.0" KalPakkaPet.swift -o "$APP/Contents/MacOS/Pakku"

for size in 16 32 128 256 512; do
  sips -z $size $size icon.png --out "build/icon.iconset/icon_${size}x${size}.png" >/dev/null
  sips -z $((size * 2)) $((size * 2)) icon.png --out "build/icon.iconset/icon_${size}x${size}@2x.png" >/dev/null
done
iconutil -c icns build/icon.iconset -o "$APP/Contents/Resources/Pakku.icns"

cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleIdentifier</key><string>app.kalpakka.pakku</string>
  <key>CFBundleName</key><string>Pakku</string>
  <key>CFBundleExecutable</key><string>Pakku</string>
  <key>CFBundleIconFile</key><string>Pakku</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>LSUIElement</key><true/>
  <key>NSMicrophoneUsageDescription</key><string>So you can say a promise instead of typing it.</string>
  <key>NSAppTransportSecurity</key><dict><key>NSAllowsLocalNetworking</key><true/></dict>
  <key>KalPakkaSite</key><string>${SITE%/}</string>
</dict></plist>
PLIST
codesign --force --sign - "$APP" 2>/dev/null
rm -rf build/icon.iconset
echo "Built mac/$APP for $SITE"
echo "To keep it, drag it into Applications. It lives in the menu bar, so look there to quit."
[ -n "${NO_OPEN:-}" ] || open "$APP"
