import { spawn } from 'child_process'
import { resolveYtDlp, resolveDeno } from './paths.js'

const BROWSERS = ['chrome', 'firefox', 'edge', null]

function runMetadata(ytdlp, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(ytdlp, args, { windowsHide: true })
    let stdout = ''
    let stderr = ''

    child.stdout.on('data', (d) => { stdout += d.toString() })
    child.stderr.on('data', (d) => { stderr += d.toString() })

    child.on('error', (err) => reject(err))
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(stderr || `yt-dlp saiu com codigo ${code}`))
      try {
        resolve(JSON.parse(stdout))
      } catch {
        reject(new Error('Falha ao ler metadados'))
      }
    })
  })
}

export async function extractMetadata(cfg, url) {
  const ytdlp = resolveYtDlp(cfg)
  const deno = resolveDeno(cfg)
  const baseArgs = [
    '--dump-single-json',
    '--no-playlist',
    '--skip-download',
    '--js-runtimes', `deno:${deno}`,
    '--remote-components', 'ejs:npm'
  ]

  let lastError = null
  for (const browser of BROWSERS) {
    const args = [...baseArgs]
    if (browser) args.unshift('--cookies-from-browser', browser)
    args.push(url)
    try {
      const data = await runMetadata(ytdlp, args)
      return {
        title: data.title || data.fulltitle || '',
        artist: data.artist || data.uploader || data.channel || '',
        thumbnail: data.thumbnail || '',
        duration: data.duration || 0,
        description: (data.description || '').slice(0, 120),
        view_count: data.view_count || 0,
        upload_date: data.upload_date || '',
        filesize: data.filesize || data.filesize_approx || 0
      }
    } catch (err) {
      lastError = err
    }
  }

  throw lastError || new Error('Falha ao ler metadados')
}
