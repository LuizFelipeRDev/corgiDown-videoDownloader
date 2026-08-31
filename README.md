# LueDownload

A portable desktop application for downloading music and videos from various sites. Built with Electron, Vite, React, and Tailwind CSS.

![License](https://img.shields.io/badge/license-Unlicense-blue)
![Version](https://img.shields.io/badge/version-1.0.0-brightgreen)

## Features

- **Video Download** — Download videos in 480p, 720p, or 1080p quality
- **Audio Download** — Extract audio in 192, 256, or 320 kbps MP3 format
- **Metadata Fetching** — Automatically retrieves title, author, duration, and thumbnail
- **Multi-site** — Supports YouTube, Dailymotion, Vimeo, and many more via yt-dlp
- **Persistent Settings** — Remembers your last selected tab and quality preferences
- **Portable** — No installation required. Run directly from any folder
- **Modern UI** — Pixel-art inspired interface with smooth animations

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | Electron 44 |
| Bundler | Vite 6 + electron-vite |
| Frontend | React 19 + TypeScript |
| Styling | Tailwind CSS 4 |
| Downloader | yt-dlp + ffmpeg |
| Runtime | Deno (for yt-dlp JS components) |

## Project Structure

```
lue-download/
├── assets/              # App icon and images
├── bin/                 # ffmpeg, ffprobe, ffplay
├── src/
│   ├── main/            # Electron main process
│   ├── preload/         # IPC bridge
│   └── renderer/        # React UI
├── tools/               # Build scripts
├── config.ini           # User configuration (auto-generated)
├── deno.exe             # Deno runtime
├── yt-dlp.exe           # yt-dlp binary
└── package.json
```

## Development

### Prerequisites

- Node.js 18+
- npm

### Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Build

```bash
# Full build (clean + compile + package)
npm run package
```

The output will be in `dist/win-unpacked/`.

### Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server with hot reload |
| `npm run build` | Compile TypeScript and bundle with Vite |
| `npm run package` | Full build: clean, compile, package, copy assets |
| `npm run dist` | Copy binaries to dist folder |
| `npm run clean` | Remove `dist/` and `out/` folders |

## Configuration

The app generates a `config.ini` file on first run:

```ini
; Download paths
ytdlp=
ffmpeg-bin=
deno=
destino=E:\Downloads

; User preferences (auto-saved)
tab=video
video-quality=720p
music-quality=320
```

## How It Works

1. Paste a URL into the input field
2. The app fetches media metadata (title, author, thumbnail)
3. Select your preferred quality
4. Click **DOWNLOAD** — the app handles downloading and conversion via yt-dlp and ffmpeg

## License

This project is licensed under the [Unlicense](LICENSE).
