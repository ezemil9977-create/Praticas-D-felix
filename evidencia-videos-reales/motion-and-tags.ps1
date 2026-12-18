$ff = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
$fp = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"
$root = "C:\Users\Magnaurys J\Downloads\atlas destino"
$files = Get-ChildItem -Path $root -Recurse -File | Sort-Object FullName
$results = foreach ($f in $files) {
  $dur = [double](& $fp -v error -show_entries format=duration -of csv=p=0 -- $f.FullName)
  $t1 = 1.0
  $t2 = [math]::Max(2.0, $dur - 1.0)
  $err = & $ff -v info -ss $t1 -i $f.FullName -ss $t2 -i $f.FullName -filter_complex "[0:v][1:v]blend=all_mode=difference,signalstats,metadata=print:key=lavfi.signalstats.YAVG" -frames:v 1 -f null - 2>&1
  $yavg = $null
  foreach ($line in $err) { if ($line -match 'YAVG=([0-9.]+)') { $yavg = [double]$matches[1] } }
  $tagsJson = & $fp -v error -show_entries format_tags -of json -- $f.FullName 2>$null | ConvertFrom-Json
  $tags = ''
  if ($tagsJson.format.tags) {
    $tags = ($tagsJson.format.tags.PSObject.Properties | ForEach-Object { "$($_.Name)=$($_.Value)" }) -join '; '
  }
  [pscustomobject]@{ relPath = $f.FullName.Substring($root.Length + 1); durationS = [math]::Round($dur,2); t1 = $t1; t2 = [math]::Round($t2,2); frameDiffYAVG = $yavg; formatTags = $tags }
  Write-Output "done $($f.Name) diff=$yavg"
}
$results | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'motion-check.json')
Write-Output "files=$($results.Count)"
