import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { spawn, execFile } from 'child_process'
import { promisify } from 'util'
import { Readable, Transform } from 'stream'
import { pipeline } from 'stream/promises'
import { app } from 'electron'

const execFileAsync = promisify(execFile)

export const REPO = 'LuizFelipeRDev/corgiDown-videoDownloader'
export const RELEASES_URL = `https://github.com/${REPO}/releases/latest`
const API_LATEST = `https://api.github.com/repos/${REPO}/releases/latest`

function getToken(cfg) {
  return (cfg && cfg['github-token']) || process.env.GITHUB_TOKEN || process.env.GH_TOKEN || ''
}

function cleanVersion(v) {
  return String(v || '').trim().replace(/^v/i, '').split('-')[0]
}

function currentAppVersion() {
  try {
    const pkgPath = path.join(app.getAppPath(), 'package.json')
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'))
    if (pkg && pkg.version) return cleanVersion(pkg.version)
  } catch {}
  return cleanVersion(app.getVersion())
}

export function compareVersions(a, b) {
  const pa = cleanVersion(a).split('.').map((n) => parseInt(n, 10) || 0)
  const pb = cleanVersion(b).split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0
    const y = pb[i] || 0
    if (x !== y) return x > y ? 1 : -1
  }
  return 0
}

function authHeaders(token, accept) {
  const headers = {
    'User-Agent': 'CorgiDown',
    Accept: accept || 'application/vnd.github+json'
  }
  if (token) headers.Authorization = `Bearer ${token}`
  return headers
}

export function updateDir() {
  return path.join(app.getPath('temp'), 'corgiDown-update')
}

export async function checkForUpdates(cfg) {
  const token = getToken(cfg)
  const currentVersion = currentAppVersion()
  let res
  try {
    res = await fetch(API_LATEST, { headers: authHeaders(token), signal: AbortSignal.timeout(15000) })
  } catch (err) {
    const e = new Error(`Falha de conexao com o GitHub: ${err.message}`)
    e.code = 'NETWORK'
    throw e
  }

  if (res.status === 404) {
    const e = new Error(token
      ? 'Release nao encontrada no GitHub'
      : 'Repositorio privado ou release nao encontrada. Adicione github-token no config.ini ou abra o GitHub.')
    e.code = 'PRIVATE_OR_NOT_FOUND'
    throw e
  }
  if (!res.ok) {
    const e = new Error(`GitHub respondeu ${res.status}`)
    e.code = res.status === 401 || res.status === 403 ? 'AUTH' : 'HTTP'
    throw e
  }

  const release = await res.json()
  const tag = release.tag_name || ''
  const latestVersion = cleanVersion(tag)
  const assets = Array.isArray(release.assets) ? release.assets : []
  const asset = assets.find((a) => /\.zip$/i.test(a.name || '')) || null

  return {
    currentVersion,
    latestVersion,
    tag,
    available: compareVersions(latestVersion, currentVersion) > 0,
    releaseName: release.name || tag,
    notes: release.body || '',
    publishedAt: release.published_at || '',
    htmlUrl: release.html_url || RELEASES_URL,
    hasToken: !!token,
    asset: asset ? {
      name: asset.name,
      size: asset.size || 0,
      apiUrl: asset.url,
      browserUrl: asset.browser_download_url,
      digest: asset.digest || ''
    } : null
  }
}

function sha256File(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256')
    const stream = fs.createReadStream(filePath)
    stream.on('error', reject)
    stream.on('data', (chunk) => hash.update(chunk))
    stream.on('end', () => resolve(hash.digest('hex')))
  })
}

function psQuote(s) {
  return `'${String(s).replace(/'/g, "''")}'`
}

function findExeRoot(dir) {
  if (fs.existsSync(path.join(dir, 'CorgiDown.exe'))) return dir
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      const candidate = path.join(dir, entry.name)
      if (fs.existsSync(path.join(candidate, 'CorgiDown.exe'))) return candidate
    }
  }
  return null
}

