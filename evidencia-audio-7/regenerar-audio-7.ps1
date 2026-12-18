# Regenera SOLO los 7 derivados inmersivos con audio real.
# - No toca los originales.
# - No toca las vistas previas (siguen sin audio).
# - No toca los otros 43 destinos.
# - Verifica la correspondencia exacta contra mapa-correspondencia.json antes de procesar.

$ErrorActionPreference = 'Stop'
$ff = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
$fp = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"
$rootOriginal = "C:\Users\Magnaurys J\Downloads\atlas destino"
$rootPublic = Join-Path $PSScriptRoot '..\public\media\atlas\videos'
$mapaPath = Join-Path $PSScriptRoot '..\evidencia-integracion-videos\mapa-correspondencia.json'
$mapa = Get-Content -Raw -Encoding utf8 $mapaPath | ConvertFrom-Json
$log = Join-Path $PSScriptRoot 'generacion-audio.log'
if (Test-Path $log) { Remove-Item $log }

# Tabla quirúrgica: id oficial, archivo original exacto, slug del derivado.
# Filtro de audio: solo los dos casos especiales llevan proceso; los otros cinco, copia/recodificación plana.
$objetivos = @(
  @{ id = 6;  archivo = 'nueva york.mp4';        slug = 'nueva-york';        af = $null },
  @{ id = 18; archivo = 'skogafoss.mp4';         slug = 'skogafoss';         af = $null },
  @{ id = 40; archivo = 'sidney.mp4';            slug = 'sidney';            af = $null },
  @{ id = 27; archivo = 'cataratas victoria.mp4'; slug = 'cataratas-victoria'; af = $null },
  @{ id = 3;  archivo = 'samana.mp4';            slug = 'samana';            af = 'volume=-3.0dB,alimiter=level_in=1:level_out=1:limit=0.841:attack=5:release=50' },
  @{ id = 26; archivo = 'serengeti.mp4';         slug = 'serengeti';         af = $null },
  @{ id = 28; archivo = 'guiza.mp4';             slug = 'guiza';             af = 'volume=+8.0dB,alimiter=level_in=1:level_out=1:limit=0.891:attack=5:release=50' }
)

foreach ($o in $objetivos) {
  $m = $mapa | Where-Object { $_.destinoId -eq $o.id }
  if (-not $m) { throw "ID $($o.id) no está en el mapa." }
  if ($m.nombreArchivo -ne $o.archivo) { throw "Archivo no coincide para ID $($o.id): mapa '$($m.nombreArchivo)' vs tabla '$($o.archivo)'." }
  if ($m.slug -ne $o.slug) { throw "Slug no coincide para ID $($o.id): mapa '$($m.slug)' vs tabla '$($o.slug)'." }

  $src = Join-Path $rootOriginal $m.rutaRelativaOriginal
  if (-not (Test-Path $src)) { throw "Falta el original: $src" }
  $audioStreams = & $fp -v error -select_streams a -show_entries stream=index,codec_name -of csv=p=0 $src
  if (-not $audioStreams) { throw "ID $($o.id) no tiene pista de audio en el original." }

  $immDir = Join-Path (Join-Path $rootPublic $o.slug) 'immersive'
  if (Test-Path $immDir) { Remove-Item -Recurse -Force $immDir }
  New-Item -ItemType Directory -Force -Path $immDir | Out-Null
  $playlist = Join-Path $immDir 'index.m3u8'

  $argsAudio = @('-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2')
  if ($o.af) { $argsAudio = @('-af', $o.af) + $argsAudio }

  $sw = [Diagnostics.Stopwatch]::StartNew()
  # Mismo perfil de vídeo que la generación original (no se degrada más).
  & $ff -y -v error -i $src `
    -map 0:v:0 -map 0:a:0 `
    -vf "fps=30,scale=1280:720:force_original_aspect_ratio=decrease,pad=ceil(iw/2)*2:ceil(ih/2)*2" `
    -c:v libx264 -preset veryfast -crf 26 -pix_fmt yuv420p -profile:v main -level 4.0 `
    -g 120 -keyint_min 120 -sc_threshold 0 `
    @argsAudio `
    -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_filename (Join-Path $immDir 'seg%03d.ts') $playlist 2>&1 | Tee-Object -FilePath $log -Append
  if ($LASTEXITCODE -ne 0) { throw "ffmpeg falló para ID $($o.id)." }
  $sw.Stop()

  $segs = @(Get-ChildItem $immDir -Filter 'seg*.ts')
  $dur = & $fp -v error -show_entries format=duration -of csv=p=0 $playlist
  $line = "DONE id={0} archivo='{1}' slug={2} segs={3} dur={4} {5:N1}s" -f $o.id, $o.archivo, $o.slug, $segs.Count, $dur, $sw.Elapsed.TotalSeconds
  Write-Output $line
  Add-Content -Path $log -Value $line
}
Write-Output 'ALLDONE'
