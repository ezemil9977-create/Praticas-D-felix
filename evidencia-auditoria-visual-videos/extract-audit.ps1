$ff = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
$root = "C:\Users\Magnaurys J\Downloads\atlas destino"
$invPath = Join-Path $PSScriptRoot '..\evidencia-videos-reales\inventario-correspondencia.json'
$rows = Get-Content -Raw -Encoding utf8 $invPath | ConvertFrom-Json
$slug = { param($s) ($s.ToLower() -replace '[^a-z0-9]+','-').Trim('-') -replace '^-+|-+$','' }
$results = @()
foreach ($r in $rows) {
  $src = Join-Path $root $r.relPath
  $cat = ($r.relPath -split '\\')[1]
  $name = [IO.Path]::GetFileNameWithoutExtension($r.relPath)
  $dirName = "{0}-{1}" -f $r.destinoId, (& $slug $r.destinoNombre)
  $outDir = Join-Path $PSScriptRoot (Join-Path $cat $dirName)
  New-Item -ItemType Directory -Force -Path $outDir | Out-Null
  $dur = [double]$r.formatDurationS
  $times = @{ '00-start' = 0.5; '25pct' = [math]::Round($dur*0.25,2); '50pct' = [math]::Round($dur*0.50,2); '75pct' = [math]::Round($dur*0.75,2); '99-end' = [math]::Max(0.5,$dur-0.5) }
  $frameFiles = @()
  foreach ($k in @('00-start','25pct','50pct','75pct','99-end')) {
    $dst = Join-Path $outDir ("frame-{0}.png" -f $k)
    & $ff -y -v error -i $src -ss $times[$k] -frames:v 1 -vf 'scale=256:-1' $dst 2>$null
    $frameFiles += $dst
  }
  $strip = Join-Path $outDir 'strip.png'
  & $ff -y -v error -i $frameFiles[0] -i $frameFiles[1] -i $frameFiles[2] -i $frameFiles[3] -i $frameFiles[4] -filter_complex '[0:v][1:v][2:v][3:v][4:v]hstack=inputs=5' -frames:v 1 $strip 2>$null
  # Defect pass at low resolution: black segments and freezes
  $err = & $ff -v info -i $src -vf 'scale=320:-1,blackdetect=d=0.2:pix_th=0.05,freezedetect=n=0.003:d=2' -f null - 2>&1
  $black = (($err | Select-String 'black_start').Line -join ' | ')
  $freeze = (($err | Select-String 'freeze_start').Line -join ' | ')
  $results += [pscustomobject]@{ destinoId=$r.destinoId; destino=$r.destinoNombre; continent=$cat; relPath=$r.relPath; dir=$dirName; durationS=$dur; black=$black; freeze=$freeze }
  Write-Output "done $($r.destinoId) $dirName black=$([bool]$black) freeze=$([bool]$freeze)"
}
$results | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'defectos.json')
Write-Output "files=$($results.Count)"
