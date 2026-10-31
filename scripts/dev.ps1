param(
  [int]$FrontendPort = 5174,
  [int]$BackendPort = 8000
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$backend = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"

Write-Host "Starting Tarot RAG Reader..." -ForegroundColor Yellow
Write-Host "Backend:  http://127.0.0.1:$BackendPort" -ForegroundColor DarkYellow
Write-Host "Frontend: http://127.0.0.1:$FrontendPort" -ForegroundColor DarkYellow

$backendCommand = "Set-Location '$backend'; python -m uvicorn app.main:app --reload --host 127.0.0.1 --port $BackendPort"
Start-Process powershell -ArgumentList "-NoProfile", "-NoExit", "-Command", $backendCommand -WindowStyle Normal

Set-Location $frontend
npm run dev -- --host 127.0.0.1 --port $FrontendPort

