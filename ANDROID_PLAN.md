# Plano: LueDownload Android

Versão nativa Android do LueDownload com suporte multi-platform.

---

## Visão Geral

Criar um app Android nativo usando Kotlin + Jetpack Compose que replica a funcionalidade do LueDownload desktop, suportando YouTube, Facebook, Dailymotion, Bilibili e 1000+ sites via yt-dlp.

---

## Stack Tecnológica

| Camada | Tecnologia |
|--------|------------|
| **UI** | Jetpack Compose + Material 3 |
| **Linguagem** | Kotlin |
| **yt-dlp** | yt-dlp-android (Chaquopy - Python 3.13 embutido) |
| **ffmpeg** | ffmpeg-kit (mantido) |
| **DI** | Hilt |
| **Arquitetura** | MVVM + StateFlow |
| **Background** | WorkManager + Foreground Service |
| **Persistência** | Room + DataStore |
| **Imagem** | Coil |
| **Build** | Gradle Kotlin DSL |

---

## Funcionalidades

### Core
- [ ] Input de URL com validação
- [ ] Fetch de metadados (título, autor, thumbnail, duração)
- [ ] Download de vídeo (480p, 720p, 1080p)
- [ ] Download de áudio (192, 256, 320 kbps MP3)
- [ ] Conversão automática via ffmpeg
- [ ] Embed de thumbnail no MP3 (crop 1:1)

### Multi-platform
- [ ] YouTube (incluindo Shorts, Playlists)
- [ ] Facebook
- [ ] Dailymotion
- [ ] Bilibili
- [ ] Instagram (Reels, Posts)
- [ ] TikTok
- [ ] Twitter/X
- [ ] 1000+ sites via yt-dlp

### UI/UX
- [ ] Tela principal com input de URL
- [ ] Preview de metadados com thumbnail
- [ ] Seletor de qualidade (vídeo/áudio)
- [ ] Barra de progresso
- [ ] Histórico de downloads
- [ ] Player integrado (ExoPlayer)
- [ ] Compartilhamento via Intent (Share Sheet)
- [ ] Tema escuro/claro

### Sistema
- [ ] Foreground Service para downloads em background
- [ ] Notificações de progresso
- [ ] Retry automático em falhas
- [ ] Fila de downloads
- [ ] Configurações (pasta de destino, qualidade padrão)

---

## Estrutura do Projeto

```
lue-download-android/
├── app/
│   ├── src/main/
│   │   ├── java/com/luedownload/app/
│   │   │   ├── di/                    # Módulos Hilt
│   │   │   ├── data/
│   │   │   │   ├── local/            # Room DB, DataStore
│   │   │   │   └── model/            # Entidades, DTOs
│   │   │   ├── domain/
│   │   │   │   ├── usecase/          # Lógica de negócio
│   │   │   │   └── repository/       # Interfaces
│   │   │   ├── ui/
│   │   │   │   ├── home/             # Tela principal
│   │   │   │   ├── preview/          # Preview de metadados
│   │   │   │   ├── downloads/        # Lista de downloads
│   │   │   │   ├── player/           # Player de mídia
│   │   │   │   ├── settings/         # Configurações
│   │   │   │   ├── components/       # Componentes reutilizáveis
│   │   │   │   └── theme/            # Tema, cores, tipografia
│   │   │   ├── service/
│   │   │   │   ├── DownloadService   # Foreground Service
│   │   │   │   └── DownloadWorker    # WorkManager
│   │   │   ├── util/
│   │   │   │   ├── YtDlpHelper       # Wrapper yt-dlp
│   │   │   │   ├── FfmpegHelper      # Wrapper ffmpeg
│   │   │   │   └── URLParser         # Parse de URLs
│   │   │   └── LueDownloadApp        # Application class
│   │   ├── python/
│   │   │   └── ytdlp_runner.py       # Script Python para yt-dlp
│   │   ├── res/
│   │   │   ├── values/
│   │   │   ├── values-night/
│   │   │   └── drawable/
│   │   └── AndroidManifest.xml
│   ├── build.gradle.kts
│   └── proguard-rules.pro
├── gradle/
├── build.gradle.kts                   # Root build file
├── settings.gradle.kts
└── local.properties
```

---

## Dependências Principais

```kotlin
// build.gradle.kts (app)

dependencies {
    // Core
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.4")
    implementation("androidx.activity:activity-compose:1.9.1")
    
    // Compose
    implementation(platform("androidx.compose:compose-bom:2024.06.00"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.ui:ui-tooling-preview")
    
    // Navigation
    implementation("androidx.navigation:navigation-compose:2.7.7")
    
    // Hilt
    implementation("com.google.dagger:hilt-android:2.51.1")
    kapt("com.google.dagger:hilt-compiler:2.51.1")
    implementation("androidx.hilt:hilt-navigation-compose:1.2.0")
    
    // yt-dlp (Chaquopy)
    implementation("com.github.ffmpegkit-maintained:yt-dlp-android:2.0.0")
    
    // ffmpeg
    implementation("com.github.ffmpegkit-maintained:ffmpeg-kit:6.0-2")
    
    // ExoPlayer (Media3)
    implementation("androidx.media3:media3-exoplayer:1.4.1")
    implementation("androidx.media3:media3-ui:1.4.1")
    
    // Room
    implementation("androidx.room:room-runtime:2.6.1")
    implementation("androidx.room:room-ktx:2.6.1")
    kapt("androidx.room:room-compiler:2.6.1")
    
    // DataStore
    implementation("androidx.datastore:datastore-preferences:1.1.1")
    
    // Coil (imagens)
    implementation("io.coil-kt:coil-compose:2.6.0")
    
    // Networking
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    
    // Coroutines
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")
}
```

