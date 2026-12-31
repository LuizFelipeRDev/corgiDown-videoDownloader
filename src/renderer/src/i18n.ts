export type LangCode = 'pt' | 'en' | 'ru' | 'zh' | 'es'

export const LANGUAGES: { value: LangCode; label: string }[] = [
  { value: 'pt', label: 'Portugues' },
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
  { value: 'zh', label: '中文' },
  { value: 'es', label: 'Espanol' },
]

type Translations = {
  appTitle: string
  tabVideo: string
  tabMusic: string
  link: string
  paste: string
  clear: string
  placeholderUrl: string
  searchingInfo: string
  title: string
  author: string
  duration: string
  views: string
  date: string
  size: string
  pasteLinkInfo: string
  linkError: string
  quality: string
  downloading: string
  converting: string
  download: string
  statusConverting: string
  statusConcluded: string
  statusFailed: string
  statusDownloading: string
  destNotDefined: string
  settings: string
  settingsTitle: string
  tabGeneral: string
  tabMusicSettings: string
  tabVideoSettings: string
  destFolder: string
  choose: string
  downloadPlaylist: string
  showFilesize: string
  showFilesizeTip: string
  coverMedia: string
  audioLanguage: string
  audioLanguageTip: string
  downloadSubtitle: string
  downloadSubtitleTip: string
  subtitleLanguage: string
  subtitleLanguageTip: string
  originalDefault: string
  uiLanguage: string
  updateTitle: string
  updateCheck: string
  updateChecking: string
  updateUpToDate: string
  updateAvailable: string
  updateDownload: string
  updateDownloading: string
  updateReady: string
  updateInstall: string
  updateInstalling: string
  updateOpenGithub: string
}

