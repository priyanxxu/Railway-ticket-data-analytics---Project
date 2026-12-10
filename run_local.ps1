# ============================================================
# RAILCONNECT — 1-Click Local Server Launcher
# ============================================================

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host "  🚆 RAILCONNECT - Railway Reservation System Launcher    " -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Cyan

$WorkspaceRoot = $PSScriptRoot
if (-not $WorkspaceRoot) { $WorkspaceRoot = "e:\railway" }

$BackendDir = Join-Path $WorkspaceRoot "backend"
$FrontendDir = Join-Path $WorkspaceRoot "frontend"
$VenvPython = Join-Path $BackendDir ".venv\Scripts\python.exe"
$VenvPip = Join-Path $BackendDir ".venv\Scripts\pip.exe"

# 1. Check or Setup Python Virtual Environment
if (-not (Test-Path $VenvPython)) {
    Write-Host "[1/4] Setting up Python 3.11 virtual environment..." -ForegroundColor Yellow
    $uvExe = "$env:USERPROFILE\.local\bin\uv.exe"
    if (Test-Path $uvExe) {
        & $uvExe venv --python 3.11 (Join-Path $BackendDir ".venv")
        & $uvExe pip install --python $VenvPython pip setuptools wheel
    } else {
        python -m venv (Join-Path $BackendDir ".venv")
    }
}

# 2. Install / Verify Python pip dependencies
Write-Host "[2/4] Verifying Python & pip dependencies..." -ForegroundColor Yellow
Set-Location $BackendDir
& $VenvPip install -r requirements.txt --quiet
Write-Host "      ✓ Python dependencies verified." -ForegroundColor Green

# 3. Check Frontend node_modules
Write-Host "[3/4] Verifying Frontend dependencies..." -ForegroundColor Yellow
Set-Location $FrontendDir
if (-not (Test-Path "node_modules")) {
    Write-Host "      Installing npm packages (first time setup)..." -ForegroundColor Gray
    npm install --silent
}
Write-Host "      ✓ Frontend dependencies verified." -ForegroundColor Green

# 4. Launch Servers
Write-Host "[4/4] Starting Local Servers..." -ForegroundColor Yellow
Write-Host ""
Write-Host "----------------------------------------------------------" -ForegroundColor DarkCyan
Write-Host "  🌐 Frontend App:   http://127.0.0.1:5173" -ForegroundColor Cyan
Write-Host "  ⚙️  Backend API:    http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host "  📖 Swagger Docs:   http://127.0.0.1:8000/docs" -ForegroundColor Cyan
Write-Host ""
Write-Host "  🔑 Demo Passenger: passenger@railconnect.com / Passenger@12345" -ForegroundColor White
Write-Host "  🔑 Demo Admin:     admin@railconnect.com     / Admin@12345" -ForegroundColor White
Write-Host "----------------------------------------------------------" -ForegroundColor DarkCyan
Write-Host ""

# Start backend in a separate process window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$BackendDir'; .\.venv\Scripts\activate; Write-Host 'FastAPI Backend running on http://127.0.0.1:8000' -ForegroundColor Green; uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

# Start frontend in this or another process window
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$FrontendDir'; Write-Host 'Vite React Frontend running on http://127.0.0.1:5173' -ForegroundColor Cyan; npm run dev"

Write-Host "Servers successfully launched in active consoles!" -ForegroundColor Green
Write-Host "Opening web browser at http://127.0.0.1:5173 ..." -ForegroundColor Gray
Start-Process "http://127.0.0.1:5173"
