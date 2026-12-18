$ff = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
$root = "C:\Users\Magnaurys J\Downloads\atlas destino"
$targets = @(
  @{ rel = 'atlas destino\oceania\sidney.mp4'; dir = 'oceania\40-s-dney'; dur = 9.96 },
  @{ rel = 'atlas destino\oceania\uluru.mp4';  dir = 'oceania\44-uluru';  dur = 34.23 }
)
$results = @()
foreach ($t in $targets) {
  $src = Join-Path $root $t.rel
  $outDir = Join-Path $PSScriptRoot $t.dir
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null
  $dur = [double]$t.dur
  $times = @{ '00-start' = 0.5; '25pct' = [math]::Round($dur*0.25,2); '50pct' = [math]::Round($dur*0.50,2); '75pct' = [math]::Round($dur*0.75,2); '99-end' = [math]::Max(0.5,$dur-0.5) }
  $frameFiles = @()
  foreach ($k in @('00-start','25pct','50pct','75pct','99-end')) {
    $dst = Join-Path $outDir ("frame-{0}.png" -f $k)
    & $ff -y -v error -i $src -ss $times[$k] -frames:v 1 -vf 'scale=256:-1' $dst 2>$null
    $frameFiles += $dst
  }
  $strip = Join-Path $outDir 'strip.png'
  & $ff -y -v error -i $frameFiles[0] -i $frameFiles[1] -i $frameFiles[2] -i $frameFiles[3] -i $frameFiles[4] -filter_complex '[0:v][1:v][2:v][3:v][4:v]hstack=inputs=5' -frames:v 1 $strip 2>$null
  $err = & $ff -v info -i $src -vf 'scale=320:-1,blackdetect=d=0.2:pix_th=0.05,freezedetect=n=0.003:d=2' -f null - 2>&1
  $black = (($err | Select-String 'black_start').Line -join ' | ')
  $freeze = (($err | Select-String 'freeze_start').Line -join ' | ')
  $results += [pscustomobject]@{ relPath=$t.rel; dir=$t.dir; black=$black; freeze=$freeze }
  Write-Output "done $($t.rel) black=$([bool]$black) freeze=$([bool]$freeze)"
}
$results | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'defectos-faltantes.json')
