# Optional ambientCG CC0 PBR materials; no change to original character packs.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$ProgressPreference = 'SilentlyContinue'
$stage = Join-Path ([IO.Path]::GetTempPath()) ('fruit-env-' + [guid]::NewGuid())
$destination = Join-Path $PSScriptRoot 'public/environment'
$assets = @{ ground='Ground024'; stone='PavingStones149' }
New-Item -ItemType Directory -Path $stage | Out-Null
try {
  foreach ($key in $assets.Keys) {
    $id=$assets[$key]; $zip=Join-Path $stage "$id.zip"; $extract=Join-Path $stage $id
    Write-Host "Downloading ambientCG $id (CC0)..." -ForegroundColor Cyan
    Invoke-WebRequest -UseBasicParsing -Uri "https://ambientcg.com/get?file=${id}_1K-JPG.zip" -OutFile $zip
    Expand-Archive -LiteralPath $zip -DestinationPath $extract
    foreach ($kind in @('Color','NormalGL','Roughness')) {
      $file=Get-ChildItem -LiteralPath $extract -Recurse -File | Where-Object { $_.Name -like "*_$kind.jpg" } | Select-Object -First 1
      if (-not $file) { throw "Required map missing: $id $kind" }
      $suffix = if ($kind -eq 'NormalGL') { 'normal' } else { $kind.ToLowerInvariant() }
      Copy-Item -LiteralPath $file.FullName -Destination (Join-Path $stage "$key-$suffix.jpg")
    }
  }
  New-Item -ItemType Directory -Path $destination -Force | Out-Null
  foreach ($key in $assets.Keys) { foreach ($suffix in @('color','normal','roughness')) { Copy-Item -LiteralPath (Join-Path $stage "$key-$suffix.jpg") -Destination $destination -Force } }
  '{"schema":1,"ground":"Ground024","stone":"PavingStones149","license":"CC0-1.0","source":"ambientCG"}' | Set-Content -LiteralPath (Join-Path $destination 'manifest.json') -Encoding Ascii
  Write-Host 'Environment materials installed. Reload FruitLegends.' -ForegroundColor Green
} finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
