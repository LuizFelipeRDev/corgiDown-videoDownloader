import path from 'path'
import fs from 'fs'
import { app } from 'electron'

export function baseDir() {
  if (process.env.PORTABLE_EXECUTABLE_DIR) {
    return process.env.PORTABLE_EXECUTABLE_DIR
  }
  if (app.isPackaged) {
    return path.dirname(process.execPath)
  }
  return path.resolve(__dirname, '..', '..')
}

export function resolveYtDlp(cfg) {
  if (cfg && cfg.ytdlp) return cfg.ytdlp
  return path.join(baseDir(), 'yt-dlp.exe')
}

export function resolveFfmpegBin(cfg) {
  if (cfg && cfg['ffmpeg-bin']) return cfg['ffmpeg-bin']
  return path.join(baseDir(), 'bin')
}

export function resolveDeno(cfg) {
  if (cfg && cfg.deno) return cfg.deno
  return path.join(baseDir(), 'deno.exe')
}

export function resolveDestino(cfg) {
  if (cfg && cfg.destino) return cfg.destino
  return path.join(baseDir(), 'Musicas')
}
