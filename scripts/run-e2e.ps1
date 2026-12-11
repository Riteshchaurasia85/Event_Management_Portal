$ErrorActionPreference = "Stop"

Write-Host "Starting EventFlow Backend (in-memory MongoDB) + Frontend for E2E verification..."

$backendEnv = @{
  PORT = "5000"
  NODE_ENV = "development"
  USE_IN_MEMORY_DB = "true"
  CLIENT_URL = "http://localhost:3000"
  FRONTEND_URL = "http://localhost:3000"
  ADMIN_EMAIL = "admin@eventflow.local"
  ADMIN_PASSWORD = "AdminPassword!2026"
}

foreach ($kv in $backendEnv.GetEnumerator()) {
  [System.Environment]::SetEnvironmentVariable($kv.Key, $kv.Value, "Process")
}

$backendProc = Start-Process -FilePath "node" -ArgumentList "backend/dist/server.js" -PassThru -NoNewWindow
$frontendProc = Start-Process -FilePath "cmd.exe" -ArgumentList "/c npm --prefix frontend run start" -PassThru -NoNewWindow

try {
  Write-Host "Waiting for API and Web servers..."
  for ($i = 0; $i -lt 30; $i++) {
    try {
      $health = Invoke-RestMethod -Uri "http://localhost:5000/api/v1/health" -TimeoutSec 2
      $web = Invoke-WebRequest -Uri "http://localhost:3000" -UseBasicParsing -TimeoutSec 2
      if ($health.success -and $web.StatusCode -eq 200) {
        break
      }
    } catch {
      Start-Sleep -Seconds 2
    }
  }

  Write-Host "Running Playwright E2E test suite..."
  npm --prefix frontend run test:e2e
  $exitCode = $LASTEXITCODE
  exit $exitCode
}
finally {
  if ($backendProc -and !$backendProc.HasExited) { Stop-Process -Id $backendProc.Id -Force }
  if ($frontendProc -and !$frontendProc.HasExited) { Stop-Process -Id $frontendProc.Id -Force }
}
