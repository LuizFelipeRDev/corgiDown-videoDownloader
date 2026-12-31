import { app, shell, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import { readConfig, writeConfig } from './config.js'
import { baseDir, resolveDestino } from './paths.js'
import download from './downloader.js'
import { extractMetadata } from './metadata.js'
import { checkForUpdates, downloadUpdate, applyUpdate, RELEASES_URL } from './updater.js'

let mainWindow: BrowserWindow | null = null

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 500,
    height: 370,
    minWidth: 500,
    minHeight: 370,
    resizable: true,
    frame: false,
    transparent: false,
    backgroundColor: '#080e2c',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.mjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    },
    icon: path.join(baseDir(), 'assets', 'corgidown.ico'),
    title: 'CorgiDown'
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'))
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url)
    return { action: 'deny' }
  })
}

app.whenReady().then(() => {
  ipcMain.handle('config:get', () => readConfig())
  ipcMain.handle('config:set', (_e, patch) => writeConfig(patch))

  ipcMain.handle('destino:pick', async () => {
    const cfg = readConfig()
    const result = await dialog.showOpenDialog({
      title: 'Escolher pasta de destino',
      properties: ['openDirectory'],
      defaultPath: resolveDestino(cfg)
    })
    if (result.canceled || !result.filePaths[0]) return null
    writeConfig({ destino: result.filePaths[0] })
    return result.filePaths[0]
  })

  ipcMain.handle('download:run', async (_e, opts) => {
    const cfg = readConfig()
    const result = await download({
      cfg,
      url: opts.url,
      type: opts.type,
      quality: opts.quality,
      audioLanguage: opts.audioLanguage,
      subtitleLanguage: opts.subtitleLanguage,
      embedSubs: opts.embedSubs,
      onProgress: (p) => mainWindow?.webContents.send('download:progress', p),
      onBrowser: (b) => mainWindow?.webContents.send('download:browser', b)
    })
    return result
  })

  ipcMain.handle('metadata:fetch', async (_e, url: string) => {
    const cfg = readConfig()
    try {
      return await extractMetadata(cfg, url)
    } catch (err: any) {
      return { title: '', artist: '', thumbnail: '', duration: 0, description: '', view_count: 0, upload_date: '', filesize: 0, error: err.message }
    }
  })

  ipcMain.handle('folder:open', (_e, folderPath) => {
    shell.openPath(folderPath || resolveDestino(readConfig()))
  })

  ipcMain.handle('update:check', async () => {
    const cfg = readConfig()
    try {
      return { ok: true, data: await checkForUpdates(cfg) }
    } catch (err: any) {
      return { ok: false, error: err.message || 'Erro ao verificar atualizacoes', code: err.code || 'ERROR' }
    }
  })

  ipcMain.handle('update:download', async (_e, asset) => {
    const cfg = readConfig()
    try {
      const result = await downloadUpdate(cfg, asset, (p) => mainWindow?.webContents.send('update:progress', p))
      return { ok: true, data: result }
    } catch (err: any) {
      return { ok: false, error: err.message || 'Erro ao baixar atualizacao' }
    }
  })

  ipcMain.handle('update:install', (_e, extractDir: string) => {
    try {
      const result = applyUpdate(extractDir)
      setTimeout(() => app.quit(), 800)
      return { ok: true, data: result }
    } catch (err: any) {
      return { ok: false, error: err.message || 'Erro ao instalar atualizacao' }
    }
  })

  ipcMain.handle('update:open-github', (_e, url?: string) => {
    shell.openExternal(url || RELEASES_URL)
  })

  ipcMain.handle('window:close', () => mainWindow?.close())
  ipcMain.handle('window:minimize', () => mainWindow?.minimize())

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  app.quit()
})
