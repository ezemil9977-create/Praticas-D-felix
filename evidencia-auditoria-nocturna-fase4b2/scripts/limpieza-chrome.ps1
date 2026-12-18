# Comprueba (sin matar nada) si quedan procesos Chrome de la auditoría.
$procs = Get-CimInstance Win32_Process | Where-Object {
  $_.Name -eq 'chrome.exe' -and $_.CommandLine -match 'atlas-4b2|atlas-proj|atlas-func|atlas-dbl'
}
if ($procs) {
  $procs | ForEach-Object { "PID $($_.ProcessId): $($_.CommandLine.Substring(0, [Math]::Min(120, $_.CommandLine.Length)))" }
} else {
  'sin procesos Chrome de la auditoría'
}
