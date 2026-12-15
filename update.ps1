$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$dirty = & git status --porcelain --untracked-files=normal
if ($LASTEXITCODE -ne 0) { throw 'Not a Git checkout.' }
# A locally generated npm lockfile is retained; never overwrite any other changes.
$other = @($dirty | Where-Object { $_ -ne '?? package-lock.json' })
if ($other.Count -gt 0) { throw 'Local changes found. Commit or stash them before updating.' }
& git pull --ff-only
if ($LASTEXITCODE -ne 0) { throw 'Git pull failed; no reset performed.' }
& "$PSScriptRoot/setup.ps1"
& git log -1 --oneline
