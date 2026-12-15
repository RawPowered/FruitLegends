# Fruit Earth 04 - pinned CC0 Quaternius art.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Set-Location $PSScriptRoot
$commit = 'db3df04d1e4714298a09510b26fb6de6645138a2'
$base = "https://raw.githubusercontent.com/agentkaerf/FreeModels/$commit"
$stage = Join-Path ([IO.Path]::GetTempPath()) ('fruit-art-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $stage | Out-Null
$catalog = @(
 @('tree','nature','Stylized Nature MegaKit[Standard]/glTF','CommonTree_1.gltf','29d47d261ba1920b05d2a19724273d311bef6f75'),
 @('bush','nature','Stylized Nature MegaKit[Standard]/glTF','Bush_Common_Flowers.gltf','da4f574cbe737ab818bbb7b9a98422bddff0faf5'),
 @('fern','nature','Stylized Nature MegaKit[Standard]/glTF','Fern_1.gltf','2be91c742acf0c19f6b5a5195ac5070e9dbd56b2'),
 @('flowers','nature','Stylized Nature MegaKit[Standard]/glTF','Flower_3_Group.gltf','e1e083986d17ba0362349e83256e1f38bf8b8d30'),
 @('dragon','creatures','Cute Animated Monsters - Aug 2020/glTF','YellowDragon.gltf','ca89552cd0724ea18f1d59ea7f7be1b858f77e78'),
 @('mushroom','creatures','Cute Animated Monsters - Aug 2020/glTF','Mushroom.gltf','39d6f0ad3e2010c6700bf624e7c45b774641daaf'),
 @('bee','creatures','Cute Animated Monsters - Aug 2020/glTF','Bee.gltf','b488ec0e00808e080439dda97314bd2ae50f5056')
)
function Get-Asset($folder,$name,$destination) {
 if ($name -notmatch '^[A-Za-z0-9_. -]+$' -or $name -match '\.\.') { throw "Unsafe dependency: $name" }
 $path = Join-Path $destination $name
 if (Test-Path -LiteralPath $path) { return $path }
 $encoded = (($folder + '/' + $name).Split('/') | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/'
 Invoke-WebRequest -UseBasicParsing -Uri "$base/$encoded" -OutFile $path
 $len = (Get-Item -LiteralPath $path).Length
 if ($len -lt 16 -or $len -gt 25000000) { throw "Unexpected file size: $name" }
 return $path
}
try {
 foreach ($entry in $catalog) {
  $key,$dir,$folder,$name,$sha = $entry
  $dest = Join-Path $stage $dir
  New-Item -ItemType Directory -Force -Path $dest | Out-Null
  $file = Get-Asset $folder $name $dest
  $actual = (& git hash-object -- $file).Trim()
  if ($LASTEXITCODE -ne 0 -or $actual -ne $sha) { throw "Model hash mismatch: $name" }
  $data = Get-Content -Raw -LiteralPath $file | ConvertFrom-Json
  if ($data.asset.version -ne '2.0') { throw "Invalid glTF: $name" }
  foreach ($uri in @($data.buffers | ForEach-Object {$_.uri}) + @($data.images | ForEach-Object {$_.uri})) {
   if (-not $uri -or $uri.StartsWith('data:')) { continue }
   $dependency = [uri]::UnescapeDataString($uri)
   if ($dependency -match '[/\\:]' -or $dependency -match '\.\.') { throw "Unexpected external URI: $dependency" }
   $null = Get-Asset $folder $dependency $dest
  }
  Write-Host "Verified $key" -ForegroundColor Green
 }
 $target = Join-Path $PSScriptRoot 'public/art'
 New-Item -ItemType Directory -Force -Path $target | Out-Null
 foreach ($dir in @('nature','creatures')) { $d=Join-Path $target $dir; New-Item -ItemType Directory -Force -Path $d | Out-Null; Copy-Item -Path (Join-Path $stage "$dir/*") -Destination $d -Force }
 @{schema=1;revision='fruit-earth-04';source='Quaternius / FreeModels mirror';commit=$commit;license='CC0-1.0';models=@('tree','bush','fern','flowers','dragon','mushroom','bee')} | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $target 'manifest.json') -Encoding Ascii
 Write-Host 'Fruit Earth art pack installed.' -ForegroundColor Green
} finally { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
