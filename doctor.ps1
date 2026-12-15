Set-Location $PSScriptRoot
git status -sb
git log -1 --oneline
node --version
npm.cmd --version
Test-Path node_modules/babylonjs/babylon.js
