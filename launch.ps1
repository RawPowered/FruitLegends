$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Test-Path 'node_modules/babylonjs/babylon.js')) { & "$PSScriptRoot/setup.ps1" }
$env:PORT = '8090'
Write-Host 'FruitLegends Genesis: http://127.0.0.1:8090' -ForegroundColor Green
Write-Host 'Open the address in your browser. Ctrl+C stops the server.'
& node server.mjs
if ($LASTEXITCODE -ne 0) { throw 'Local server stopped with an error.' }
