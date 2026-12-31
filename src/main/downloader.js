import { spawn, execFile } from 'child_process'
import { promisify } from 'util'
import fs from 'fs'
import path from 'path'

const execFileAsync = promisify(execFile)
import { resolveYtDlp, resolveFfmpegBin, resolveDeno, resolveDestino } from './paths.js'

const BROWSERS = [
  { id: 'chrome', label: 'Chrome' },
  { id: 'firefox', label: 'Firefox' },
  { id: 'edge', label: 'Edge' }
]

function baseArgs({ cfg, dest }) {
  const ffmpeg = resolveFfmpegBin(cfg)
  const deno = resolveDeno(cfg)
  const isPlaylist = cfg['download-playlist'] === 'true'
  const outputTemplate = isPlaylist
    ? path.join(dest, '%(playlist_title|)s', '%(title)s.%(ext)s')
    : path.join(dest, '%(title)s.%(ext)s')
  const args = [
    '--js-runtimes', `deno:${deno}`,
    '--remote-components', 'ejs:npm',
    '--ffmpeg-location', ffmpeg,
    '--add-metadata',
    '-o', outputTemplate
  ]
  if (!isPlaylist) {
    args.push('--no-playlist')
  }
  return args
}

function typeArgs({ cfg, type, quality, audioLanguage, subtitleLanguage, embedSubs }) {
  const args = []
  if (type === 'music') {
    args.push('-x', '--audio-format', 'mp3')
    args.push('--audio-quality', quality)
    args.push('--postprocessor-args', 'ffmpeg:-ar 44100')
    args.push('--parse-metadata', 'uploader:%(artist)s')
    args.push('--parse-metadata', 'uploader:%(album_artist)s')
    if (cfg['cover-media'] === 'true') {
      args.push('--write-thumbnail')
    }
  } else {
    args.push('--embed-thumbnail')
    const maxHeight = parseInt(quality, 10) || 720

    let formatStr
    if (audioLanguage && audioLanguage !== 'padrao') {
      formatStr = `bv*[height<=${maxHeight}]+ba[language^=${audioLanguage}]/bv*[height<=${maxHeight}]+ba/b[height<=${maxHeight}]/bv*+ba/b/best`
    } else {
      formatStr = `bv*[height<=${maxHeight}]+ba/b[height<=${maxHeight}]/bv*+ba/b/best`
    }
    args.push('-f', formatStr, '--merge-output-format', 'mp4')

    if (embedSubs && subtitleLanguage && subtitleLanguage !== 'padrao') {
      args.push('--write-subs', '--write-auto-subs', '--sub-langs', subtitleLanguage, '--convert-subs', 'srt', '--embed-subs')
    }
  }
  return args
}

function runOnce(ytdlp, cliArgs, onProgress) {
  return new Promise((resolve, reject) => {
    const child = spawn(ytdlp, cliArgs, { windowsHide: true })
    let stderrOutput = ''
    let detectedPlaylistName = null

    child.stdout.on('data', (d) => {
      const lines = d.toString().split(/\r?\n/).filter(Boolean)
      for (const line of lines) {
        const playlistInfo = parsePlaylistProgress(line)
        if (playlistInfo) {
          console.log('[parse]', playlistInfo.type, JSON.stringify(playlistInfo))
          if (playlistInfo.type === 'playlist_start' && playlistInfo.playlistName) {
            detectedPlaylistName = playlistInfo.playlistName
          }
        }
        onProgress && onProgress({ percent: readPercent(line), line, playlist: playlistInfo })
      }
    })
    child.stderr.on('data', (d) => {
      const chunk = d.toString()
      stderrOutput += chunk
      const lines = chunk.split(/\r?\n/).filter(Boolean)
      for (const line of lines) {
        const playlistInfo = parsePlaylistProgress(line)
        if (playlistInfo) {
          console.log('[parse]', playlistInfo.type, JSON.stringify(playlistInfo))
          if (playlistInfo.type === 'playlist_start' && playlistInfo.playlistName) {
            detectedPlaylistName = playlistInfo.playlistName
          }
        }
        onProgress && onProgress({ percent: readPercent(line), line, playlist: playlistInfo })
      }
    })
    child.on('error', (err) => reject(err))
    child.on('close', (code) => {
      if (code === 0) resolve({ playlistName: detectedPlaylistName })
      else {
        const detail = stderrOutput.trim() || 'Sem detalhes'
        reject(new Error(`yt-dlp erro (codigo ${code}):\n${detail}`))
      }
    })
  })
}

