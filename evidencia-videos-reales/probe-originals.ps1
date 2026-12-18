$ffprobe = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin\ffprobe.exe"
$root = "C:\Users\Magnaurys J\Downloads\atlas destino"
$files = Get-ChildItem -Path $root -Recurse -File | Sort-Object FullName
$out = foreach ($f in $files) {
  $j = & $ffprobe -v error -show_entries "format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_frames" -of json -- $f.FullName 2>$null | ConvertFrom-Json
  $v = $j.streams | Where-Object { $_.codec_type -eq 'video' } | Select-Object -First 1
  $a = $j.streams | Where-Object { $_.codec_type -eq 'audio' } | Select-Object -First 1
  [pscustomobject]@{
    relPath = $f.FullName.Substring($root.Length + 1)
    bytes = $f.Length
    format = [IO.Path]::GetExtension($f.Name).ToLower()
    videoCodec = $v.codec_name
    width = $v.width
    height = $v.height
    fps = $v.avg_frame_rate
    frames = $v.nb_frames
    audioCodec = $a.codec_name
    formatDurationS = [math]::Round([double]$j.format.duration, 2)
    formatBitrateKbps = [math]::Round([double]$j.format.bit_rate / 1000)
  }
}
$out | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'inventario-originales.json')
Write-Output "files=$($out.Count)"
