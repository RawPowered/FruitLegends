# Optional CC0 Poly Haven meadow_2 HDRI. Downloads to ignored environment folder.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$ProgressPreference = 'SilentlyContinue'
$destination = Join-Path $PSScriptRoot 'public/environment'
New-Item -ItemType Directory -Force -Path $destination | Out-Null
$temp = Join-Path ([IO.Path]::GetTempPath()) ('fruit-hdr-' + [guid]::NewGuid() + '.hdr')
try {
  $data = Invoke-RestMethod -Uri 'https://api.polyhaven.com/files/meadow_2'
  $entry = $data.hdri.'1k'.hdr
  if (-not $entry.url -or ([uri]$entry.url).Scheme -ne 'https' -or ([uri]$entry.url).Host -ne 'dl.polyhaven.org') { throw 'Unexpected Poly Haven download URL' }
  Invoke-WebRequest -UseBasicParsing -Uri $entry.url -OutFile $temp
  $bytes = [IO.File]::ReadAllBytes($temp)
  if ($bytes.Length -lt 1024 -or $bytes.Length -gt 20000000) { throw 'Unexpected HDR file size' }
  $header = [Text.Encoding]::ASCII.GetString($bytes,0,[Math]::Min(32,$bytes.Length))
  if (-not $header.StartsWith('#?RADIANCE') -and -not $header.StartsWith('#?RGBE')) { throw 'Invalid Radiance HDR header' }
  if ($entry.md5 -and (Get-FileHash -LiteralPath $temp -Algorithm MD5).Hash.ToLowerInvariant() -ne $entry.md5.ToLowerInvariant()) { throw 'HDR hash mismatch' }
  Copy-Item -LiteralPath $temp -Destination (Join-Path $destination 'meadow_2_1k.hdr') -Force
  '{"schema":1,"asset":"meadow_2","license":"CC0-1.0","source":"Poly Haven"}' | Set-Content -LiteralPath (Join-Path $destination 'lighting.json') -Encoding Ascii
  Write-Host 'Meadow HDR installed. Reload FruitLegends in High or Ultra.' -ForegroundColor Green
} finally { Remove-Item -LiteralPath $temp -Force -ErrorAction SilentlyContinue }
