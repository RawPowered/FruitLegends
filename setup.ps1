$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 22+ is required. Install from nodejs.org or winget install OpenJS.NodeJS.LTS, then reopen PowerShell.' }
$major = [int]((node --version).TrimStart('v').Split('.')[0])
if ($major -lt 22) { throw 'Upgrade Node.js to version 22 or later.' }
if (-not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) { throw 'npm.cmd not found. Repair Node.js installation.' }
if ((Test-Path package-lock.json) -and ((Get-Content package-lock.json -Raw) -match '"node_modules/babylonjs-loaders"')) { & npm.cmd ci } else { & npm.cmd install }
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
& npm.cmd test
if ($LASTEXITCODE -ne 0) { throw 'Validation failed.' }
Write-Host 'FruitLegends setup complete. Run launch.ps1.' -ForegroundColor Green