---

## Telas

### 1. Home Screen
```
┌─────────────────────────────┐
│  LUEDOWNLOAD          [⚙]  │
├─────────────────────────────┤
│                             │
│  Link                       │
│  ┌─────────────────────┐    │
│  │ https://...         │    │
│  └─────────────────────┘    │
│  [COLAR]                    │
│                             │
│  ┌─────────────────────┐    │
│  │ ♪  TITULO: —        │    │
│  │    AUTOR: —         │    │
│  │ ► Cole um link...   │    │
│  └─────────────────────┘    │
│                             │
│  Qualidade                  │
│  [480p] [720p] [1080p]     │
│                             │
│  [▶ DOWNLOAD]               │
│                             │
│  ► /storage/emulated/...    │
│  [📁] [⚙]                  │
└─────────────────────────────┘
```

### 2. Downloads Screen
```
┌─────────────────────────────┐
│  DOWNLOADS                  │
├─────────────────────────────┤
│  ┌─────────────────────┐    │
│  │ 🎵 Song Name        │    │
│  │ ████████░░░ 75%     │    │
│  │ 2.3 MB / 3.1 MB     │    │
│  └─────────────────────┘    │
│  ┌─────────────────────┐    │
│  │ 🎬 Video Name       │    │
│  │ ✅ Concluído        │    │
│  │ 45.2 MB             │    │
│  └─────────────────────┘    │
│                             │
│  [▶ HOME] [📥 DOWNLOADS]   │
└─────────────────────────────┘
```

---

## Implementação por Fases

### Fase 1: Setup (1-2 dias)
- [ ] Criar projeto Android Studio
- [ ] Configurar Gradle com dependências
- [ ] Configurar Chaquopy para yt-dlp
- [ ] Configurar Hilt para DI
- [ ] Criar estrutura de pastas

### Fase 2: Core (3-5 dias)
- [ ] Implementar YtDlpHelper (wrapper Python)
- [ ] Implementar FfmpegHelper (wrapper ffmpeg-kit)
- [ ] Implementar fetch de metadados
- [ ] Implementar download de vídeo/áudio
- [ ] Implementar conversão para MP3
- [ ] Implementar crop de thumbnail 1:1

### Fase 3: UI (3-4 dias)
- [ ] Criar tema Material 3
- [ ] Implementar Home Screen
- [ ] Implementar Preview de metadados
- [ ] Implementar seletor de qualidade
- [ ] Implementar barra de progresso
- [ ] Implementar Downloads Screen

### Fase 4: Sistema (2-3 dias)
- [ ] Implementar Foreground Service
- [ ] Implementar WorkManager para fila
- [ ] Implementar notificações
- [ ] Implementar Room para histórico
- [ ] Implementar DataStore para configurações
- [ ] Implementar retry automático

### Fase 5: Player e Extras (2-3 dias)
- [ ] Implementar player integrado (ExoPlayer)
- [ ] Implementar compartilhamento via Intent
- [ ] Implementar tema escuro/claro
- [ ] Implementar configurações

### Fase 6: Polish (1-2 dias)
- [ ] Testes em diferentes devices
- [ ] Otimização de performance
- [ ] Preparar para Play Store
- [ ] Criar screenshots e descrição

**Total estimado: 12-19 dias**

---

## Comandos Úteis

```bash
# Criar projeto
# Usar Android Studio > New Project > Empty Compose Activity

# Build debug
./gradlew assembleDebug

# Instalar em device
adb install app/build/outputs/apk/debug/app-debug.apk

# Build release
./gradlew assembleRelease

# Build AAB (Play Store)
./gradlew bundleRelease
```

---

## Publicação na Play Store

1. Criar conta developer ($25 taxa única)
2. Gerar keystore para assinatura
3. Build AAB: `./gradlew bundleRelease`
4. Upload via Play Console
5. Adicionar screenshots, descrição, política de privacidade
6. Submeter para revisão

---

## Referências

- [yt-dlp-android](https://github.com/ffmpegkit-maintained/yt-dlp-android) - Biblioteca yt-dlp para Android
- [ffmpeg-kit](https://github.com/ffmpegkit-maintained/ffmpeg-kit) - FFmpeg para Android
- [YTDLnis](https://github.com/deniscerri/ytdlnis) - App de referência
- [LinkLift](https://github.com/RajnishOne/linklift) - App de referência
- [Jetpack Compose](https://developer.android.com/jetpack/compose) - UI Toolkit
- [Chaquopy](https://chaquo.com/chaquopy/) - Python para Android

---

## Notas

- O APK terá ~60-80MB (inclui Python + yt-dlp + ffmpeg)
- Suporte mínimo: Android 8.0 (API 26)
- ABI: arm64-v8a (dispositivos 64-bit)
- yt-dlp não é atualizável in-app (atualizar via versão da lib)
