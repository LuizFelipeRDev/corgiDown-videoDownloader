import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('api', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (patch: Record<string, string>) => ipcRenderer.invoke('config:set', patch),
  pickDestino: () => ipcRenderer.invoke('destino:pick'),
  fetchMetadata: (url: string) => ipcRenderer.invoke('metadata:fetch', url),
  runDownload: (opts: { url: string; type: string; quality: string; audioLanguage: string; subtitleLanguage: string; embedSubs: boolean }) =>
    ipcRenderer.invoke('download:run', opts),
  onProgress: (cb: (p: { percent: number | null; line: string; playlist?: { type: string; playlistName?: string; current?: number; total?: number; filename?: string; title?: string; artist?: string; duration?: number; view_count?: number; upload_date?: string; filesize?: number; tracks?: Array<{ title: string; artist: string; duration: number; view_count: number; upload_date: string; filesize: number }> } | null }) => void) => {
    ipcRenderer.on('download:progress', (_e, p) => cb(p))
    return () => ipcRenderer.removeAllListeners('download:progress')
  },
  onBrowser: (cb: (label: string) => void) => {
    ipcRenderer.on('download:browser', (_e, label) => cb(label))
    return () => ipcRenderer.removeAllListeners('download:browser')
  },
  closeWindow: () => ipcRenderer.invoke('window:close'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  openFolder: (p?: string) => ipcRenderer.invoke('folder:open', p)
})
