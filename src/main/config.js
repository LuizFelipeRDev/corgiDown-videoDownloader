import fs from 'fs'
import path from 'path'
import { baseDir } from './paths.js'

const CONFIG_FILE = () => path.join(baseDir(), 'config.ini')

const DEFAULTS = {
  ytdlp: '',
  'ffmpeg-bin': '',
  deno: '',
  destino: '',
  tab: 'video',
  'video-quality': '720p',
  'music-quality': '192',
  'download-playlist': 'false',
  'cover-media': 'false',
  'show-filesize': 'false',
  'audio-language': 'padrao',
  'subtitle-language': 'padrao',
  'embed-subs': 'false',
  'ui-language': 'pt',
  'github-token': ''
}

export function readConfig() {
  const out = { ...DEFAULTS }
  const file = CONFIG_FILE()
  if (fs.existsSync(file)) {
    const lines = fs.readFileSync(file, 'utf-8').split(/\r?\n/)
    for (const line of lines) {
      const trimmed = line.trim()
      if (!trimmed || trimmed.startsWith(';') || trimmed.startsWith('#')) continue
      const eq = trimmed.indexOf('=')
      if (eq === -1) continue
      const key = trimmed.slice(0, eq).trim().toLowerCase()
      const value = trimmed.slice(eq + 1).trim()
      if (key in out) out[key] = value
    }
  }
  return out
}

export function writeConfig(patch) {
  const current = readConfig()
  const merged = { ...current, ...patch }
  let content = '; CorgiDown Configuration\n'
  content += '; Leave blank to use default paths relative to the program folder.\n\n'
  content += `ytdlp=${merged.ytdlp}\n`
  content += `ffmpeg-bin=${merged['ffmpeg-bin']}\n`
  content += `deno=${merged.deno}\n\n`
  content += '; Download folder\n'
  content += `destino=${merged.destino}\n\n`
  content += '; User preferences\n'
  content += `tab=${merged.tab}\n`
  content += `video-quality=${merged['video-quality']}\n`
  content += `music-quality=${merged['music-quality']}\n`
  content += `download-playlist=${merged['download-playlist']}\n`
  content += `cover-media=${merged['cover-media']}\n`
  content += `show-filesize=${merged['show-filesize']}\n`
  content += `audio-language=${merged['audio-language']}\n`
  content += `subtitle-language=${merged['subtitle-language']}\n`
  content += `embed-subs=${merged['embed-subs']}\n`
  content += `ui-language=${merged['ui-language']}\n`
  if (merged['github-token']) content += `github-token=${merged['github-token']}\n`
  fs.writeFileSync(CONFIG_FILE(), content, 'utf-8')
  return merged
}

export { CONFIG_FILE as configFile }
