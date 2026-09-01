import { spawn } from 'child_process'
import { resolveYtDlp } from './paths.js'

export function extractMetadata(cfg, url) {
  return new Promise((resolve, reject) => {
    const ytdlp = resolveYtDlp(cfg)
    const args = [
      '--dump-single-json',
      '--no-playlist',
      '--skip-download',
      url
    ]

    const child = spawn(ytdlp, args, { windowsHide: true })
    let stdout = ''
    let stderr = ''

    child.stdout.on('data', (d) => { stdout += d.toString() })
    child.stderr.on('data', (d) => { stderr += d.toString() })

    child.on('error', (err) => reject(err))
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(stderr || `yt-dlp saiu com codigo ${code}`))
      try {
        const data = JSON.parse(stdout)
        resolve({
          title: data.title || data.fulltitle || '',
          artist: data.artist || data.uploader || data.channel || '',
          thumbnail: data.thumbnail || '',
          duration: data.duration || 0,
          description: (data.description || '').slice(0, 120),
          view_count: data.view_count || 0,
          upload_date: data.upload_date || '',
          filesize: data.filesize || data.filesize_approx || 0
        })
      } catch (e) {
        reject(new Error('Falha ao ler metadados'))
      }
    })
  })
}