export async function downloadUpdate(cfg, asset, onProgress) {
  if (!asset || !asset.apiUrl) throw new Error('Release sem arquivo ZIP para download')
  const token = getToken(cfg)
  const dir = updateDir()
  fs.rmSync(dir, { recursive: true, force: true })
  fs.mkdirSync(dir, { recursive: true })

  const safeName = (asset.name || 'update.zip').replace(/[^\w.-]/g, '_')
  const zipPath = path.join(dir, safeName)
  const extractDir = path.join(dir, 'extracted')

  let res
  try {
    res = await fetch(asset.apiUrl, {
      headers: authHeaders(token, 'application/octet-stream'),
      redirect: 'follow'
    })
  } catch (err) {
    throw new Error(`Falha ao baixar atualizacao: ${err.message}`)
  }
  if (!res.ok || !res.body) {
    throw new Error(`Falha ao baixar atualizacao (GitHub respondeu ${res.status})`)
  }

  const total = Number(res.headers.get('content-length')) || Number(asset.size) || 0
  let downloaded = 0
  let lastEmit = 0
  const tracker = new Transform({
    transform(chunk, _enc, cb) {
      downloaded += chunk.length
      const now = Date.now()
      if (now - lastEmit > 150) {
        lastEmit = now
        onProgress && onProgress({ downloaded, total, percent: total ? (downloaded / total) * 100 : null })
      }
      cb(null, chunk)
    }
  })

  await pipeline(Readable.fromWeb(res.body), tracker, fs.createWriteStream(zipPath))
  onProgress && onProgress({ downloaded, total: total || downloaded, percent: 100 })

  if (asset.digest && asset.digest.startsWith('sha256:')) {
    const expected = asset.digest.slice('sha256:'.length).toLowerCase()
    const actual = (await sha256File(zipPath)).toLowerCase()
    if (actual !== expected) {
      fs.rmSync(zipPath, { force: true })
      throw new Error('Arquivo de atualizacao corrompido (SHA-256 nao confere)')
    }
  }

  fs.mkdirSync(extractDir, { recursive: true })
  const cmd = `Expand-Archive -LiteralPath ${psQuote(zipPath)} -DestinationPath ${psQuote(extractDir)} -Force`
  try {
    await execFileAsync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', cmd], {
      windowsHide: true,
      maxBuffer: 4 * 1024 * 1024
    })
  } catch (err) {
    throw new Error(`Falha ao extrair atualizacao: ${(err.stderr || err.message || '').toString().slice(0, 500)}`)
  }

  const exeRoot = findExeRoot(extractDir)
  if (!exeRoot) throw new Error('ZIP de atualizacao invalido: CorgiDown.exe nao encontrado')

  return { extractDir: exeRoot, zipPath, name: asset.name }
}

export function applyUpdate(extractDir) {
  if (!app.isPackaged) {
    throw new Error('Instalacao de atualizacao so funciona na versao empacotada (portable/exe)')
  }
  if (!extractDir || !fs.existsSync(path.join(extractDir, 'CorgiDown.exe'))) {
    throw new Error('Arquivos da atualizacao nao encontrados. Baixe novamente.')
  }

  const targetDir = path.dirname(process.execPath)
  const targetExe = process.execPath
  const scriptPath = path.join(app.getPath('temp'), 'corgiDown-apply-update.ps1')
  const updateRoot = updateDir()

  const script = `param(
  [int]$TargetPid,
  [string]$Source,
  [string]$Target,
  [string]$Exe,
  [string]$UpdateRoot
)
for ($i = 0; $i -lt 240; $i++) {
  if (-not (Get-Process -Id $TargetPid -ErrorAction SilentlyContinue)) { break }
  Start-Sleep -Milliseconds 500
}
Start-Sleep -Milliseconds 600
try {
  $robocopy = Join-Path $env:SystemRoot 'System32\\robocopy.exe'
  & $robocopy $Source $Target /E /IS /IT /R:3 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
  Start-Process -FilePath $Exe
} finally {
  Remove-Item -LiteralPath $UpdateRoot -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item -LiteralPath $PSCommandPath -Force -ErrorAction SilentlyContinue
}
`
  fs.writeFileSync(scriptPath, script, 'utf-8')

  const child = spawn('powershell.exe', [
    '-NoProfile', '-ExecutionPolicy', 'Bypass', '-WindowStyle', 'Hidden',
    '-File', scriptPath,
    '-TargetPid', String(process.pid),
    '-Source', extractDir,
    '-Target', targetDir,
    '-Exe', targetExe,
    '-UpdateRoot', updateRoot
  ], { detached: true, stdio: 'ignore', windowsHide: true })
  child.unref()

  return { ok: true, targetDir }
}
