# One-Click Launcher for RyDen + ACE-Step 1.5 (RTX 3060 6GB VRAM Tuned)
$ErrorActionPreference = "Stop"

$uiDir = "D:\Project\ace-step-ui"
$engineDir = "D:\Project\ace-step-ui\ACE-Step-1.5"

New-Item -ItemType Directory -Path "D:\Project\uv-cache\tmp" -Force | Out-Null

Write-Host "Starting ACE-Step 1.5 Audio Engine on http://127.0.0.1:8001 (6GB VRAM Offload)..." -ForegroundColor Cyan
$engineCmd = @"
Set-Location '$engineDir'
`$env:TEMP = 'D:\Project\uv-cache\tmp'
`$env:TMP = 'D:\Project\uv-cache\tmp'
.\.venv\Scripts\acestep.exe --port 8001 --enable-api --backend pt --server-name 127.0.0.1 --offload_to_cpu true
"@
Start-Process powershell -ArgumentList "-NoExit", "-Command", $engineCmd

Start-Sleep -Seconds 3

Write-Host "Starting RyDen Studio UI (ports 3000 & 3001)..." -ForegroundColor Magenta
Set-Location $uiDir
.\start.bat
