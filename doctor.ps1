Set-Location $PSScriptRoot
git status -sb
git log -1 --oneline
node --version
npm.cmd --version
Test-Path node_modules/babylonjs/babylon.js

foreach ($name in @('mango','pear','cherry','grape','dragon')) { $path = Join-Path $PSScriptRoot "public/models/$name.glb"; if (Test-Path -LiteralPath $path) { Write-Host "OK: $name.glb" } else { Write-Warning "Missing: $name.glb (run install-assets.ps1)" } }