const translations: Record<LangCode, Translations> = {
  pt: {
    appTitle: 'CORGIDOWN',
    tabVideo: 'VIDEO',
    tabMusic: 'MUSICA',
    link: 'Link',
    paste: '[ COLAR ]',
    clear: '[ LIMPAR ]',
    placeholderUrl: 'https://...',
    searchingInfo: '► Buscando informacoes...',
    title: 'TITULO:',
    author: 'AUTOR:',
    duration: 'DURACAO:',
    views: 'VIEWS:',
    date: 'DATA:',
    size: 'TAMANHO:',
    pasteLinkInfo: 'Cole um link para ver as informacoes',
    linkError: 'Nao foi possivel obter as informacoes deste link',
    quality: 'Qualidade',
    downloading: 'BAIXANDO...',
    converting: 'CONVERTENDO...',
    download: '▶ DOWNLOAD',
    statusConverting: '► Convertendo e finalizando...',
    statusConcluded: '► Concluido!',
    statusFailed: '► Falhou',
    statusDownloading: '►',
    destNotDefined: 'Destino nao definido',
    settings: 'Configuracoes',
    settingsTitle: 'CONFIGURACOES',
    tabGeneral: 'GERAL',
    tabMusicSettings: 'MUSICA',
    tabVideoSettings: 'VIDEO',
    destFolder: 'Pasta de Destino',
    choose: 'ESCOLHER',
    downloadPlaylist: 'Baixar playlist completa',
    showFilesize: 'Mostrar tamanho do arquivo',
    showFilesizeTip: 'Quando marcado, busca o tamanho de cada midia individualmente. Pode adicionar 1-2 segundos por musica.',
    coverMedia: 'Cover media (thumbnail na capa)',
    audioLanguage: 'Audio (Dublagem)',
    audioLanguageTip: 'Escolha o idioma da faixa de audio. Se o idioma nao estiver disponivel, o audio original do video sera baixado.',
    downloadSubtitle: 'Baixar legenda no video',
    downloadSubtitleTip: 'Quando marcado, embute legendas no arquivo MP4. Para funcionar, selecione tambem o idioma da legenda abaixo.',
    subtitleLanguage: 'Idioma da Legenda',
    subtitleLanguageTip: 'Escolha o idioma da legenda a ser embutida no video. Para baixar legendas, selecione um idioma especifico. "Padrao" nao baixa legendas.',
    originalDefault: 'Padrao (Original)',
    uiLanguage: 'Idioma do Programa',
    updateTitle: 'Atualizacoes',
    updateCheck: 'VERIFICAR ATUALIZACOES',
    updateChecking: 'VERIFICANDO...',
    updateUpToDate: 'Voce esta na versao mais recente',
    updateAvailable: 'Nova versao disponivel',
    updateDownload: 'BAIXAR ATUALIZACAO',
    updateDownloading: 'BAIXANDO',
    updateReady: 'Atualizacao pronta para instalar',
    updateInstall: 'INSTALAR E REINICIAR',
    updateInstalling: 'INSTALANDO...',
    updateOpenGithub: 'ABRIR GITHUB',
  },
  en: {
    appTitle: 'CORGIDOWN',
    tabVideo: 'VIDEO',
    tabMusic: 'MUSIC',
    link: 'Link',
    paste: '[ PASTE ]',
    clear: '[ CLEAR ]',
    placeholderUrl: 'https://...',
    searchingInfo: '► Fetching info...',
    title: 'TITLE:',
    author: 'AUTHOR:',
    duration: 'DURATION:',
    views: 'VIEWS:',
    date: 'DATE:',
    size: 'SIZE:',
    pasteLinkInfo: 'Paste a link to see info',
    linkError: 'Could not get info for this link',
    quality: 'Quality',
    downloading: 'DOWNLOADING...',
    converting: 'CONVERTING...',
    download: '▶ DOWNLOAD',
    statusConverting: '► Converting and finishing...',
    statusConcluded: '► Done!',
    statusFailed: '► Failed',
    statusDownloading: '►',
    destNotDefined: 'Destination not defined',
    settings: 'Settings',
    settingsTitle: 'SETTINGS',
    tabGeneral: 'GENERAL',
    tabMusicSettings: 'MUSIC',
    tabVideoSettings: 'VIDEO',
    destFolder: 'Destination Folder',
    choose: 'CHOOSE',
    downloadPlaylist: 'Download full playlist',
    showFilesize: 'Show file size',
    showFilesizeTip: 'When checked, fetches each file size individually. May add 1-2 seconds per track.',
    coverMedia: 'Cover media (thumbnail on cover)',
    audioLanguage: 'Audio (Dubbing)',
    audioLanguageTip: 'Choose the audio track language. If unavailable, the original video audio will be downloaded.',
    downloadSubtitle: 'Download subtitles in video',
    downloadSubtitleTip: 'When checked, embeds subtitles in the MP4 file. Also select the subtitle language below.',
    subtitleLanguage: 'Subtitle Language',
    subtitleLanguageTip: 'Choose the subtitle language to embed in the video. Select a specific language to download subtitles. "Default" does not download subtitles.',
    originalDefault: 'Default (Original)',
    uiLanguage: 'Program Language',
    updateTitle: 'Updates',
    updateCheck: 'CHECK FOR UPDATES',
    updateChecking: 'CHECKING...',
    updateUpToDate: 'You are on the latest version',
    updateAvailable: 'New version available',
    updateDownload: 'DOWNLOAD UPDATE',
    updateDownloading: 'DOWNLOADING',
    updateReady: 'Update ready to install',
    updateInstall: 'INSTALL AND RESTART',
    updateInstalling: 'INSTALLING...',
    updateOpenGithub: 'OPEN GITHUB',
  },
  ru: {
    appTitle: 'CORGIDOWN',
    tabVideo: 'ВИДЕО',
    tabMusic: 'МУЗЫКА',
    link: 'Ссылка',
    paste: '[ ВСТАВИТЬ ]',
    clear: '[ ОЧИСТИТЬ ]',
    placeholderUrl: 'https://...',
    searchingInfo: '► Получение информации...',
    title: 'НАЗВАНИЕ:',
    author: 'АВТОР:',
    duration: 'ДЛИТЕЛЬНОСТЬ:',
    views: 'ПРОСМОТРЫ:',
    date: 'ДАТА:',
    size: 'РАЗМЕР:',
    pasteLinkInfo: 'Вставьте ссылку для информации',
    linkError: 'Не удалось получить информацию по этой ссылке',
    quality: 'Качество',
    downloading: 'ЗАГРУЗКА...',
    converting: 'КОНВЕРТАЦИЯ...',
    download: '▶ СКАЧАТЬ',
    statusConverting: '► Конвертация и завершение...',
    statusConcluded: '► Готово!',
    statusFailed: '► Ошибка',
    statusDownloading: '►',
    destNotDefined: 'Папка не задана',
    settings: 'Настройки',
    settingsTitle: 'НАСТРОЙКИ',
    tabGeneral: 'ОБЩИЕ',
    tabMusicSettings: 'МУЗЫКА',
    tabVideoSettings: 'ВИДЕО',
    destFolder: 'Папка назначения',
    choose: 'ВЫБРАТЬ',
    downloadPlaylist: 'Скачать весь плейлист',
    showFilesize: 'Показывать размер файла',
    showFilesizeTip: 'При включении получает размер каждого файла. Может добавить 1-2 секунды на трек.',
    coverMedia: 'Обложка (миниатюра на обложке)',
    audioLanguage: 'Аудио (Дубляж)',
    audioLanguageTip: 'Выберите язык аудиодорожки. Если недоступен, будет скачан оригинальный звук видео.',
    downloadSubtitle: 'Скачать субтитры в видео',
    downloadSubtitleTip: 'Встраивает субтитры в MP4 файл. Также выберите язык субтитров ниже.',
    subtitleLanguage: 'Язык субтитров',
    subtitleLanguageTip: 'Выберите язык субтитров для встраивания в видео. «По умолчанию» — не скачивать субтитры.',
    originalDefault: 'По умолчанию (Оригинал)',
    uiLanguage: 'Язык программы',
    updateTitle: 'Обновления',
    updateCheck: 'ПРОВЕРИТЬ ОБНОВЛЕНИЯ',
    updateChecking: 'ПРОВЕРКА...',
    updateUpToDate: 'Установлена последняя версия',
    updateAvailable: 'Доступна новая версия',
    updateDownload: 'СКАЧАТЬ ОБНОВЛЕНИЕ',
    updateDownloading: 'ЗАГРУЗКА',
    updateReady: 'Обновление готово к установке',
    updateInstall: 'УСТАНОВИТЬ И ПЕРЕЗАПУСТИТЬ',
    updateInstalling: 'УСТАНОВКА...',
    updateOpenGithub: 'ОТКРЫТЬ GITHUB',
  },
  zh: {
    appTitle: 'CORGIDOWN',
    tabVideo: '视频',
    tabMusic: '音乐',
    link: '链接',
    paste: '[ 粘贴 ]',
    clear: '[ 清除 ]',
    placeholderUrl: 'https://...',
    searchingInfo: '► 正在获取信息...',
    title: '标题:',
    author: '作者:',
    duration: '时长:',
    views: '播放量:',
    date: '日期:',
    size: '大小:',
    pasteLinkInfo: '粘贴链接以查看信息',
    linkError: '无法获取此链接的信息',
    quality: '质量',
    downloading: '下载中...',
    converting: '转换中...',
    download: '▶ 下载',
    statusConverting: '► 正在转换和完成...',
    statusConcluded: '► 完成!',
    statusFailed: '► 失败',
    statusDownloading: '►',
    destNotDefined: '未设置目标文件夹',
    settings: '设置',
    settingsTitle: '设置',
    tabGeneral: '通用',
    tabMusicSettings: '音乐',
    tabVideoSettings: '视频',
    destFolder: '目标文件夹',
    choose: '选择',
    downloadPlaylist: '下载完整播放列表',
    showFilesize: '显示文件大小',
    showFilesizeTip: '勾选后逐个获取文件大小，每首歌可能增加1-2秒。',
    coverMedia: '封面媒体（缩略图嵌入封面）',
    audioLanguage: '音频（配音）',
    audioLanguageTip: '选择音轨语言。如果不可用，将下载原始视频音频。',
    downloadSubtitle: '在视频中下载字幕',
    downloadSubtitleTip: '勾选后将字幕嵌入MP4文件。同时请选择下方的字幕语言。',
    subtitleLanguage: '字幕语言',
    subtitleLanguageTip: '选择要嵌入视频的字幕语言。"默认"不下载字幕。',
    originalDefault: '默认（原始）',
    uiLanguage: '程序语言',
    updateTitle: '更新',
    updateCheck: '检查更新',
    updateChecking: '正在检查...',
    updateUpToDate: '已是最新版本',
    updateAvailable: '有新版本可用',
    updateDownload: '下载更新',
    updateDownloading: '正在下载',
    updateReady: '更新已准备好安装',
    updateInstall: '安装并重启',
    updateInstalling: '正在安装...',
    updateOpenGithub: '打开 GITHUB',
  },
  es: {
    appTitle: 'CORGIDOWN',
    tabVideo: 'VIDEO',
    tabMusic: 'MUSICA',
    link: 'Enlace',
    paste: '[ PEGAR ]',
    clear: '[ LIMPIAR ]',
    placeholderUrl: 'https://...',
    searchingInfo: '► Buscando informacion...',
    title: 'TITULO:',
    author: 'AUTOR:',
    duration: 'DURACION:',
    views: 'VISITAS:',
    date: 'FECHA:',
    size: 'TAMANO:',
    pasteLinkInfo: 'Pega un enlace para ver la info',
    linkError: 'No se pudo obtener la informacion de este enlace',
    quality: 'Calidad',
    downloading: 'DESCARGANDO...',
    converting: 'CONVIRTIENDO...',
    download: '▶ DESCARGAR',
    statusConverting: '► Convirtiendo y finalizando...',
    statusConcluded: '► Completado!',
    statusFailed: '► Fallo',
    statusDownloading: '►',
    destNotDefined: 'Destino no definido',
    settings: 'Configuraciones',
    settingsTitle: 'CONFIGURACIONES',
    tabGeneral: 'GENERAL',
    tabMusicSettings: 'MUSICA',
    tabVideoSettings: 'VIDEO',
    destFolder: 'Carpeta de Destino',
    choose: 'ELEGIR',
    downloadPlaylist: 'Descargar playlist completa',
    showFilesize: 'Mostrar tamano del archivo',
    showFilesizeTip: 'Al marcar, busca el tamano de cada archivo individualmente. Puede agregar 1-2 segundos por cancion.',
    coverMedia: 'Portada (miniatura en la portada)',
    audioLanguage: 'Audio (Doblaje)',
    audioLanguageTip: 'Elige el idioma de la pista de audio. Si no esta disponible, se descargara el audio original del video.',
    downloadSubtitle: 'Descargar subtitulos en el video',
    downloadSubtitleTip: 'Al marcar, incrusta subtitulos en el archivo MP4. Seleccione también el idioma del subtítulo.',
    subtitleLanguage: 'Idioma del Subtitulo',
    subtitleLanguageTip: 'Elige el idioma del subtitulo a incrustar en el video. "Predeterminado" no descarga subtitulos.',
    originalDefault: 'Predeterminado (Original)',
    uiLanguage: 'Idioma del Programa',
    updateTitle: 'Actualizaciones',
    updateCheck: 'BUSCAR ACTUALIZACIONES',
    updateChecking: 'BUSCANDO...',
    updateUpToDate: 'Estas en la version mas reciente',
    updateAvailable: 'Nueva version disponible',
    updateDownload: 'DESCARGAR ACTUALIZACION',
    updateDownloading: 'DESCARGANDO',
    updateReady: 'Actualizacion lista para instalar',
    updateInstall: 'INSTALAR Y REINICIAR',
    updateInstalling: 'INSTALANDO...',
    updateOpenGithub: 'ABRIR GITHUB',
  },
}

export function t(lang?: LangCode): Translations {
  return translations[lang || 'pt']
}

export function getLangCode(v: string | undefined): LangCode {
  if (v && v in translations) return v as LangCode
  return 'pt'
}
