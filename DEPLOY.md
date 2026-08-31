# Deploy Guide

How to build and release YtLueDownload.

---

## Prerequisites

- Node.js 18+
- npm
- GitHub CLI (`gh`) installed and authenticated

### Authenticate GitHub CLI

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" auth login
```

Select:
1. `GitHub.com`
2. `HTTPS`
3. `Y` (yes)
4. `Login with a web browser`

Follow the instructions to complete authentication.

---

## Build Steps (PowerShell)

```powershell
# 1. Navigate to project
cd "E:\04-Programas Divesos\yt-dlp-master"

# 2. Clean old builds
Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force out -ErrorAction SilentlyContinue

# 3. Compile TypeScript + bundle with Vite
npm run build

# 4. Package with electron-builder (creates dist/win-unpacked/)
npx electron-builder --dir

# 5. Copy binaries (yt-dlp, deno, ffmpeg, config) to dist
node tools/dist.js

# 6. Create portable zip
Compress-Archive -Path "dist\win-unpacked\*" -DestinationPath "YtLueDownload-portable.zip" -Force
```

---

## Release Steps

```powershell
# 1. Stage all files
git add -A

# 2. Commit
git commit -m "feat: v1.x.x description"

# 3. Create tag
git tag -a v1.x.x -m "Release v1.x.x"

# 4. Push commit and tags
git push origin main --tags

# 5. Create GitHub release with zip attached
& "C:\Program Files\GitHub CLI\gh.exe" release create v1.x.x "YtLueDownload-portable.zip" `
  --title "YtLueDownload v1.x.x" `
  --notes "Release notes here" `
  --repo "LuizFelipeRDev/yt-lue-download"
```

---

## Quick Script (copy and paste)

```powershell
cd "E:\04-Programas Divesos\yt-dlp-master"; Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue; Remove-Item -Recurse -Force out -ErrorAction SilentlyContinue; npm run build; npx electron-builder --dir; node tools/dist.js; Compress-Archive -Path "dist\win-unpacked\*" -DestinationPath "YtLueDownload-portable.zip" -Force; git add -A; git commit -m "release: v1.x.x"; git tag -a v1.x.x -m "Release v1.x.x"; git push origin main --tags; & "C:\Program Files\GitHub CLI\gh.exe" release create v1.x.x "YtLueDownload-portable.zip" --title "YtLueDownload v1.x.x" --notes "Release v1.x.x" --repo "LuizFelipeRDev/yt-lue-download"
```

Replace `v1.x.x` with the actual version number.

---

## File Structure After Build

```
dist/win-unpacked/
  YtLueDownload.exe     # Main executable
  assets/               # App icon (ytluedownload.ico)
  bin/                  # ffmpeg, ffprobe, ffplay
  yt-dlp.exe            # Downloader
  deno.exe              # JS runtime
  config.ini            # User config (auto-generated)
  resources/app.asar    # Bundled app
  ...                   # Electron files
```
