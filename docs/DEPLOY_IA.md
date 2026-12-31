# Deploy Guide (AI)

Quick reference for deploying new versions of CorgiDown.

---

## Version Update

Update `package.json` line 4:

```json
"version": "X.Y.Z"
```

---

## Build

```powershell
# 1. Compile + bundle
npm run build

# 2. Package Electron app
npx electron-builder --dir

# 3. Copy binaries (yt-dlp, deno, ffmpeg, assets)
node tools/dist.js
```

Output: `dist/win-unpacked/` (portable app folder).

---

## Portable Zip

```powershell
$name = "CorgiDown-vX.Y.Z"
Compress-Archive -Path "dist\win-unpacked\*" -DestinationPath "$name.zip" -Force
```

Output: `CorgiDown-vX.Y.Z.zip` (root folder).

---

## Commit & Push

```powershell
git add -A
git commit -m "feat: vX.Y.Z - <description>"
git tag -a vX.Y.Z -m "Release vX.Y.Z"
git push origin main --tags
```

---

## GitHub Release

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" release create vX.Y.Z "CorgiDown-vX.Y.Z.zip" `
  --title "CorgiDown vX.Y.Z" `
  --notes "<release notes>" `
  --repo "LuizFelipeRDev/yt-lue-download"
```

---

## File Structure

```
src/
  main/
    index.ts          # IPC handlers, app lifecycle
    config.js         # Config read/write (config.ini)
    downloader.js     # yt-dlp spawn, download logic
    metadata.js       # Metadata extraction
    paths.js          # Path resolution (yt-dlp, ffmpeg, deno)
  preload/
    index.ts          # IPC bridge (contextBridge)
  renderer/
    src/
      App.tsx         # Main UI (React + Tailwind)
config.ini            # User config (auto-generated)
```

---

## Config Keys

| Key | Default | Description |
|-----|---------|-------------|
| `download-playlist` | `false` | Download full playlist |
| `cover-media` | `false` | Embed thumbnail in audio |
| `show-filesize` | `false` | Fetch per-track filesize (~1-2s extra/track) |
| `tab` | `video` | Active tab (`video` or `music`) |
| `video-quality` | `720p` | Video quality |
| `music-quality` | `192` | Audio bitrate (kbps) |
| `github-token` | `` | Optional token for private repo update checks/downloads |

---

## Auto-update

- Checks latest GitHub release on startup and in Settings > General
- Compares release tag with `package.json` version
- Downloads the release `.zip` asset, extracts to temp and installs after quit, then restarts `CorgiDown.exe`
- Public repo: works without token
- Private repo: add `github-token=<token>` to `config.ini` or set `GITHUB_TOKEN`/`GH_TOKEN`; otherwise user can open GitHub releases page

---

## Key Behaviors

### Playlist Subfolder
- `download-playlist=true` + playlist URL -> files go to `dest/<playlist_name>/`
- Detects playlist name from stderr: `Downloading playlist: <name>`
- Post-download: moves files from `dest/` to `dest/<playlist_name>/`

### Show Filesize
- `show-filesize=true` -> fetches individual `--dump-json` per track
- `show-filesize=false` -> no filesize shown (faster)
- Flat-playlist dump only returns 1 track for `watch?v=...&list=...` URLs
- Individual fetch required for accurate filesize per track

### Cookie Fallback
- Tries Chrome, Firefox, Edge, then no cookies
- `preFetchPlaylistMetadata` runs before download for track list
- `runOnce` handles the actual download with cookie rotation on failure

---

## Changelog

### v1.4.2
- fix: YouTube download (yt-dlp 2026.12.12 + cookie fallback in metadata)
- fix: playlist folder `NA` on single videos (`%(playlist_title|)s`)
- feat: portable auto-update from GitHub releases (check, download, install, restart)
- feat: `github-token` config for private repo updates

### v1.3.0
- feat: playlist subfolder (files go to `dest/<playlist_name>/`)
- feat: `show-filesize` config option with per-track metadata fetch
- feat: tooltip on filesize option warning about delay
- fix: TAMANHO only shown when show-filesize is enabled

### v1.2.0
- feat: playlist metadata display
- feat: cover media (thumbnail embed)
- feat: limpar URL button

### v1.1.0
- feat: multiplatform support
- rename to CorgiDown

### v1.0.0
- Initial release
