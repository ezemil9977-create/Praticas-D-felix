$ErrorActionPreference = 'Continue'
$bin = "C:\Users\Magnaurys J\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-9.1-full_build\bin"
$ffmpeg = Join-Path $bin 'ffmpeg.exe'
$ffprobe = Join-Path $bin 'ffprobe.exe'
$root = "C:\Users\Magnaurys J\Downloads\atlas destino"
$inv = Get-Content -Raw -Encoding utf8 (Join-Path $PSScriptRoot 'audio-inventario.json') | ConvertFrom-Json
$out = @()
foreach ($r in ($inv | Where-Object tieneAudio)) {
  $src = Join-Path $root $r.ruta
  $log = & $ffmpeg -hide_banner -v info -i $src -vn -af 'astats=metadata=0:reset=0' -f null - 2>&1
  $overall = ($log | Select-String 'Overall').Count
  # Últimas apariciones = bloque Overall
  $rms = ($log | Select-String 'RMS level dB:' | Select-Object -Last 2)
  $peak = ($log | Select-String 'Peak level dB:' | Select-Object -Last 2)
  $flat = ($log | Select-String 'Flat factor:' | Select-Object -Last 1)
  $rmsVals = @(); foreach ($l in $rms) { $m = [regex]::Match($l.Line, ':\s*(-?[\d\.\-]+|-inf)'); if ($m.Success) { $rmsVals += $m.Groups[1].Value } }
  $peakVals = @(); foreach ($l in $peak) { $m = [regex]::Match($l.Line, ':\s*(-?[\d\.\-]+|-inf)'); if ($m.Success) { $peakVals += $m.Groups[1].Value } }
  # Canales independientes: ¿el segundo canal tiene nivel?
  $silencioDigital = ($rmsVals.Count -gt 0) -and ($rmsVals -join ',') -match '^-inf(,-inf)*$'
  $out += [pscustomobject]@{
    destinoId = $r.destinoId
    destino = $r.destino
    archivo = $r.archivo
    rmsDb = ($rmsVals -join ' / ')
    peakDb = ($peakVals -join ' / ')
    silencioDigital = $silencioDigital
    flatFactor = if ($flat) { ([regex]::Match($flat.Line, ':\s*([\d\.\-]+)')).Groups[1].Value } else { $null }
    tramosSilencio40dB1s = $r.tramosSilencio
  }
  Write-Output ("{0} {1} rms={2} peak={3} digital={4}" -f $r.destinoId, $r.archivo, ($rmsVals -join '/'), ($peakVals -join '/'), $silencioDigital)
}
$out | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 (Join-Path $PSScriptRoot 'audio-detalle.json')
Write-Output "DETALLE=$($out.Count) SILENCIO_DIGITAL=$(($out | Where-Object silencioDigital).Count)"
