$ErrorActionPreference = 'Continue'
$bin = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
$ffprobe = Join-Path $bin 'ffprobe.exe'
$ffmpeg = Join-Path $bin 'ffmpeg.exe'
$root = "C:\Users\Magnaurys J\Downloads\atlas destino"
$mapa = Get-Content -Raw -Encoding utf8 (Join-Path $PSScriptRoot '..\evidencia-integracion-videos\mapa-correspondencia.json') | ConvertFrom-Json
$resultado = @()

foreach ($m in $mapa) {
  $src = Join-Path $root $m.rutaRelativaOriginal
  $fila = [ordered]@{
    destinoId = $m.destinoId
    destino = $m.destinoNombre
    archivo = $m.nombreArchivo
    ruta = $m.rutaRelativaOriginal
    tieneAudio = $false
    codec = $null
    duracionAudioS = $null
    sampleRate = $null
    canales = $null
    layout = $null
    bitrateAudio = $null
    meanVolumeDb = $null
    maxVolumeDb = $null
    silencioTotal = $null
    tramosSilencio = $null
    pico = $null
  }

  $json = & $ffprobe -v error -select_streams a -show_entries stream=codec_name,sample_rate,channels,channel_layout,bit_rate,duration -show_entries format=duration -of json $src 2>$null
  try { $p = $json | ConvertFrom-Json } catch { $p = $null }
  $a = $p.streams | Select-Object -First 1
  if ($a) {
    $fila.tieneAudio = $true
    $fila.codec = $a.codec_name
    $fila.sampleRate = [int]$a.sample_rate
    $fila.canales = [int]$a.channels
    $fila.layout = $a.channel_layout
    if ($a.bit_rate) { $fila.bitrateAudio = [int]$a.bit_rate }
    $dur = $null
    if ($a.duration) { $dur = [double]$a.duration } elseif ($p.format.duration) { $dur = [double]$p.format.duration }
    $fila.duracionAudioS = $dur

    # Nivel real (volumedetect) + detección de silencio sostenido (-40 dB, 1 s)
    $log = & $ffmpeg -v info -i $src -vn -af 'volumedetect,silencedetect=noise=-40dB:d=1' -f null - 2>&1
    $mean = ($log | Select-String 'mean_volume:\s*(-?[\d\.]+) dB').Matches
    $max = ($log | Select-String 'max_volume:\s*(-?[\d\.]+) dB').Matches
    if ($mean.Count -gt 0) { $fila.meanVolumeDb = [double]$mean[0].Groups[1].Value }
    if ($max.Count -gt 0) { $fila.maxVolumeDb = [double]$max[0].Groups[1].Value }
    $sil = ($log | Select-String 'silence_duration:\s*([\d\.]+)')
    $fila.tramosSilencio = $sil.Count
    $fila.pico = (($log | Select-String 'max_volume').Line -join ' ').Trim()
    if ($fila.meanVolumeDb -ne $null) { $fila.silencioTotal = ($fila.meanVolumeDb -le -60) -or ($sil.Count -gt 0 -and $fila.meanVolumeDb -le -45) }
  }
  $resultado += [pscustomobject]$fila
  Write-Output ("{0} {1} audio={2} mean={3} sil={4}" -f $m.destinoId, $m.nombreArchivo, $fila.tieneAudio, $fila.meanVolumeDb, $fila.tramosSilencio)
}

$resultado | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'audio-inventario.json')
Write-Output "TOTAL=$($resultado.Count) CON_AUDIO=$(($resultado | Where-Object tieneAudio).Count)"
