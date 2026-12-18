$ff = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffmpeg.exe"
$base = "C:\Users\Magnaurys J\Downloads\atlas destino\atlas destino"
$outDir = Join-Path $PSScriptRoot 'samples'
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$tests = @(
  @{ file = 'america\punta cana.mp4';     tag = 'pc' },
  @{ file = 'america\Santo domingo.mp4';  tag = 'sd' },
  @{ file = 'america\samana.mp4';         tag = 'sam' }
)
foreach ($t in $tests) {
  $src = Join-Path $base $t.file
  foreach ($sec in 1, 6, 12) {
    $dst = Join-Path $outDir ("{0}-{1}.png" -f $t.tag, $sec)
    & $ff -y -v error -i $src -ss $sec -frames:v 1 -vf 'scale=320:-1' $dst 2>$null
  }
  # Strip of the three samples stacked horizontally
  $a = Join-Path $outDir ("{0}-1.png" -f $t.tag); $b = Join-Path $outDir ("{0}-6.png" -f $t.tag); $c = Join-Path $outDir ("{0}-12.png" -f $t.tag)
  $strip = Join-Path $outDir ("{0}-strip.png" -f $t.tag)
  & $ff -y -v error -i $a -i $b -i $c -filter_complex '[0:v][1:v][2:v]hstack=inputs=3' -frames:v 1 $strip 2>$null
}
Get-ChildItem $outDir | Select-Object Name, Length | Format-Table -AutoSize | Out-String