function parsePlaylistProgress(line) {
  const playlistStartMatch = line.match(/Downloading playlist:\s*(.+)/i)
  if (playlistStartMatch) {
    return { type: 'playlist_start', playlistName: playlistStartMatch[1].trim() }
  }

  const progressMatch = line.match(/\[download\]\s+Downloading item\s+(\d+)\s+of\s+(\d+)/i)
    || line.match(/\[download\]\s+(\d+)\s+of\s+(\d+)/i)
  if (progressMatch) {
    return { type: 'playlist_progress', current: parseInt(progressMatch[1]), total: parseInt(progressMatch[2]) }
  }

  const titleMatch = line.match(/\[youtube\]\s+Title:\s*(.+)/i)
  if (titleMatch) {
    return { type: 'title', title: titleMatch[1].trim() }
  }

  const artistMatch = line.match(/\[youtube\]\s+Artist:\s*(.+)/i)
  if (artistMatch) {
    return { type: 'artist', artist: artistMatch[1].trim() }
  }

  const destMatch = line.match(/\[download\]\s+Destination:\s*(.+)/i)
  if (destMatch) {
    const filename = path.basename(destMatch[1])
    const name = path.parse(filename).name
    return { type: 'downloading', filename: name, title: name }
  }

  const mergeMatch = line.match(/\[Merger\]\s+Merging formats into\s+\"(.+)\"/i)
  if (mergeMatch) {
    const filename = path.basename(mergeMatch[1])
    const name = path.parse(filename).name
    return { type: 'merging', filename: name }
  }

  if (line.includes('[ExtractAudio]') || line.includes('Destination:') && line.includes('.mp3')) {
    return { type: 'converting' }
  }

  return null
}

function readPercent(text) {
  const m = text.match(/(\d+(?:\.\d+)?)%/)
  return m ? parseFloat(m[1]) : null
}

function normalizeForMatch(s) {
  return s.toLowerCase().replace(/[\s_\-.,;:!?()[\]{}'"\\/]+/g, ' ').trim()
}

async function cropAndEmbedThumbnail(dest, ffmpegPath, onlyFiles) {
  try {
    if (!fs.existsSync(ffmpegPath)) {
      console.error('[thumb] ffmpeg nao encontrado:', ffmpegPath)
      return
    }

    const dirs = [dest]
    for (const entry of fs.readdirSync(dest, { withFileTypes: true })) {
      if (entry.isDirectory() && !entry.name.startsWith('__')) {
        dirs.push(path.join(dest, entry.name))
      }
    }

    let mp3Files = []
    let imageFiles = []
    let searchDest = dest

    for (const dir of dirs) {
      const files = fs.readdirSync(dir)
      const mp3s = onlyFiles
        ? files.filter(f => onlyFiles.includes(f) && f.endsWith('.mp3') && !f.startsWith('__'))
        : files.filter(f => f.endsWith('.mp3') && !f.startsWith('__'))
      const imgs = files.filter(f => /\.(jpg|jpeg|webp|png|gif|tiff|bmp)$/i.test(f) && !f.startsWith('__'))
      if (mp3s.length > 0 && imgs.length > 0) {
        mp3Files = mp3s
        imageFiles = imgs
        searchDest = dir
        break
      }
    }

    console.log('[thumb] MP3s:', mp3Files.length, '| Images:', imageFiles.length, '| Dir:', searchDest)

    if (mp3Files.length === 0 || imageFiles.length === 0) return

    const usedImages = new Set()

    for (const mp3 of mp3Files) {
      const mp3Base = path.parse(mp3).name
      const mp3Path = path.join(searchDest, mp3)
      const mp3Norm = normalizeForMatch(mp3Base)

      const thumb = imageFiles.find(t => {
        if (usedImages.has(t)) return false
        const name = path.parse(t).name
        const nameNorm = normalizeForMatch(name)
        return nameNorm === mp3Norm || nameNorm.startsWith(mp3Norm) || mp3Norm.startsWith(nameNorm)
      })

      if (!thumb) {
        console.log('[thumb] Sem thumbnail para:', mp3Base, '| mp3Norm:', mp3Norm)
        continue
      }

      usedImages.add(thumb)
      console.log('[thumb] Processando:', mp3Base, '<-', thumb)
      await processThumbnail(searchDest, ffmpegPath, mp3Path, mp3Base, thumb)
    }
  } catch (err) {
    console.error('[thumb] Erro geral:', err.message, err.stderr)
  }
}

async function processThumbnail(dest, ffmpegPath, mp3Path, mp3Base, thumb) {
  const thumbPath = path.join(dest, thumb)
  const safeName = mp3Base.replace(/[^\w.-]/g, '_').slice(0, 60)
  const croppedPath = path.join(dest, `__cropped_${safeName}.jpg`)
  const tmpMp3 = path.join(dest, `__tmp_${safeName}.mp3`)

  const mp3SizeBefore = fs.statSync(mp3Path).size
  console.log('[thumb] MP3 original:', mp3SizeBefore, 'bytes')

  console.log('[thumb] Cortando thumbnail:', thumb)
  try {
    await execFileAsync(ffmpegPath, [
      '-y', '-i', thumbPath,
      '-vf', 'crop=min(iw\\,ih):min(iw\\,ih):(iw-min(iw\\,ih))/2:(ih-min(iw\\,ih))/2',
      croppedPath
    ])
  } catch (cropErr) {
    console.error('[thumb] Erro no crop:', cropErr.stderr?.slice(0, 300))
    return
  }

  if (!fs.existsSync(croppedPath) || fs.statSync(croppedPath).size === 0) {
    console.error('[thumb] Arquivo cortado invalido')
    return
  }
  console.log('[thumb] Crop OK:', fs.statSync(croppedPath).size, 'bytes')

  console.log('[thumb] Embutindo thumbnail no MP3...')
  try {
    await execFileAsync(ffmpegPath, [
      '-y', '-i', mp3Path, '-i', croppedPath,
      '-map', '0:a', '-map', '1:0',
      '-c:a', 'copy',
      '-id3v2_version', '3',
      '-metadata:s:v', 'title=Album cover',
      '-metadata:s:v', 'comment=Cover (front)',
      tmpMp3
    ])
  } catch (embedErr) {
    console.error('[thumb] Erro no embed:', embedErr.stderr?.slice(0, 300))
    return
  }

  if (!fs.existsSync(tmpMp3) || fs.statSync(tmpMp3).size === 0) {
    console.error('[thumb] MP3 temporario invalido')
    return
  }

  const tmpSize = fs.statSync(tmpMp3).size
  console.log('[thumb] MP3 com cover:', tmpSize, 'bytes')

  try { fs.unlinkSync(mp3Path) } catch {}
  fs.copyFileSync(tmpMp3, mp3Path)
  const mp3SizeAfter = fs.statSync(mp3Path).size
  console.log('[thumb] MP3 final salvo:', mp3SizeAfter, 'bytes (diferenca:', mp3SizeAfter - mp3SizeBefore, 'bytes)')

  try { fs.unlinkSync(tmpMp3) } catch {}
  try { fs.unlinkSync(croppedPath) } catch {}
  try { fs.unlinkSync(thumbPath) } catch {}
  console.log('[thumb] Residuos removidos')
}

async function preFetchPlaylistMetadata(ytdlp, url, browser, cfg) {
  return new Promise((resolve) => {
    const cliArgs = ['--flat-playlist', '--dump-json', url]
    if (browser) cliArgs.unshift('--cookies-from-browser', browser.id)
    const child = spawn(ytdlp, cliArgs, { windowsHide: true })
    let output = ''
    child.stdout.on('data', (d) => { output += d.toString() })
    child.stderr.on('data', () => {})
    child.on('error', () => resolve([]))
    child.on('close', async (code) => {
      if (code !== 0) return resolve([])
      const tracks = []
      const lines = output.split('\n').filter(Boolean)
      for (const line of lines) {
        try {
          const json = JSON.parse(line)
          tracks.push({
            title: json.title || '',
            artist: json.artist || json.uploader || '',
            duration: json.duration || 0,
            view_count: json.view_count || 0,
            upload_date: json.upload_date || '',
            filesize: json.filesize || json.filesize_approx || 0,
            id: json.id || ''
          })
        } catch {}
      }
      if (cfg && cfg['show-filesize'] === 'true' && tracks.length > 0) {
        for (let i = 0; i < tracks.length; i++) {
          const track = tracks[i]
          if (track.filesize > 0 || !track.id) continue
          try {
            const detail = await fetchTrackFileSize(ytdlp, track.id, browser)
            if (detail > 0) track.filesize = detail
          } catch {}
        }
      }
      resolve(tracks)
    })
  })
}

function fetchTrackFileSize(ytdlp, videoId, browser) {
  return new Promise((resolve) => {
    const trackUrl = `https://www.youtube.com/watch?v=${videoId}`
    const cliArgs = ['--dump-json', trackUrl]
    if (browser) cliArgs.unshift('--cookies-from-browser', browser.id)
    const child = spawn(ytdlp, cliArgs, { windowsHide: true })
    let output = ''
    child.stdout.on('data', (d) => { output += d.toString() })
    child.stderr.on('data', () => {})
    child.on('error', () => resolve(0))
    child.on('close', (code) => {
      if (code !== 0) return resolve(0)
      try {
        const json = JSON.parse(output)
        resolve(json.filesize || json.filesize_approx || 0)
      } catch {
        resolve(0)
      }
    })
  })
}

export default async function download({ cfg, url, type, quality, audioLanguage, subtitleLanguage, embedSubs, onProgress, onBrowser }) {
  const dest = resolveDestino(cfg)
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true })

  const ytdlp = resolveYtDlp(cfg)
  if (!fs.existsSync(ytdlp)) throw new Error(`yt-dlp.exe nao encontrado: ${ytdlp}`)

  const shared = baseArgs({ cfg, dest })
  const extra = typeArgs({ cfg, type, quality, audioLanguage, subtitleLanguage, embedSubs })

  const attempts = [...BROWSERS, null]

  let lastError = null

  if (cfg['download-playlist'] === 'true') {
    for (const browser of attempts) {
      const metadata = await preFetchPlaylistMetadata(ytdlp, url, browser, cfg)
      if (metadata.length > 0) {
        onProgress && onProgress({ percent: null, line: '', playlist: { type: 'playlist_metadata', tracks: metadata } })
        break
      }
    }
  }

  for (const browser of attempts) {
    const label = browser ? browser.label : 'Sem cookies'
    onBrowser && onBrowser(label)

    const cliArgs = [...shared]
    if (browser) cliArgs.unshift('--cookies-from-browser', browser.id)
    cliArgs.push(...extra)
    cliArgs.push(url)

    const dirsBefore = new Set(fs.readdirSync(dest).filter(f => {
      try { return fs.statSync(path.join(dest, f)).isDirectory() } catch { return false }
    }))

    try {
      const result = await runOnce(ytdlp, cliArgs, onProgress)

      const dirsAfter = fs.readdirSync(dest).filter(f => {
        try { return fs.statSync(path.join(dest, f)).isDirectory() } catch { return false }
      })
      const newDirs = dirsAfter.filter(f => !dirsBefore.has(f))
      const playlistDir = result.playlistName
        ? path.join(dest, result.playlistName)
        : newDirs.length > 0 ? path.join(dest, newDirs[0]) : null

      if (type === 'music' && cfg['cover-media'] === 'true') {
        const ffmpegDir = resolveFfmpegBin(cfg)
        const ffmpegExe = path.join(ffmpegDir, 'ffmpeg.exe')
        const thumbDest = playlistDir || dest
        await cropAndEmbedThumbnail(thumbDest, ffmpegExe)
      }
      return { dest, via: label }
    } catch (err) {
      lastError = err
      onBrowser && onBrowser(`${label} falhou`)
    }
  }

  throw lastError || new Error('Nenhum navegador funcionou')
}
