@echo off
setlocal EnableDelayedExpansion
title Baixar Musica do YouTube - MP3
chcp 65001 >nul

echo ================================================
echo       DOWNLOAD DE MUSICA DO YOUTUBE
echo ================================================
echo.
set /p "URL=COLE O LINK DO YOUTUBE AQUI: "
echo.

if "!URL!"=="" (
    echo Nenhum link foi informado.
    pause
    exit /b
)

REM =================================================
REM EXTRAI SOMENTE O ID DO VIDEO
REM =================================================

for /f "tokens=2 delims==&" %%A in ("!URL!") do set "VIDEO_ID=%%A"

if "!VIDEO_ID!"=="" (
    echo.
    echo ERRO: Nao foi possivel identificar o video.
    echo.
    pause
    exit /b
)

set "VIDEO_URL=https://www.youtube.com/watch?v=!VIDEO_ID!"

echo.
echo Link identificado:
echo !VIDEO_URL!
echo.

REM =================================================
REM LOCAL DOS ARQUIVOS (LIDOS DO CONFIG.INI)
REM =================================================

set "BASE=%~dp0"

set "YTDLP="
set "FFMPEG="
set "DENO="
set "DESTINO="

if exist "!BASE!config.ini" (
    for /f "usebackq eol=; tokens=1,* delims==" %%K in ("!BASE!config.ini") do (
        if /i "%%K"=="ytdlp" set "YTDLP=%%L"
        if /i "%%K"=="ffmpeg-bin" set "FFMPEG=%%L"
        if /i "%%K"=="deno" set "DENO=%%L"
        if /i "%%K"=="destino" set "DESTINO_PORTABLE=%%L"
    )
)

REM =================================================
REM USA O PADRAO RELATIVO A ESTA PASTA SE VAZIO
REM =================================================

if "!YTDLP!"=="" set "YTDLP=!BASE!yt-dlp.exe"
if "!FFMPEG!"=="" set "FFMPEG=!BASE!bin"
if "!DENO!"=="" set "DENO=!BASE!deno.exe"

REM O DESTINO GRAVADO PELO LAUNCHER TEM PRIORIDADE
if defined DESTINO_PORTABLE set "DESTINO=!DESTINO_PORTABLE!"

REM SE AINDA VAZIO, USA UMA PASTA LOCAL COMO FALLBACK
if "!DESTINO!"=="" set "DESTINO=!BASE!Musicas"

if not exist "!DESTINO!" mkdir "!DESTINO!"

REM =================================================
REM TENTA CHROME
REM =================================================

echo ================================================
echo Tentando cookies do Chrome...
echo ================================================
echo.

"%YTDLP%" ^
--cookies-from-browser chrome ^
--js-runtimes "deno:%DENO%" ^
--remote-components ejs:npm ^
--no-playlist ^
--ffmpeg-location "%FFMPEG%" ^
-x ^
--audio-format mp3 ^
--audio-quality 192K ^
--postprocessor-args "ffmpeg:-ar 44100" ^
--embed-thumbnail ^
--add-metadata ^
--parse-metadata "uploader:%%(artist)s" ^
--parse-metadata "uploader:%%(album_artist)s" ^
-o "%DESTINO%\%%(title)s.%%(ext)s" ^
"!VIDEO_URL!"

if !ERRORLEVEL! EQU 0 goto SUCESSO

echo.
echo Chrome nao funcionou.
echo.
echo ================================================
echo Tentando cookies do Firefox...
echo ================================================
echo.

"%YTDLP%" ^
--cookies-from-browser firefox ^
--js-runtimes "deno:%DENO%" ^
--remote-components ejs:npm ^
--no-playlist ^
--ffmpeg-location "%FFMPEG%" ^
-x ^
--audio-format mp3 ^
--audio-quality 192K ^
--postprocessor-args "ffmpeg:-ar 44100" ^
--embed-thumbnail ^
--add-metadata ^
--parse-metadata "uploader:%%(artist)s" ^
--parse-metadata "uploader:%%(album_artist)s" ^
-o "%DESTINO%\%%(title)s.%%(ext)s" ^
"!VIDEO_URL!"

if !ERRORLEVEL! EQU 0 goto SUCESSO

echo.
echo Firefox nao funcionou.
echo.
echo ================================================
echo Tentando cookies do Edge...
echo ================================================
echo.

"%YTDLP%" ^
--cookies-from-browser edge ^
--js-runtimes "deno:%DENO%" ^
--remote-components ejs:npm ^
--no-playlist ^
--ffmpeg-location "%FFMPEG%" ^
-x ^
--audio-format mp3 ^
--audio-quality 192K ^
--postprocessor-args "ffmpeg:-ar 44100" ^
--embed-thumbnail ^
--add-metadata ^
--parse-metadata "uploader:%%(artist)s" ^
--parse-metadata "uploader:%%(album_artist)s" ^
-o "%DESTINO%\%%(title)s.%%(ext)s" ^
"!VIDEO_URL!"

if !ERRORLEVEL! EQU 0 goto SUCESSO

echo.
echo Edge nao funcionou.
echo.
echo ================================================
echo Tentando sem cookies...
echo ================================================
echo.

"%YTDLP%" ^
--js-runtimes "deno:%DENO%" ^
--remote-components ejs:npm ^
--no-playlist ^
--ffmpeg-location "%FFMPEG%" ^
-x ^
--audio-format mp3 ^
--audio-quality 192K ^
--postprocessor-args "ffmpeg:-ar 44100" ^
--embed-thumbnail ^
--add-metadata ^
--parse-metadata "uploader:%%(artist)s" ^
--parse-metadata "uploader:%%(album_artist)s" ^
-o "%DESTINO%\%%(title)s.%%(ext)s" ^
"!VIDEO_URL!"

if !ERRORLEVEL! EQU 0 goto SUCESSO

echo.
echo Sem cookies tambem nao funcionou.
echo.

REM =================================================
REM NENHUM NAVEGADOR FUNCIONOU
REM =================================================

echo.
echo ================================================
echo           ERRO NO DOWNLOAD
echo ================================================
echo.
echo Nao foi possivel baixar o video usando:
echo.
echo   Chrome
echo   Firefox
echo   Edge
echo.
echo Verifique se voce esta logado no YouTube
echo em pelo menos um desses navegadores.
echo.
pause
exit /b

REM =================================================
REM DOWNLOAD CONCLUIDO
REM =================================================

:SUCESSO

echo.
echo ================================================
echo             DOWNLOAD FINALIZADO
echo ================================================
echo.
echo A musica foi salva em:
echo %DESTINO%
echo.
pause
exit /b
