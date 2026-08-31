import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist', 'win-unpacked')

const FILES = [
  ['yt-dlp.exe', 'yt-dlp.exe'],
  ['deno.exe', 'deno.exe'],
  ['LICENSE', 'LICENSE'],
  ['THIRD_PARTY_LICENSES.txt', 'THIRD_PARTY_LICENSES.txt']
]

const DIRS = [
  { src: path.join(ROOT, 'bin'), dest: path.join(DIST, 'bin') },
  { src: path.join(ROOT, 'assets'), dest: path.join(DIST, 'assets') }
]

function copyFileSync(src, dest) {
  if (!fs.existsSync(src)) {
    console.log(`  SKIP (nao existe): ${path.relative(ROOT, src)}`)
    return
  }
  fs.copyFileSync(src, dest)
  console.log(`  OK: ${path.relative(ROOT, src)}`)
}

function copyDirSync(src, dest) {
  if (!fs.existsSync(src)) {
    console.log(`  SKIP dir (nao existe): ${path.relative(ROOT, src)}`)
    return
  }
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name)
    const d = path.join(dest, entry.name)
    if (entry.isDirectory()) copyDirSync(s, d)
    else copyFileSync(s, d)
  }
}

console.log('=== Copiando dependencias para dist ===')

if (!fs.existsSync(DIST)) {
  console.error(`Pasta de build nao encontrada: ${DIST}`)
  console.error('Rode "npm run build" (electron-vite build) antes de dist.js')
  process.exit(1)
}

console.log('\nArquivos:')
for (const [src, dest] of FILES) {
  copyFileSync(path.join(ROOT, src), path.join(DIST, dest))
}

console.log('\nPastas:')
for (const { src, dest } of DIRS) {
  copyDirSync(src, dest)
}

console.log('\n=== Pronto! ===')
console.log(`Pasta portatil: ${DIST}`)
