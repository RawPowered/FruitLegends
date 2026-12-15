param([string]$Archive)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not $Archive) {
  $download = (New-Object -ComObject Shell.Application).Namespace('shell:Downloads')
  $folder = if ($download) { $download.Self.Path } else { Join-Path $HOME 'Downloads' }
  $candidate = Get-ChildItem -LiteralPath $folder -File -Filter 'FruitLegends-AssetPack-02*.zip' -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if ($candidate) { $Archive = $candidate.FullName }
}
if (-not $Archive) {
  Add-Type -AssemblyName System.Windows.Forms
  $picker = New-Object System.Windows.Forms.OpenFileDialog
  $picker.Title = 'Select FruitLegends Asset Pack 02'
  $picker.Filter = 'ZIP archive (*.zip)|*.zip'
  if ($picker.ShowDialog() -ne [System.Windows.Forms.DialogResult]::OK) { throw 'No asset archive selected. Download the asset pack first.' }
  $Archive = $picker.FileName
}
if (-not (Test-Path -LiteralPath $Archive -PathType Leaf)) { throw "Archive not found: $Archive" }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$names = @('mango','pear','cherry','grape','dragon')
$zip = [System.IO.Compression.ZipFile]::OpenRead((Resolve-Path -LiteralPath $Archive).Path)
$stage = Join-Path ([System.IO.Path]::GetTempPath()) ('fruit-assets-' + [guid]::NewGuid())
try {
  New-Item -ItemType Directory -Path $stage | Out-Null
  foreach ($name in $names) {
    $entry = $zip.GetEntry("public/models/$name.glb")
    if (-not $entry -or $entry.Length -lt 20 -or $entry.Length -gt 50000000) { throw "Missing or invalid model: $name" }
    $target = Join-Path $stage "$name.glb"
    [System.IO.Compression.ZipFileExtensions]::ExtractToFile($entry,$target)
    $stream = [System.IO.File]::OpenRead($target)
    try { $reader = New-Object System.IO.BinaryReader($stream); if ($reader.ReadUInt32() -ne 0x46546C67 -or $reader.ReadUInt32() -ne 2 -or $reader.ReadUInt32() -ne $stream.Length) { throw "Invalid GLB: $name" } } finally { $stream.Dispose() }
  }
  $destination = Join-Path $PSScriptRoot 'public/models'
  New-Item -ItemType Directory -Path $destination -Force | Out-Null
  foreach ($name in $names) { Copy-Item -LiteralPath (Join-Path $stage "$name.glb") -Destination $destination -Force; Write-Host "$name.glb installed" -ForegroundColor Green }
  Write-Host '5/5 mesh assets installed. Refresh your browser. Verify the HERO MATERIAL PASS 02 status.' -ForegroundColor Green
} finally { $zip.Dispose(); if (Test-Path $stage) { Remove-Item -LiteralPath $stage -Recurse -Force } }
