# Deploy IA Guide

Fluxo de deploy automatizado. Leia este arquivo e execute os passos abaixo.

---

## Versão Atual

**v1.2.0** - Playlist metadata, cover media, limpar URL

---

## Próxima Versão

**v1.3.0** - (definir quando necessário)

---

## Mudanças nesta versão (v1.2.0)

- Feature: Painel de metadata atualiza por faixa durante download de playlist (título, autor, duração, views, data)
- Feature: Contador [1/2] ao lado do nome da playlist no footer
- Feature: Pré-busca de metadata da playlist via --flat-playlist --dump-json
- Feature: Checkbox "Cover media" nas configurações (thumbnail na capa do MP3, desmarcado por padrão)
- Feature: Botão [LIMPAR] ao lado de [COLAR] para limpar URL
- Fix: Parser de progresso de playlist compatível com "Downloading item X de Y"
- Fix: Extração de título a partir de [download] Destination para playlists
- Fix: Status "Convertendo" reseta para "Downloading" entre faixas da playlist
- Fix: Matching de thumbnails com normalização de nomes (case-insensitive, ignora especiais)
- Fix: Temp files únicos por faixa no processamento de thumbnail
- Melhoria: Removido --print do yt-dlp (causava falha no download)

---

## Passos do Deploy

### 1. Build

```powershell
cd "E:\04-Programas Divesos\yt-dlp-master"
Remove-Item -Recurse -Force dist -ErrorAction SilentlyContinue
Remove-Item -Recurse -Force out -ErrorAction SilentlyContinue
npm run build
npx electron-builder --dir
node tools/dist.js
Compress-Archive -Path "dist\win-unpacked\*" -DestinationPath "LueDownload-portable.zip" -Force
```

> NOTA: O zip fica apenas local para envio na release. Ele já está no `.gitignore`.

### 2. Commit + Tag + Push

```powershell
git add -A
git commit -m "feat: v1.x.x - description"
git tag -a v1.x.x -m "Release v1.x.x"
git push origin main --tags
```

### 3. Release GitHub

```powershell
& "C:\Program Files\GitHub CLI\gh.exe" release create v1.x.x "LueDownload-portable.zip" --title "LueDownload v1.x.x" --notes "Release notes here" --repo "LuizFelipeRDev/yt-lue-download"
```

---

## Fluxo Resumido

1. Ler este arquivo
2. Me pedir para executar o deploy da versão X
3. Eu confirmo a versão e mostro o texto do commit
4. Você confirma
5. Executo os 3 passos (build → commit/push → release)

---

## Arquivos importantes

- `src/main/downloader.js` - Lógica de download e processamento de thumbnail
- `src/main/metadata.js` - Extração de metadados
- `src/main/paths.js` - Resolução de caminhos (yt-dlp, ffmpeg, deno)
- `src/renderer/src/App.tsx` - UI principal
- `package.json` - Versão do projeto
- `tools/dist.js` - Script de cópia de binários para dist

---

## Notas

- Sempre incrementar a versão patch (1.0.0 → 1.0.1) para fixes
- Sempre incrementar a versão minor (1.0.0 → 1.1.0) para features
- Sempre incrementar a versão major (1.0.0 → 2.0.0) para breaking changes
- O zip portátil é gerado em `LueDownload-portable.zip` na raiz
- O repositório é `LuizFelipeRDev/yt-lue-download`
- **IMPORTANTE**: O zip NÃO deve ir no repositório Git (peso >100MB). O zip deve estar sempre no `.gitignore` e ir apenas na release do GitHub
- **IMPORTANTE**: A pasta `docs/` está no `.gitignore`. Para commitar algo dentro dela, usar `git add -f docs/arquivo.ext`. Após o push, o `git rm -r --cached docs/` remove do tracking mas mantém os arquivos no disco
