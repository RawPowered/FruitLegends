# Optional CC0 Poly Haven bark maps.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$ProgressPreference = 'SilentlyContinue'
$dest = Join-Path $PSScriptRoot 'public/environment'
$stage = Join-Path ([IO.Path]::GetTempPath()) ('fruit-bark-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $stage | Out-Null
try {
  $data = Invoke-RestMethod -Uri 'https://api.polyhaven.com/files/bark_brown_02'
  $maps = @{ 'bark-color.jpg' = $data.diff.'1k'.jpg; 'bark-normal.jpg' = $data.nor_gl.'1k'.jpg }
  foreach ($name in $maps.Keys) {
    $entry = $maps[$name]
    if (-not $entry.url -or ([uri]$entry.url).Scheme -ne 'https' -or ([uri]$entry.url).Host -ne 'dl.polyhaven.org') { throw "Unexpected source for $name" }
    $file = Join-Path $stage $name
    Invoke-WebRequest -UseBasicParsing -Uri $entry.url -OutFile $file
    $bytes = [IO.File]::ReadAllBytes($file)
    if ($bytes.Length -lt 1024 -or $bytes.Length -gt 12000000 -or $bytes[0] -ne 255 -or $bytes[1] -ne 216) { throw "Invalid JPEG $name" }
    if ($entry.md5 -and (Get-FileHash -LiteralPath $file -Algorithm MD5).Hash.ToLowerInvariant() -ne $entry.md5.ToLowerInvariant()) { throw "Hash mismatch $name" }
  }
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  foreach ($name in $maps.Keys) { Copy-Item -LiteralPath (Join-Path $stage $name) -Destination $dest -Force }
  '{"schema":1,"asset":"bark_brown_02","license":"CC0-1.0"}' | Set-Content -LiteralPath (Join-Path $dest 'bark.json') -Encoding Ascii
  Write-Host 'Nature detail installed. Reload FruitLegends.' -ForegroundColor Green
} finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
