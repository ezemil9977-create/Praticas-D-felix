$ErrorActionPreference = 'Continue'
$ff = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
$rootOriginal = "C:\Users\Magnaurys J\Downloads\atlas destino"
$rootPublic = Join-Path $PSScriptRoot '..\public\media\atlas\videos'
$mapa = Get-Content -Raw -Encoding utf8 (Join-Path $PSScriptRoot 'mapa-correspondencia.json') | ConvertFrom-Json

# Recortes documentados (solo en el derivado; el original no se toca).
$recortes = @{ 24 = @{ desde = 0; hasta = 21.3; motivo = 'segmento negro de 0,30 s al final (21,45-21,76 s)' } }

foreach ($m in $mapa) {
  $src = Join-Path $rootOriginal $m.rutaRelativaOriginal
  $outDir = Join-Path $rootPublic $m.slug
  $immDir = Join-Path $outDir 'immersive'
  New-Item -ItemType Directory -Force -Path $immDir | Out-Null
  $preview = Join-Path $outDir 'preview.mp4'
  $playlist = Join-Path $immDir 'index.m3u8'
  $poster = Join-Path $outDir 'poster.jpg'
  $dur = [double]$m.duracionS
  $corte = $recortes[$m.destinoId]
  $preInicio = 1.0
  $preDur = [math]::Min(6.0, [math]::Max(2.0, $dur - 1.5))
  $immDur = if ($corte) { $corte.hasta - $corte.desde } else { $dur }
  $immInicio = if ($corte) { $corte.desde } else { 0 }

  Write-Output "START $($m.destinoId) $($m.slug)"
  $sw = [Diagnostics.Stopwatch]::StartNew()

  # Póster: fotograma real del vídeo (identidad visual del destino).
  & $ff -y -v error -ss 1 -i $src -frames:v 1 -vf "scale=640:-2" -q:v 4 $poster 2>$null

  # Vista previa: MP4 H.264 960x540 máx., sin audio, 6 s en bucle.
  & $ff -y -v error -ss $preInicio -t $preDur -i $src -an `
    -vf "fps=24,scale=960:540:force_original_aspect_ratio=decrease,pad=ceil(iw/2)*2:ceil(ih/2)*2" `
    -c:v libx264 -preset veryfast -crf 30 -pix_fmt yuv420p -movflags +faststart $preview 2>$null

  # Inmersivo: HLS H.264 1280x720 máx., sin audio, segmentos de 4 s.
  & $ff -y -v error -ss $immInicio -t $immDur -i $src -an `
    -vf "fps=30,scale=1280:720:force_original_aspect_ratio=decrease,pad=ceil(iw/2)*2:ceil(ih/2)*2" `
    -c:v libx264 -preset veryfast -crf 26 -pix_fmt yuv420p -profile:v main -level 4.0 `
    -g 120 -keyint_min 120 -sc_threshold 0 `
    -f hls -hls_time 4 -hls_playlist_type vod -hls_segment_filename (Join-Path $immDir 'seg%03d.ts') $playlist 2>$null

  $sw.Stop()
  $okPrev = (Test-Path $preview) -and ((Get-Item $preview).Length -gt 10000)
  $okImm = (Test-Path $playlist) -and ((Get-Item $playlist).Length -gt 50)
  $okPos = (Test-Path $poster) -and ((Get-Item $poster).Length -gt 2000)
  Write-Output ("DONE {0} prev={1} imm={2} poster={3} {4:N1}s" -f $m.destinoId, $okPrev, $okImm, $okPos, $sw.Elapsed.TotalSeconds)
}
Write-Output 'ALLDONE'
