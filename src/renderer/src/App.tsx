import { useState, useEffect, useRef, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { LANGUAGES, t, getLangCode, type LangCode } from './i18n'

declare global {
  interface Window {
    api: {
      getConfig: () => Promise<Record<string, string>>
      setConfig: (p: Record<string, string>) => Promise<void>
      pickDestino: () => Promise<string | null>
      runDownload: (o: { url: string; type: string; quality: string }) => Promise<{ dest: string; via: string }>
      onProgress: (cb: (p: { percent: number | null; line: string }) => void) => () => void
      onBrowser: (cb: (label: string) => void) => () => void
      closeWindow: () => Promise<void>
      minimizeWindow: () => Promise<void>
      openFolder: (p?: string) => Promise<void>
      fetchMetadata: (url: string) => Promise<{
        title: string; artist: string; thumbnail: string;
        duration: number; description: string; view_count: number;
        upload_date: string; error?: string
      }>
      checkUpdate: () => Promise<{ ok: true; data: UpdateCheck } | { ok: false; error: string; code?: string }>
      downloadUpdate: (asset: UpdateAsset) => Promise<{ ok: true; data: { extractDir: string; zipPath: string; name: string } } | { ok: false; error: string }>
      installUpdate: (extractDir: string) => Promise<{ ok: boolean; error?: string }>
      onUpdateProgress: (cb: (p: { downloaded: number; total: number; percent: number | null }) => void) => () => void
      openGithubReleases: (url?: string) => Promise<void>
    }
  }
}

interface UpdateAsset {
  name: string; size: number; apiUrl: string; browserUrl: string; digest?: string
}

interface UpdateCheck {
  currentVersion: string
  latestVersion: string
  tag: string
  available: boolean
  releaseName: string
  notes: string
  publishedAt: string
  htmlUrl: string
  hasToken: boolean
  asset: UpdateAsset | null
}

type TabType = 'video' | 'music'
type Status = 'idle' | 'converting' | 'downloading' | 'success' | 'error'

const VIDEO_QUALITIES = ['480p', '720p', '1080p']
const AUDIO_QUALITIES = ['192', '256', '320']
const CONTENT_LANGUAGES = [
  { value: 'padrao', labelKey: 'originalDefault' as const },
  { value: 'pt', label: 'Portugues' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Espanol' },
  { value: 'fr', label: 'Francais' },
  { value: 'de', label: 'Deutsch' },
  { value: 'it', label: 'Italiano' },
  { value: 'ja', label: '日本語' },
  { value: 'ko', label: '한국어' },
  { value: 'zh', label: '中文' },
  { value: 'ru', label: 'Русский' },
]

const APP_VERSION = '1.4.2'

function formatDuration(s: number) {
  if (!s) return ''
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${m}:${String(sec).padStart(2, '0')}`
}

function formatViews(n: number) {
  if (!n) return ''
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`
  return `${n} views`
}

function formatFileSize(bytes: number) {
  if (!bytes || bytes <= 0) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1073741824) return `${(bytes / 1048576).toFixed(1)} MB`
  return `${(bytes / 1073741824).toFixed(2)} GB`
}

function formatDate(d: string) {
  if (!d || d.length < 8) return ''
  return `${d.slice(6, 8)}/${d.slice(4, 6)}/${d.slice(0, 4)}`
}

interface Meta {
  title: string; artist: string; thumbnail: string;
  duration: number; description: string; view_count: number;
  upload_date: string; filesize: number
}

export default function App() {
  const [tab, setTab] = useState<TabType>('video')
  const [url, setUrl] = useState('')
  const [videoQ, setVideoQ] = useState('720p')
  const [audioQ, setAudioQ] = useState('192')
  const [status, setStatus] = useState<Status>('idle')
  const [browser, setBrowser] = useState('')
  const [percent, setPercent] = useState<number | null>(null)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [destino, setDestino] = useState('')
  const [downloadPlaylist, setDownloadPlaylist] = useState(false)
  const [coverMedia, setCoverMedia] = useState(false)
  const [showFilesize, setShowFilesize] = useState(false)
  const [audioLanguage, setAudioLanguage] = useState('padrao')
  const [subtitleLanguage, setSubtitleLanguage] = useState('padrao')
  const [embedSubs, setEmbedSubs] = useState(false)
  const [uiLanguage, setUiLanguage] = useState<LangCode>('pt')
  const [settingsTab, setSettingsTab] = useState<'geral' | 'musica' | 'video'>('geral')
  const [meta, setMeta] = useState<Meta | null>(null)
  const [loadingMeta, setLoadingMeta] = useState(false)
  const [metaError, setMetaError] = useState('')
  const [playlistInfo, setPlaylistInfo] = useState<{ playlistName?: string; current?: number; total?: number; filename?: string } | null>(null)
  const [trackMeta, setTrackMeta] = useState<{ title: string; artist: string; duration: number; view_count: number; upload_date: string; filesize: number } | null>(null)
  const [playlistTracks, setPlaylistTracks] = useState<Array<{ title: string; artist: string; duration: number; view_count: number; upload_date: string; filesize: number }>>([])
  const [updateInfo, setUpdateInfo] = useState<UpdateCheck | null>(null)
  const [updateChecking, setUpdateChecking] = useState(false)
  const [updateError, setUpdateError] = useState('')
  const [updateDownloading, setUpdateDownloading] = useState(false)
  const [updateProgress, setUpdateProgress] = useState<number | null>(null)
  const [updateExtractDir, setUpdateExtractDir] = useState('')
  const [updateInstalling, setUpdateInstalling] = useState(false)
  const playlistTracksRef = useRef<Array<{ title: string; artist: string; duration: number; view_count: number; upload_date: string; filesize: number }>>([])
  const currentTrackRef = useRef<number>(0)
  const urlRef = useRef<HTMLInputElement>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()
  const loadedRef = useRef(false)

  const checkUpdates = useCallback(async (manual: boolean) => {
    setUpdateChecking(true)
    if (manual) setUpdateError('')
    try {
      const res = await window.api.checkUpdate()
      if (res.ok) {
        setUpdateInfo(res.data)
        setUpdateError('')
      } else if (manual) {
        setUpdateError(res.error)
      }
    } catch (err: any) {
      if (manual) setUpdateError(err.message || 'Erro ao verificar atualizacoes')
    } finally {
      setUpdateChecking(false)
    }
  }, [])

  useEffect(() => {
    window.api.getConfig().then((cfg) => {
      setDestino(cfg.destino || '')
      if (cfg.tab === 'video' || cfg.tab === 'music') setTab(cfg.tab)
      if (cfg['video-quality']) setVideoQ(cfg['video-quality'])
      if (cfg['music-quality']) setAudioQ(cfg['music-quality'])
      if (cfg['download-playlist'] === 'true') setDownloadPlaylist(true)
      if (cfg['cover-media'] === 'true') setCoverMedia(true)
      if (cfg['show-filesize'] === 'true') setShowFilesize(true)
      if (cfg['audio-language']) setAudioLanguage(cfg['audio-language'])
      if (cfg['subtitle-language']) setSubtitleLanguage(cfg['subtitle-language'])
      if (cfg['embed-subs'] === 'true') setEmbedSubs(true)
      const lang = getLangCode(cfg['ui-language'])
      setUiLanguage(lang)
      loadedRef.current = true
    })
    const unsub1 = window.api.onProgress((p) => {
      setPercent(p.percent)
      const line = p.line.toLowerCase()
      if (p.playlist) {
        if (p.playlist.type === 'playlist_start') {
          setPlaylistInfo({ playlistName: p.playlist.playlistName })
        } else if (p.playlist.type === 'playlist_progress') {
          setPlaylistInfo(prev => ({ ...prev, current: p.playlist!.current, total: p.playlist!.total }))
          setStatus('downloading')
          const idx = (p.playlist!.current || 1) - 1
          currentTrackRef.current = idx
          if (playlistTracksRef.current.length > idx) {
            setTrackMeta(playlistTracksRef.current[idx])
          } else {
            setTrackMeta(null)
          }
        } else if (p.playlist.type === 'title') {
          setPlaylistInfo(prev => ({ ...prev, title: p.playlist!.title }))
          const pre = playlistTracksRef.current[currentTrackRef.current]
          setTrackMeta(prev => ({
            title: p.playlist!.title || '',
            artist: prev?.artist || pre?.artist || '',
            duration: prev?.duration || pre?.duration || 0,
            view_count: prev?.view_count || pre?.view_count || 0,
            upload_date: prev?.upload_date || pre?.upload_date || '',
            filesize: prev?.filesize || pre?.filesize || 0
          }))
        } else if (p.playlist.type === 'artist') {
          setPlaylistInfo(prev => ({ ...prev, artist: p.playlist!.artist }))
          const pre = playlistTracksRef.current[currentTrackRef.current]
          setTrackMeta(prev => ({
            title: prev?.title || pre?.title || '',
            artist: p.playlist!.artist || '',
            duration: prev?.duration || pre?.duration || 0,
            view_count: prev?.view_count || pre?.view_count || 0,
            upload_date: prev?.upload_date || pre?.upload_date || '',
            filesize: prev?.filesize || pre?.filesize || 0
          }))
        } else if (p.playlist.type === 'downloading' || p.playlist.type === 'merging') {
          setPlaylistInfo(prev => ({ ...prev, filename: p.playlist!.filename, title: p.playlist!.title || undefined, artist: undefined }))
          if (p.playlist!.title) {
            const pre = playlistTracksRef.current[currentTrackRef.current]
            setTrackMeta(prev => ({
              title: p.playlist!.title || '',
              artist: prev?.artist || pre?.artist || '',
              duration: prev?.duration || pre?.duration || 0,
              view_count: prev?.view_count || pre?.view_count || 0,
              upload_date: prev?.upload_date || pre?.upload_date || '',
              filesize: prev?.filesize || pre?.filesize || 0
            }))
          }
        } else if (p.playlist.type === 'converting') {
          setPlaylistInfo(prev => ({ ...prev, filename: prev?.filename }))
        } else if (p.playlist.type === 'track_metadata') {
          setTrackMeta({ title: p.playlist!.title || '', artist: p.playlist!.artist || '', duration: p.playlist!.duration || 0, view_count: p.playlist!.view_count || 0, upload_date: p.playlist!.upload_date || '', filesize: p.playlist!.filesize || 0 })
        } else if (p.playlist.type === 'playlist_metadata') {
          const tracks = p.playlist!.tracks || []
          setPlaylistTracks(tracks)
          playlistTracksRef.current = tracks
        }
      }
      if (line.includes('converting') || line.includes('extract') || line.includes('metadata') || line.includes('thumbnail')) {
        setStatus('converting')
      } else if (line.includes('%')) {
        setStatus('downloading')
      }
    })
    const unsub2 = window.api.onBrowser((b) => setBrowser(b))
    const unsub3 = window.api.onUpdateProgress((p) => setUpdateProgress(p.percent))
    checkUpdates(false)
    return () => { unsub1(); unsub2(); unsub3() }
  }, [checkUpdates])

  const handleDownloadUpdate = useCallback(async () => {
    if (!updateInfo?.asset) return
    setUpdateDownloading(true)
    setUpdateError('')
    setUpdateProgress(0)
    try {
      const res = await window.api.downloadUpdate(updateInfo.asset)
      if (res.ok) setUpdateExtractDir(res.data.extractDir)
      else setUpdateError(res.error)
    } catch (err: any) {
      setUpdateError(err.message || 'Erro ao baixar atualizacao')
    } finally {
      setUpdateDownloading(false)
      setUpdateProgress(null)
    }
  }, [updateInfo])

  const handleInstallUpdate = useCallback(async () => {
    if (!updateExtractDir) return
    setUpdateInstalling(true)
    setUpdateError('')
    try {
      const res = await window.api.installUpdate(updateExtractDir)
      if (!res.ok) {
        setUpdateError(res.error || 'Erro ao instalar atualizacao')
        setUpdateInstalling(false)
      }
    } catch (err: any) {
      setUpdateError(err.message || 'Erro ao instalar atualizacao')
      setUpdateInstalling(false)
    }
  }, [updateExtractDir])

  useEffect(() => { urlRef.current?.focus() }, [tab])

  useEffect(() => {
    if (!loadedRef.current) return
    window.api.setConfig({ tab, 'video-quality': videoQ, 'music-quality': audioQ, 'download-playlist': String(downloadPlaylist), 'cover-media': String(coverMedia), 'show-filesize': String(showFilesize), 'audio-language': audioLanguage, 'subtitle-language': subtitleLanguage, 'embed-subs': String(embedSubs), 'ui-language': uiLanguage })
  }, [tab, videoQ, audioQ, downloadPlaylist, coverMedia, showFilesize, audioLanguage, subtitleLanguage, embedSubs, uiLanguage])

  const lang = useMemo(() => t(uiLanguage), [uiLanguage])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!url.trim()) {
      setMeta(null)
      setMetaError('')
      return
    }
    setLoadingMeta(true)
    setMeta(null)
    setMetaError('')
    debounceRef.current = setTimeout(async () => {
      try {
        const m = await window.api.fetchMetadata(url.trim())
        if (m && !m.error) {
          setMeta(m)
        } else {
          setMetaError(lang.linkError)
          setTimeout(() => setMetaError(''), 5000)
        }
      } catch {
        setMetaError(lang.linkError)
        setTimeout(() => setMetaError(''), 5000)
      }
      setLoadingMeta(false)
    }, 800)
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current) }
  }, [url, uiLanguage])

  const handlePaste = useCallback(async () => {
    try {
      const text = await navigator.clipboard.readText()
      if (text && text.startsWith('http')) {
        setUrl(text)
      }
    } catch { }
  }, [])

  async function handleDownload() {
    if (!url.trim()) return
    setStatus('downloading')
    setPercent(null)
    setError('')
    setResult('')
    setBrowser('')
    setPlaylistInfo(null)
    setTrackMeta(null)
    setPlaylistTracks([])
    playlistTracksRef.current = []
    currentTrackRef.current = 0
    try {
      const res = await window.api.runDownload({
        url: url.trim(),
        type: tab,
        quality: tab === 'video' ? videoQ : audioQ,
        audioLanguage: tab === 'video' ? audioLanguage : 'padrao',
        subtitleLanguage: tab === 'video' ? subtitleLanguage : 'padrao',
        embedSubs: tab === 'video' ? embedSubs : false
      })
      setStatus('success')
      setResult(`Salvo em: ${res.dest}`)
      setTimeout(() => setStatus('idle'), 4000)
    } catch (err: any) {
      setStatus('error')
      setError(err.message || 'Erro desconhecido')
      setTimeout(() => setStatus('idle'), 6000)
    } finally {
      setPercent(null)
    }
  }

  async function handlePickDestino() {
    const picked = await window.api.pickDestino()
    if (picked) setDestino(picked)
  }

  const qualities = tab === 'video' ? VIDEO_QUALITIES : AUDIO_QUALITIES
  const unit = tab === 'video' ? '' : ' kbps'
  const selectedQ = tab === 'video' ? videoQ : audioQ
  const setSelectedQ = tab === 'video' ? setVideoQ : setAudioQ

  const isActive = status === 'downloading' || status === 'converting'
  const showProgress = status !== 'idle'

  return (
    <div className="flex flex-col h-screen bg-rpg-dark">

      {/* Title bar */}
      <div
        className="flex items-center justify-between px-3 py-2 bg-rpg-header border-b-4 border-rpg-dark"
        style={{ WebkitAppRegion: 'drag' } as any}
      >
        <span className="text-[9px] text-rpg-gold font-pixel tracking-wider select-none">{lang.appTitle}</span>
        <div className="flex gap-1.5" style={{ WebkitAppRegion: 'no-drag' } as any}>
          <button onClick={() => window.api.minimizeWindow()}
            className="w-6 h-6 flex items-center justify-center text-[9px] text-rpg-border-light bg-rpg-blue border-2 border-rpg-border hover:bg-rpg-active cursor-pointer">_</button>
          <button onClick={() => window.api.closeWindow()}
            className="w-6 h-6 flex items-center justify-center text-[9px] text-rpg-border-light bg-rpg-blue border-2 border-rpg-border hover:bg-red-600 cursor-pointer">X</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b-4 border-[#050923]">
        {(['video', 'music'] as TabType[]).map((t) => (
          <button key={t} onClick={() => { setTab(t); setPercent(null); setStatus('idle') }} disabled={isActive}
            className={`flex-1 py-2.5 text-[10px] font-pixel border-0 border-r-3 border-[#080d2d] cursor-pointer transition-all duration-80 disabled:opacity-50 disabled:cursor-not-allowed
              ${tab === t ? 'bg-rpg-active text-rpg-gold' : 'bg-rpg-blue text-rpg-border-light hover:bg-[#30489f] hover:text-white'}`}>
            {t === 'video' ? lang.tabVideo : lang.tabMusic}
          </button>
        ))}
      </div>

      {/* Content */}
      <main className="flex-1 p-3 flex flex-col gap-3 overflow-auto">

        {/* Link */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[9px] font-pixel text-rpg-gold uppercase tracking-wider">{lang.link}</label>
            <div className="flex gap-2">
              <button onClick={handlePaste} disabled={isActive}
                className="text-[7px] font-pixel text-rpg-muted hover:text-rpg-gold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed">{lang.paste}</button>
              <button onClick={() => { setUrl(''); setMeta(null); setMetaError(''); urlRef.current?.focus() }} disabled={isActive || !url.trim()}
                className="text-[7px] font-pixel text-rpg-muted hover:text-rpg-gold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed">{lang.clear}</button>
            </div>
          </div>
          <input ref={urlRef} type="url" value={url} onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !isActive && handleDownload()}
            placeholder={lang.placeholderUrl} disabled={isActive}
            className="w-full px-3 py-2.5 bg-rpg-dark border-3 border-rpg-border text-white font-pixel text-[9px]
              outline-none placeholder:text-rpg-muted focus:border-rpg-gold focus:shadow-[inset_3px_3px_0_#03061a,0_0_0_2px_#8b75d1]
              shadow-[inset_3px_3px_0_#03061a] disabled:opacity-50" />
        </div>

        {/* Metadata panel */}
        <div className="border-3 border-rpg-border bg-[#0a0f30] p-3 min-h-[90px]">
          {loadingMeta && (
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div className="w-12 h-12 bg-rpg-blue border-2 border-rpg-border animate-pulse" />
                <div className="flex flex-col gap-1.5 flex-1">
                  <div className="h-2.5 bg-rpg-blue rounded w-3/4 animate-pulse" />
                  <div className="h-2 bg-rpg-blue rounded w-1/2 animate-pulse" />
                </div>
              </div>
              <span className="text-[7px] font-pixel text-rpg-muted">► {lang.searchingInfo.slice(2)}</span>
            </div>
          )}

          {!loadingMeta && !meta && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2">
                <div className="w-12 h-12 bg-rpg-blue border-2 border-rpg-border flex items-center justify-center text-rpg-muted text-[16px]">♪</div>
                <div className="flex flex-col gap-1.5 flex-1">
                  <span className="text-[8px] font-pixel text-rpg-muted">{lang.title} <span className="text-rpg-border-light">—</span></span>
                  <span className="text-[8px] font-pixel text-rpg-muted">{lang.author} <span className="text-rpg-border-light">—</span></span>
                </div>
              </div>
              <span className={`text-[7px] font-pixel ${metaError ? 'text-yellow-400' : 'text-rpg-muted'}`}>
                ► {metaError || lang.pasteLinkInfo}
              </span>
            </div>
          )}

          {!loadingMeta && meta && !(playlistInfo?.current && trackMeta) && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2.5">
                <div className="w-14 h-14 bg-rpg-blue border-2 border-rpg-border flex items-center justify-center text-rpg-muted text-[18px]">♪</div>
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <span className="text-[8px] font-pixel text-rpg-gold">{lang.title}</span>
                  <span className="text-[8px] font-pixel text-white truncate" title={meta.title}>{meta.title || '—'}</span>
                  <span className="text-[8px] font-pixel text-rpg-gold">{lang.author}</span>
                  <span className="text-[8px] font-pixel text-white truncate" title={meta.artist}>{meta.artist || '—'}</span>
                </div>
              </div>
              <div className="flex gap-3 flex-wrap">
                {meta.duration > 0 && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.duration} <span className="text-rpg-border-light">{formatDuration(meta.duration)}</span></span>
                )}
                {meta.view_count > 0 && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.views} <span className="text-rpg-border-light">{formatViews(meta.view_count)}</span></span>
                )}
                {meta.upload_date && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.date} <span className="text-rpg-border-light">{formatDate(meta.upload_date)}</span></span>
                )}
                 {showFilesize && meta.filesize > 0 && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.size} <span className="text-rpg-border-light">{formatFileSize(meta.filesize)}</span></span>
                )}
              </div>
            </div>
          )}
          {!loadingMeta && playlistInfo?.current && trackMeta && (
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-2.5">
                <div className="w-14 h-14 bg-rpg-blue border-2 border-rpg-border flex items-center justify-center text-rpg-muted text-[18px]">♪</div>
                <div className="flex flex-col gap-1 flex-1 min-w-0">
                  <span className="text-[8px] font-pixel text-rpg-gold">{lang.title}</span>
                  <span className="text-[8px] font-pixel text-white truncate" title={trackMeta.title}>{trackMeta.title || '—'}</span>
                  <span className="text-[8px] font-pixel text-rpg-gold">{lang.author}</span>
                  <span className="text-[8px] font-pixel text-white truncate" title={trackMeta.artist}>{trackMeta.artist || '—'}</span>
                </div>
              </div>
              <div className="flex gap-3 flex-wrap">
                {trackMeta.duration > 0 && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.duration} <span className="text-rpg-border-light">{formatDuration(trackMeta.duration)}</span></span>
                )}
                {trackMeta.view_count > 0 && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.views} <span className="text-rpg-border-light">{formatViews(trackMeta.view_count)}</span></span>
                )}
                {trackMeta.upload_date && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.date} <span className="text-rpg-border-light">{formatDate(trackMeta.upload_date)}</span></span>
                )}
                {showFilesize && trackMeta.filesize > 0 && (
                  <span className="text-[7px] font-pixel text-rpg-muted">{lang.size} <span className="text-rpg-border-light">{formatFileSize(trackMeta.filesize)}</span></span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Quality */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[9px] font-pixel text-rpg-gold uppercase tracking-wider">{lang.quality}</label>
          <div className="grid grid-cols-3 gap-2.5">
            {qualities.map((q) => (
              <button key={q} onClick={() => setSelectedQ(q)} disabled={isActive}
                className={`py-2.5 px-2 border-3 font-pixel text-[8px] cursor-pointer transition-all duration-60
                  ${selectedQ === q
                    ? 'bg-rpg-active border-rpg-gold text-rpg-gold shadow-[3px_3px_0_#080d2d]'
                    : 'bg-rpg-blue border-rpg-border text-white hover:bg-[#2f4595] hover:border-rpg-border-light shadow-[3px_3px_0_#080d2d] hover:shadow-none'}
                  disabled:opacity-50`}>
                {selectedQ === q && '▶ '}{q}{unit}
              </button>
            ))}
          </div>
        </div>

        {/* Download */}
        <div className="flex justify-center mt-1">
          <button onClick={handleDownload} disabled={isActive || !url.trim()}
            className="min-w-[220px] py-3 px-5 bg-rpg-header border-4 border-rpg-border-light text-white font-pixel text-[10px]
              cursor-pointer shadow-[5px_5px_0_#070b24] hover:bg-[#405bb4] hover:text-rpg-gold
              active:translate-x-[3px] active:translate-y-[3px] active:shadow-[2px_2px_0_#070b24]
              disabled:opacity-50 disabled:cursor-not-allowed transition-all">
            {isActive ? (status === 'converting' ? lang.converting : lang.downloading) : lang.download}
          </button>
        </div>

        {/* Result / Error */}
        {status === 'success' && result && <div className="text-center text-[8px] font-pixel text-green-400">{result}</div>}
        {status === 'error' && error && <div className="text-center text-[8px] font-pixel text-red-400 leading-relaxed whitespace-pre-line">{error}</div>}

      </main>

      {/* Fixed bottom bar */}
      <footer className="border-t-4 border-[#050923] bg-rpg-mid">
        {showProgress && (
          <div className="px-3 pt-2 pb-1">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[7px] font-pixel text-rpg-muted">
                {status === 'converting' ? lang.statusConverting :
                 playlistInfo?.current ? lang.statusDownloading :
                 status === 'downloading' && percent !== null ? `${lang.statusDownloading} ${browser} — ${Math.round(percent)}%` :
                 status === 'success' ? lang.statusConcluded :
                 status === 'error' ? lang.statusFailed : ''}
              </span>
              {percent !== null && status === 'downloading' && (
                <span className="text-[7px] font-pixel text-rpg-gold">{Math.round(percent)}%</span>
              )}
            </div>
            {playlistInfo?.playlistName && (
              <div className="text-[7px] font-pixel text-rpg-gold mb-1 truncate flex items-center gap-1.5" title={playlistInfo.playlistName}>
                <span>► {playlistInfo.playlistName}</span>
                {playlistInfo?.current && (
                  <span className="text-rpg-border-light shrink-0">[{playlistInfo.current}/{playlistInfo.total}]</span>
                )}
              </div>
            )}
            {playlistInfo?.current && (playlistInfo.title || playlistInfo.filename) && (
              <div className="text-[7px] font-pixel text-white mb-1 truncate">
                {playlistInfo.title || playlistInfo.filename}
                {playlistInfo.artist && <span className="text-rpg-muted"> — {playlistInfo.artist}</span>}
              </div>
            )}
            <div className="w-full h-2 bg-rpg-dark border-2 border-rpg-border overflow-hidden">
              <div className={`h-full transition-all duration-300 ${status === 'success' ? 'bg-green-500' : status === 'error' ? 'bg-red-500' : 'bg-rpg-gold'}`}
                style={{ width: `${percent !== null ? Math.min(percent, 100) : (status === 'converting' ? 100 : 0)}%` }} />
            </div>
          </div>
        )}
        <div className="flex items-center justify-between px-3 py-2">
          <span className="text-[7px] font-pixel text-rpg-muted truncate max-w-[280px] flex-1" title={destino || lang.destNotDefined}>
            ► {destino || lang.destNotDefined}
          </span>
          <div className="flex gap-1.5">
            <button onClick={() => { setSettingsTab('geral'); setShowSettings(true) }}
              title={updateInfo?.available ? `${lang.updateAvailable}: v${updateInfo.latestVersion}` : lang.updateTitle}
              className={`relative w-7 h-7 flex items-center justify-center border-2 cursor-pointer transition-all text-[12px] disabled:opacity-50 disabled:cursor-not-allowed
                ${updateInfo?.available ? 'bg-rpg-active border-rpg-gold text-rpg-gold' : 'bg-rpg-blue border-rpg-border text-rpg-border-light hover:bg-rpg-active hover:border-rpg-gold hover:text-rpg-gold'}`}>
              ⟳
              {updateInfo?.available && <span className="absolute -top-1 -right-1 w-2 h-2 bg-rpg-gold rounded-full animate-pulse" />}
            </button>
            <button onClick={() => window.api.openFolder(destino)} title="Abrir pasta de downloads" disabled={isActive}
              className="w-7 h-7 flex items-center justify-center bg-rpg-blue border-2 border-rpg-border hover:bg-rpg-active hover:border-rpg-gold cursor-pointer transition-all text-rpg-border-light hover:text-rpg-gold text-[11px] disabled:opacity-50 disabled:cursor-not-allowed">📁</button>
            <button onClick={() => setShowSettings(true)} title={lang.settings} disabled={isActive}
              className="w-7 h-7 flex items-center justify-center bg-rpg-blue border-2 border-rpg-border hover:bg-rpg-active hover:border-rpg-gold cursor-pointer transition-all text-rpg-border-light hover:text-rpg-gold text-[12px] disabled:opacity-50 disabled:cursor-not-allowed">⚙</button>
          </div>
        </div>
      </footer>

      {/* Settings Modal */}
      {showSettings && createPortal(
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={() => setShowSettings(false)}>
          <div className="w-[400px] bg-rpg-mid border-4 border-rpg-border-light shadow-[8px_8px_0_#070b24] flex flex-col"
            onClick={(e) => e.stopPropagation()}>
            {/* Header */}
            <div className="flex items-center justify-between px-3 py-2.5 bg-rpg-header border-b-4 border-[#0b1238]">
              <span className="text-[10px] font-pixel text-white">{lang.settingsTitle}</span>
              <button onClick={() => setShowSettings(false)}
                className="w-7 h-7 flex items-center justify-center text-[10px] text-rpg-border-light bg-rpg-blue border-2 border-rpg-border hover:bg-red-600 cursor-pointer">X</button>
            </div>
            {/* Tabs */}
            <div className="flex border-b-4 border-[#050923]">
              {(['geral', 'musica', 'video'] as const).map((t) => (
                <button key={t} onClick={() => setSettingsTab(t)}
                  className={`flex-1 py-2 text-[8px] font-pixel border-0 border-r-3 border-[#080d2d] cursor-pointer transition-all
                    ${settingsTab === t ? 'bg-rpg-active text-rpg-gold' : 'bg-rpg-blue text-rpg-border-light hover:bg-[#30489f] hover:text-white'}`}>
                  {t === 'geral' ? lang.tabGeneral : t === 'musica' ? lang.tabMusicSettings : lang.tabVideoSettings}
                </button>
              ))}
            </div>
            {/* Content */}
            <div className="p-4 min-h-[180px] max-h-[240px] overflow-y-auto">
              {settingsTab === 'geral' && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-pixel text-rpg-gold uppercase">{lang.destFolder}</label>
                    <div className="flex gap-2">
                      <input type="text" value={destino} readOnly
                        className="flex-1 px-2.5 py-2 bg-rpg-dark border-3 border-rpg-border text-white font-pixel text-[8px] outline-none shadow-[inset_3px_3px_0_#03061a]" />
                      <button onClick={handlePickDestino}
                        className="px-3 py-2 bg-rpg-blue border-3 border-rpg-border text-white font-pixel text-[8px] cursor-pointer
                          hover:bg-rpg-active hover:border-rpg-gold hover:text-rpg-gold shadow-[3px_3px_0_#080d2d]
                          active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#080d2d] transition-all">{lang.choose}</button>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="download-playlist" checked={downloadPlaylist}
                      onChange={(e) => setDownloadPlaylist(e.target.checked)}
                      className="w-4 h-4 accent-rpg-gold cursor-pointer" />
                    <label htmlFor="download-playlist" className="text-[9px] font-pixel text-rpg-gold uppercase cursor-pointer select-none">
                      {lang.downloadPlaylist}
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="show-filesize" checked={showFilesize}
                      onChange={(e) => setShowFilesize(e.target.checked)}
                      className="w-4 h-4 accent-rpg-gold cursor-pointer" />
                    <label htmlFor="show-filesize" className="text-[9px] font-pixel text-rpg-gold uppercase cursor-pointer select-none">
                      {lang.showFilesize}
                    </label>
                    <span className="text-[7px] font-pixel text-rpg-muted cursor-help" title={lang.showFilesizeTip}>[?]</span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[9px] font-pixel text-rpg-gold uppercase">{lang.uiLanguage}</label>
                    <select value={uiLanguage} onChange={(e) => setUiLanguage(e.target.value as LangCode)}
                      className="w-full px-2.5 py-2 bg-rpg-dark border-3 border-rpg-border text-white font-pixel text-[8px]
                        outline-none shadow-[inset_3px_3px_0_#03061a] focus:border-rpg-gold cursor-pointer">
                      {LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>{l.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5 border-t-3 border-[#0b1238] pt-3">
                    <div className="flex items-center justify-between">
                      <label className="text-[9px] font-pixel text-rpg-gold uppercase">{lang.updateTitle}</label>
                      <span className="text-[7px] font-pixel text-rpg-muted">v{APP_VERSION}</span>
                    </div>
                    {updateInfo?.available ? (
                      <span className="text-[8px] font-pixel text-rpg-gold">
                        {lang.updateAvailable}: v{updateInfo.latestVersion}
                      </span>
                    ) : (
                      !updateChecking && updateInfo && (
                        <span className="text-[7px] font-pixel text-green-400">{lang.updateUpToDate}</span>
                      )
                    )}
                    {updateDownloading && (
                      <div className="w-full h-2 bg-rpg-dark border-2 border-rpg-border overflow-hidden">
                        <div className="h-full bg-rpg-gold transition-all duration-200"
                          style={{ width: `${updateProgress !== null ? Math.min(updateProgress, 100) : 0}%` }} />
                      </div>
                    )}
                    {updateExtractDir && !updateDownloading && (
                      <span className="text-[7px] font-pixel text-green-400">{lang.updateReady}</span>
                    )}
                    {updateError && (
                      <span className="text-[7px] font-pixel text-yellow-400 leading-relaxed whitespace-pre-line">{updateError}</span>
                    )}
                    <div className="flex gap-2 flex-wrap">
                      <button onClick={() => checkUpdates(true)} disabled={updateChecking || updateDownloading || updateInstalling}
                        className="px-3 py-2 bg-rpg-blue border-3 border-rpg-border text-white font-pixel text-[7px] cursor-pointer
                          hover:bg-rpg-active hover:border-rpg-gold hover:text-rpg-gold shadow-[3px_3px_0_#080d2d]
                          active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#080d2d] transition-all
                          disabled:opacity-50 disabled:cursor-not-allowed">
                        {updateChecking ? lang.updateChecking : lang.updateCheck}
                      </button>
                      {updateInfo?.available && updateInfo.asset && !updateExtractDir && (
                        <button onClick={handleDownloadUpdate} disabled={updateDownloading || updateInstalling}
                          className="px-3 py-2 bg-rpg-header border-3 border-rpg-gold text-rpg-gold font-pixel text-[7px] cursor-pointer
                            hover:bg-[#405bb4] shadow-[3px_3px_0_#080d2d]
                            active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#080d2d] transition-all
                            disabled:opacity-50 disabled:cursor-not-allowed">
                          {updateDownloading
                            ? `${lang.updateDownloading}${updateProgress !== null ? ` ${Math.round(updateProgress)}%` : ''}`
                            : lang.updateDownload}
                        </button>
                      )}
                      {updateExtractDir && !updateDownloading && (
                        <button onClick={handleInstallUpdate} disabled={updateInstalling}
                          className="px-3 py-2 bg-rpg-header border-3 border-rpg-gold text-rpg-gold font-pixel text-[7px] cursor-pointer
                            hover:bg-[#405bb4] shadow-[3px_3px_0_#080d2d]
                            active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#080d2d] transition-all
                            disabled:opacity-50 disabled:cursor-not-allowed">
                          {updateInstalling ? lang.updateInstalling : lang.updateInstall}
                        </button>
                      )}
                      <button onClick={() => window.api.openGithubReleases(updateInfo?.htmlUrl)}
                        className="px-3 py-2 bg-rpg-blue border-3 border-rpg-border text-white font-pixel text-[7px] cursor-pointer
                          hover:bg-rpg-active hover:border-rpg-gold hover:text-rpg-gold shadow-[3px_3px_0_#080d2d]
                          active:translate-x-[2px] active:translate-y-[2px] active:shadow-[1px_1px_0_#080d2d] transition-all">
                        {lang.updateOpenGithub}
                      </button>
                    </div>
                  </div>
                </div>
              )}
              {settingsTab === 'musica' && (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="cover-media" checked={coverMedia}
                      onChange={(e) => setCoverMedia(e.target.checked)}
                      className="w-4 h-4 accent-rpg-gold cursor-pointer" />
                    <label htmlFor="cover-media" className="text-[9px] font-pixel text-rpg-gold uppercase cursor-pointer select-none">
                      {lang.coverMedia}
                    </label>
                  </div>
                </div>
              )}
              {settingsTab === 'video' && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <label className="text-[9px] font-pixel text-rpg-gold uppercase tracking-wider">{lang.audioLanguage}</label>
                      <span className="text-[7px] font-pixel text-rpg-muted cursor-help" title={lang.audioLanguageTip}>[?]</span>
                    </div>
                    <select value={audioLanguage} onChange={(e) => setAudioLanguage(e.target.value)}
                      className="w-full px-2.5 py-2 bg-rpg-dark border-3 border-rpg-border text-white font-pixel text-[8px]
                        outline-none shadow-[inset_3px_3px_0_#03061a] focus:border-rpg-gold cursor-pointer">
                      {CONTENT_LANGUAGES.map((l) => (
                        <option key={l.value} value={l.value}>{l.labelKey ? lang.originalDefault : l.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2">
                      <input type="checkbox" id="embed-subs" checked={embedSubs}
                        onChange={(e) => setEmbedSubs(e.target.checked)}
                        className="w-4 h-4 accent-rpg-gold cursor-pointer" />
                      <label htmlFor="embed-subs" className="text-[9px] font-pixel text-rpg-gold uppercase cursor-pointer select-none">
                        {lang.downloadSubtitle}
                      </label>
                      <span className="text-[7px] font-pixel text-rpg-muted cursor-help" title={lang.downloadSubtitleTip}>[?]</span>
                    </div>
                  </div>
                  {embedSubs && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        <label className="text-[9px] font-pixel text-rpg-gold uppercase tracking-wider">{lang.subtitleLanguage}</label>
                        <span className="text-[7px] font-pixel text-rpg-muted cursor-help" title={lang.subtitleLanguageTip}>[?]</span>
                      </div>
                      <select value={subtitleLanguage} onChange={(e) => setSubtitleLanguage(e.target.value)}
                        className="w-full px-2.5 py-2 bg-rpg-dark border-3 border-rpg-border text-white font-pixel text-[8px]
                          outline-none shadow-[inset_3px_3px_0_#03061a] focus:border-rpg-gold cursor-pointer">
                        {CONTENT_LANGUAGES.map((l) => (
                          <option key={l.value} value={l.value}>{l.labelKey ? lang.originalDefault : l.label}</option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}
            </div>
            {/* Footer with version */}
            <div className="px-4 py-2 border-t-4 border-[#050923] bg-rpg-header">
              <span className="text-[7px] font-pixel text-rpg-muted">CorgiDown v{APP_VERSION}</span>
              <p className="text-[7px] font-pixel">A Lue Project</p>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  )
}
