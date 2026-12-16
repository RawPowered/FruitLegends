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
# Individual CC0 assets, provenance recorded in THIRD_PARTY_ASSETS.md.
$ruinCommit = '8d1abb2bc1bb6edfc2a7ba39d97f82efdad15e27'
$ruinBase = "https://raw.githubusercontent.com/marginsystems/the-lost-storm/$ruinCommit"
$ruins = @(
 @('arch','public/models/shore/arch_ruined_broken.glb','0d8b1a0ba65b80e691075c24c53c04e99d7767de'),
 @('steps','public/models/shore/stone_steps.glb','01e0fab454c926e9c0aa33f2c83f9bbe002d0b13'),
 @('pillar','public/models/cave/pillar.glb','07796c20b399815c326fd669e4ee2d50f2b72c59'),
 @('crystal','public/models/cave/crystal_purple.glb','e04493901146903a20833cd398fb8721597eb1fc'),
 @('crystalCluster','public/models/cave/crystal_cluster.glb','14398159619019824c937ae9a58287e83d8a0325'),
 @('standingStone','public/models/shore/standing_stone_broad.glb','109ca896e9503199ae5f4f5762aa6db0804bc57a')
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
 foreach ($entry in $ruins) {
  $key,$source,$sha = $entry
  $dest = Join-Path $stage $key
  New-Item -ItemType Directory -Path $dest | Out-Null
  $p = Join-Path $dest "$key.glb"
  Invoke-WebRequest -UseBasicParsing -Uri "$ruinBase/$source" -OutFile $p
  $actual = (& git hash-object -- $p).Trim()
  if ($LASTEXITCODE -ne 0 -or $actual -ne $sha) { throw "Ruin model hash mismatch: $key" }
  $bytes = [IO.File]::ReadAllBytes($p)
  if ($bytes.Length -lt 20 -or $bytes.Length -gt 25000000 -or [Text.Encoding]::ASCII.GetString($bytes,0,4) -ne 'glTF') { throw "Invalid GLB: $key" }
  Write-Host "Verified $key" -ForegroundColor Green
 }
 $target = Join-Path $PSScriptRoot 'public/art/caldera'
 New-Item -ItemType Directory -Force -Path $target | Out-Null
 foreach ($entry in ($catalog + $ruins)) {
  $dest = Join-Path $target $entry[0]
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  Copy-Item -Path (Join-Path (Join-Path $stage $entry[0]) '*') -Destination $dest -Force
 }
 @{schema=1;source='Quaternius Stylized Nature MegaKit / FreeModels mirror';commit=$commit;license='CC0-1.0';ruinCommit=$ruinCommit;models=@(($catalog + $ruins) | ForEach-Object {$_[0]})} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $target 'manifest.json') -Encoding Ascii
 Write-Host 'Caldera nature and ruins staged. Reload the game.' -ForegroundColor Green
} finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
