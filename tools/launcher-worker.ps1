# Runs outside the launcher UI process. Native commands fail closed.
param([ValidateSet('Check','Sync','Review','Build','Test','Setup','Caldera','Play','Prepare')][string]$Action='Review',[string]$ReceiptPath='')
$ErrorActionPreference='Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$env:GIT_TERMINAL_PROMPT='0'
function Invoke-Checked([string]$Exe,[string[]]$ArgsList) {
    Write-Host ('> '+$Exe+' '+($ArgsList -join ' '))
    & $Exe @ArgsList
    if ($LASTEXITCODE -ne 0) { throw "$Exe failed (exit $LASTEXITCODE). See the output above." }
}
function Read-Git([string[]]$ArgsList) {
    $value = & git @ArgsList
    if ($LASTEXITCODE -ne 0) { throw "git $($ArgsList -join ' ') failed (exit $LASTEXITCODE)." }
    return ($value -join "`n").Trim()
}
function Check-Branch {
    $branch=Read-Git @('branch','--show-current')
    if ($branch -ne 'main') { throw "Current branch is '$branch'. Switch to main yourself before syncing. No changes were made." }
}
function Read-LocalChanges {
    # npm install produces an untracked local lockfile in this repo. Leave it in
    # place; git merge will refuse if an incoming tracked file would collide.
    $status=Read-Git @('status','--porcelain','--untracked-files=normal')
    return (($status -split "`n" | Where-Object {$_ -and $_ -ne '?? package-lock.json'}) -join "`n").Trim()
}
function Sync-Repo([bool]$Apply) {
    Check-Branch
    if ($Apply) {
        $dirty=Read-LocalChanges
        if ($dirty) { Write-Host $dirty; throw 'Local changes detected. Commit, stash or move them yourself before syncing. Nothing was discarded.' }
    }
    Invoke-Checked 'git' @('fetch','--no-tags','origin','+refs/heads/main:refs/remotes/origin/main')
    $local=Read-Git @('rev-parse','HEAD')
    $remote=Read-Git @('rev-parse','refs/remotes/origin/main')
    Write-Host "Local:  $local"
    Write-Host "GitHub: $remote"
    if ($local -eq $remote) { Write-Host 'Already up to date.'; return }
    & git merge-base --is-ancestor HEAD refs/remotes/origin/main
    if ($LASTEXITCODE -ne 0) { throw 'Local history is ahead of or diverges from GitHub. No merge, reset or push was performed.' }
    Invoke-Checked 'git' @('log','--oneline','HEAD..refs/remotes/origin/main')
    if ($Apply) {
        # Recheck after network activity. merge --ff-only is the final safety gate.
        if (Read-LocalChanges) { throw 'Local changes appeared during fetch. Sync stopped.' }
        Invoke-Checked 'git' @('merge','--ff-only','--no-overwrite-ignore','refs/remotes/origin/main')
        Write-Host 'GitHub fast-forward complete.'
    } else { Write-Host 'Updates are available. Click Sync + Review or GitHub Sync to apply.' }
}
function Ensure-Dependencies {
    $major=[int]((& node --version).TrimStart('v').Split('.')[0])
    if ($major -lt 22) { throw 'Node.js 22+ is required.' }
    $state=Join-Path '.local' 'launcher-dependencies.txt'
    $pkg=Get-Content package.json -Raw | ConvertFrom-Json
    $deps=($pkg.dependencies | ConvertTo-Json -Compress)
    $lock=if(Test-Path package-lock.json){(Get-FileHash package-lock.json -Algorithm SHA256).Hash}else{'no-lock'}
    $fingerprint="$lock|$deps|$major"
    $previous=if(Test-Path $state){Get-Content $state -Raw}else{''}
    if ($previous.Trim() -ne $fingerprint -or !(Test-Path 'node_modules/babylonjs/babylon.js') -or !(Test-Path 'node_modules/babylonjs-loaders/babylonjs.loaders.min.js')) {
        $trackedLock=Read-Git @('ls-files','--','package-lock.json')
        if($trackedLock -and (Test-Path package-lock.json)){Invoke-Checked 'npm.cmd' @('ci','--no-audit','--no-fund')}else{Invoke-Checked 'npm.cmd' @('install','--no-audit','--no-fund')}
        $lock=if(Test-Path package-lock.json){(Get-FileHash package-lock.json -Algorithm SHA256).Hash}else{'no-lock'}
        $fingerprint="$lock|$deps|$major"
        New-Item -ItemType Directory -Path '.local' -Force | Out-Null
        Set-Content -Path $state -Value $fingerprint -Encoding UTF8
    } else { Write-Host 'Dependencies already ready.' }
}
function Build-Mango {
    $master='public/art/source-models/foundations/female-master.glb'
    $source='public/art/source-models/foundations/female-source-full.glb'
    if ((Test-Path $master) -and (Test-Path $source)) { Invoke-Checked 'npm.cmd' @('run','art:mango:build') }
    else { Invoke-Checked 'npm.cmd' @('run','art:mango') }
}
function Complete-Operation([int]$Code) {
    if ($ReceiptPath) {
        $temp=$ReceiptPath+'.tmp'
        [IO.File]::WriteAllText($temp,([string]$Code),[Text.Encoding]::ASCII)
        [IO.File]::Move($temp,$ReceiptPath)
    }
}
function Ensure-Caldera {
    Write-Host 'Checking Caldera environment assets...'
    $manifest='public/art/caldera/manifest.json'
    $expected=@{
        canopy='CommonTree_3.gltf'; twisted='TwistedTree_2.gltf'; fern='Fern_1.gltf'
        bush='Bush_Common_Flowers.gltf'; flowers='Flower_4_Group.gltf'; broadleaf='Plant_7_Big.gltf'
        groundleaf='Grass_Common_Short.gltf'; cliff='Rock_Medium_2.gltf'; berry='Bush_Common.gltf'
        arch='arch.glb'; steps='steps.glb'; pillar='pillar.glb'; crystal='crystal.glb'
        crystalCluster='crystalCluster.glb'; standingStone='standingStone.glb'
    }
    $ready=$false
    try {
        $m=Get-Content -LiteralPath $manifest -Raw -ErrorAction Stop | ConvertFrom-Json
        $ready=$m.schema -eq 1 -and $m.license -eq 'CC0-1.0' -and $m.commit -eq 'db3df04d1e4714298a09510b26fb6de6645138a2' -and $m.ruinCommit -eq '8d1abb2bc1bb6edfc2a7ba39d97f82efdad15e27'
        foreach($key in $expected.Keys){
            $dir=Join-Path 'public/art/caldera' $key
            $file=Join-Path $dir $expected[$key]
            if($key -notin $m.models -or !(Test-Path -LiteralPath $file -PathType Leaf)){$ready=$false;break}
            if($file.EndsWith('.gltf')){
                $data=Get-Content -LiteralPath $file -Raw | ConvertFrom-Json
                foreach($uri in (@($data.buffers | ForEach-Object {$_.uri})+@($data.images | ForEach-Object {$_.uri}))){
                    if($uri -and !$uri.StartsWith('data:')){
                        $name=[uri]::UnescapeDataString($uri)
                        if($name -notmatch '^[A-Za-z0-9_. -]+$' -or $name.Contains('..') -or !(Test-Path -LiteralPath (Join-Path $dir $name) -PathType Leaf)){$ready=$false}
                    }
                }
            }
        }
    }catch{$ready=$false}
    if(!$ready){Invoke-Checked 'powershell.exe' @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','install-caldera.ps1')}
    else{Write-Host 'All 15 Caldera model files and dependencies present.'}
    $missing=$false
    foreach($key in @('ground','stone')){foreach($kind in @('color','normal','roughness')){if(!(Test-Path -LiteralPath "public/environment/$key-$kind.jpg" -PathType Leaf)){$missing=$true}}}
    if($missing -or !(Test-Path 'public/environment/manifest.json')){Invoke-Checked 'powershell.exe' @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','install-environment.ps1')}
    if(!(Test-Path 'public/environment/lighting.json') -or !(Test-Path 'public/environment/meadow_2_1k.hdr')){Invoke-Checked 'powershell.exe' @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File','install-lighting.ps1')}
}
try {
    Write-Host ("FruitLegends | "+$Action+" | "+(Get-Date -Format 'yyyy-MM-dd HH:mm:ss'))
    switch ($Action) {
        'Check' { Sync-Repo $false }
        'Sync' { Sync-Repo $true; Ensure-Dependencies; Invoke-Checked 'npm.cmd' @('test') }
        'Caldera' {
            Sync-Repo $true
            # The running script was parsed before the fast-forward. Re-enter the
            # newly downloaded worker so this update uses its preparation logic.
            Invoke-Checked 'powershell.exe' @('-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',(Join-Path $PSScriptRoot 'launcher-worker.ps1'),'-Action','Prepare')
        }
        'Prepare' { Ensure-Dependencies; Ensure-Caldera; Invoke-Checked 'npm.cmd' @('test') }
        'Play' { Ensure-Dependencies; Ensure-Caldera }
        'Review' { Sync-Repo $true; Ensure-Dependencies; Invoke-Checked 'npm.cmd' @('run','art:mango:intake','--','--status'); Invoke-Checked 'npm.cmd' @('test') }
        'Build' { Ensure-Dependencies; Build-Mango; Invoke-Checked 'npm.cmd' @('test') }
        'Test' { Ensure-Dependencies; Invoke-Checked 'npm.cmd' @('test') }
        'Setup' { Ensure-Dependencies; Ensure-Caldera; Invoke-Checked 'npm.cmd' @('test') }
    }
    Complete-Operation 0
    Write-Host 'SUCCESS'
    exit 0
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    try { Complete-Operation 1 } catch { [Console]::Error.WriteLine('Could not write completion receipt: '+$_.Exception.Message) }
    exit 1
}
