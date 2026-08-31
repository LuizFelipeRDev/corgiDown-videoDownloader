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
  return [
    '--js-runtimes', `deno:${deno}`,
    '--remote-components', 'ejs:npm',
    '--no-playlist',
    '--ffmpeg-location', ffmpeg,
    '--embed-thumbnail',
    '--add-metadata',
    '-o', path.join(dest, '%(title)s.%(ext)s')
  ]
}

function typeArgs({ cfg, type, quality }) {
  const args = []
  if (type === 'music') {
    args.push('-x', '--audio-format', 'mp3')
    args.push('--audio-quality', quality)
    args.push('--postprocessor-args', 'ffmpeg:-ar 44100')
    args.push('--parse-metadata', 'uploader:%(artist)s')
    args.push('--parse-metadata', 'uploader:%(album_artist)s')
    args.push('--write-thumbnail')
  } else {
    const maxHeight = parseInt(quality, 10) || 720
    args.push('-f', `bv*[height<=${maxHeight}]+ba/b[height<=${maxHeight}]/bv*+ba/b/best`, '--merge-output-format', 'mp4')
  }
  return args
}

function runOnce(ytdlp, cliArgs, onProgress) {
  return new Promise((resolve, reject) => {
    const child = spawn(ytdlp, cliArgs, { windowsHide: true })
    let stderrOutput = ''

    child.stdout.on('data', (d) => {
      const line = d.toString()
      onProgress && onProgress({ percent: readPercent(line), line })
    })
    child.stderr.on('data', (d) => {
      const line = d.toString()
      stderrOutput += line
      onProgress && onProgress({ percent: null, line })
    })
    child.on('error', (err) => reject(err))
    child.on('close', (code) => {
      if (code === 0) resolve()
      else {
        const detail = stderrOutput.trim() || 'Sem detalhes'
        reject(new Error(`yt-dlp erro (codigo ${code}):\n${detail}`))
      }
    })
  })
}

function readPercent(text) {
  const m = text.match(/(\d+(?:\.\d+)?)%/)
  return m ? parseFloat(m[1]) : null
}

async function cropAndEmbedThumbnail(dest, ffmpegPath) {
  try {
    if (!fs.existsSync(ffmpegPath)) {
      console.error('ffmpeg nao encontrado:', ffmpegPath)
      return
    }

    const files = fs.readdirSync(dest)
    const mp3Files = files.filter(f => f.endsWith('.mp3'))
    const thumbFiles = files.filter(f => /\.(jpg|jpeg|webp|png)$/i.test(f))

    if (mp3Files.length === 0 || thumbFiles.length === 0) return

    const mp3 = mp3Files.sort().pop()
    const mp3Base = path.parse(mp3).name
    const mp3Path = path.join(dest, mp3)

    const thumb = thumbFiles.find(t => {
      const name = path.parse(t).name
      return name.startsWith(mp3Base)
    })
    if (!thumb) return

    const thumbPath = path.join(dest, thumb)
    const croppedPath = path.join(dest, '__cropped_thumb.jpg')
    const tmpMp3 = path.join(dest, '__tmp_embed.mp3')

    const { stdout: cropOut, stderr: cropErr } = await execFileAsync(ffmpegPath, [
      '-y', '-i', thumbPath,
      '-vf', 'crop=min(iw\\,ih):min(iw\\,ih):(iw-min(iw\\,ih))/2:(ih-min(iw\\,ih))/2',
      croppedPath
    ])

    if (!fs.existsSync(croppedPath)) {
      console.error('Falha ao cortar thumbnail:', cropErr)
      return
    }

    const { stdout: embedOut, stderr: embedErr } = await execFileAsync(ffmpegPath, [
      '-y', '-i', mp3Path, '-i', croppedPath,
      '-map', '0:a', '-map', '1:0',
      '-c:a', 'copy',
      '-id3v2_version', '3',
      '-metadata:s:v', 'title=Album cover',
      '-metadata:s:v', 'comment=Cover (front)',
      tmpMp3
    ])

    if (!fs.existsSync(tmpMp3)) {
      console.error('Falha ao embutir thumbnail:', embedErr)
      return
    }

    fs.renameSync(tmpMp3, mp3Path)
    try { fs.unlinkSync(croppedPath) } catch {}
    try { fs.unlinkSync(thumbPath) } catch {}
  } catch (err) {
    console.error('Erro ao processar thumbnail:', err.message, err.stderr)
  }
}

export default async function download({ cfg, url, type, quality, onProgress, onBrowser }) {
  const dest = resolveDestino(cfg)
  if (!fs.existsSync(dest)) fs.mkdirSync(dest, { recursive: true })

  const ytdlp = resolveYtDlp(cfg)
  if (!fs.existsSync(ytdlp)) throw new Error(`yt-dlp.exe nao encontrado: ${ytdlp}`)

  const shared = baseArgs({ cfg, dest })
  const extra = typeArgs({ cfg, type, quality })

  const attempts = [...BROWSERS, null]

  let lastError = null

  for (const browser of attempts) {
    const label = browser ? browser.label : 'Sem cookies'
    onBrowser && onBrowser(label)

    const cliArgs = [...shared]
    if (browser) cliArgs.unshift('--cookies-from-browser', browser.id)
    cliArgs.push(...extra)
    cliArgs.push(url)

    try {
      await runOnce(ytdlp, cliArgs, onProgress)
      if (type === 'music') {
        const ffmpegDir = resolveFfmpegBin(cfg)
        const ffmpegExe = path.join(ffmpegDir, 'ffmpeg.exe')
        await cropAndEmbedThumbnail(dest, ffmpegExe)
      }
      return { dest, via: label }
    } catch (err) {
      lastError = err
      onBrowser && onBrowser(`${label} falhou`)
    }
  }

  throw lastError || new Error('Nenhum navegador funcionou')
}
