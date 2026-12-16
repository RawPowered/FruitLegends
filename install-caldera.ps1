# Stage licensed environment assets locally; leave champion source assets untouched.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$ProgressPreference = 'SilentlyContinue'
$commit = 'db3df04d1e4714298a09510b26fb6de6645138a2'
$base = "https://raw.githubusercontent.com/agentkaerf/FreeModels/$commit"
$folder = 'Stylized Nature MegaKit[Standard]/glTF'
$catalog = @(
 @('canopy','CommonTree_3.gltf','9e75eb2b8c5992ff21de511e5de2c6314e4141da'),
 @('twisted','TwistedTree_2.gltf','97db482d8ad797029556e486cb5eb5f9bf94d19d'),
 @('fern','Fern_1.gltf','2be91c742acf0c19f6b5a5195ac5070e9dbd56b2'),
 @('bush','Bush_Common_Flowers.gltf','da4f574cbe737ab818bbb7b9a98422bddff0faf5'),
 @('flowers','Flower_4_Group.gltf','e879edff650235039d7386ee7fa6093e38cf1de5'),
 @('broadleaf','Plant_7_Big.gltf','f8309ea4c941743f761336d9c9e517a32c2e6b1d'),
 @('groundleaf','Grass_Common_Short.gltf','ae463641600b0da02b8ced864e79e33a84138e60'),
 @('cliff','Rock_Medium_2.gltf','233555e560a82aea4a9e5b35b2fac1a480794501'),
 @('berry','Bush_Common.gltf','46023123dbdfe3e0b47f4e9408c070ffa79f3f3d')
)
$stage = Join-Path ([IO.Path]::GetTempPath()) ('caldera-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $stage | Out-Null
function Download-Asset([string]$name,[string]$dest) {
 if ($name -notmatch '^[A-Za-z0-9_. -]+$' -or $name -match '\.\.') { throw "Unsafe asset name: $name" }
 $url = (($folder + '/' + $name).Split('/') | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/'
 $p = Join-Path $dest $name
 if (-not (Test-Path -LiteralPath $p)) { Invoke-WebRequest -UseBasicParsing -Uri "$base/$url" -OutFile $p }
 $length = (Get-Item -LiteralPath $p).Length
 if ($length -lt 16 -or $length -gt 25000000) { throw "Invalid asset size: $name" }
 return $p
}
try {
 foreach ($entry in $catalog) {
  $key,$name,$sha = $entry
  $dest = Join-Path $stage $key
  New-Item -ItemType Directory -Path $dest | Out-Null
  $p = Download-Asset $name $dest
  $actual = (& git hash-object -- $p).Trim()
  if ($LASTEXITCODE -ne 0 -or $actual -ne $sha) { throw "Model hash mismatch: $name" }
  $data = Get-Content -LiteralPath $p -Raw | ConvertFrom-Json
  if ($data.asset.version -ne '2.0') { throw "Invalid glTF: $name" }
  foreach ($uri in @($data.buffers | ForEach-Object {$_.uri}) + @($data.images | ForEach-Object {$_.uri})) {
   if (-not $uri -or $uri.StartsWith('data:')) { continue }
   $null = Download-Asset ([uri]::UnescapeDataString($uri)) $dest
  }
  Write-Host "Verified $key" -ForegroundColor Green
 }
 $target = Join-Path $PSScriptRoot 'public/art/caldera'
 New-Item -ItemType Directory -Force -Path $target | Out-Null
 foreach ($entry in $catalog) {
  $dest = Join-Path $target $entry[0]
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  Copy-Item -Path (Join-Path (Join-Path $stage $entry[0]) '*') -Destination $dest -Force
 }
 @{schema=1;source='Quaternius Stylized Nature MegaKit / FreeModels mirror';commit=$commit;license='CC0-1.0';models=@($catalog | ForEach-Object {$_[0]})} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $target 'manifest.json') -Encoding Ascii
 Write-Host 'Caldera nature pack staged. Reload the game.' -ForegroundColor Green
} finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
