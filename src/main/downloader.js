import { spawn } from 'child_process'
import fs from 'fs'
import path from 'path'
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
  } else {
    const maxHeight = parseInt(quality, 10) || 720
    args.push('-f', `bv*[height<=${maxHeight}]+ba/b[height<=${maxHeight}]`, '--merge-output-format', 'mp4')
  }
  return args
}

function runOnce(ytdlp, cliArgs, onProgress) {
  return new Promise((resolve, reject) => {
    const child = spawn(ytdlp, cliArgs, { windowsHide: true })

    child.stdout.on('data', (d) => {
      const line = d.toString()
      onProgress && onProgress({ percent: readPercent(line), line })
    })
    child.stderr.on('data', (d) => {
      onProgress && onProgress({ percent: null, line: d.toString() })
    })
    child.on('error', (err) => reject(err))
    child.on('close', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`yt-dlp saiu com codigo ${code}`))
    })
  })
}

function readPercent(text) {
  const m = text.match(/(\d+(?:\.\d+)?)%/)
  return m ? parseFloat(m[1]) : null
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
      return { dest, via: label }
    } catch (err) {
      lastError = err
      onBrowser && onBrowser(`${label} falhou`)
    }
  }

  throw lastError || new Error('Nenhum navegador funcionou')
}
