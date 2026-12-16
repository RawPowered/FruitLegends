# Windows PowerShell 5.1 / Windows Forms. No elevated privileges needed.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
[System.Windows.Forms.Application]::EnableVisualStyles()
$root=$PSScriptRoot
# Hold a per-repository lock for the life of the launcher to prevent overlapping sync/build jobs.
$logDir=Join-Path $root '.local\launcher'
New-Item -ItemType Directory -Path $logDir -Force | Out-Null
try{$launcherLock=[System.IO.File]::Open((Join-Path $logDir 'launcher.lock'),[System.IO.FileMode]::OpenOrCreate,[System.IO.FileAccess]::ReadWrite,[System.IO.FileShare]::None)}catch{[void][System.Windows.Forms.MessageBox]::Show('FruitLegends launcher is already open, or its local folder is inaccessible.','FruitLegends');exit 1}
$script:job=$null
$script:server=$null
$script:library=$null
$script:action=''
$script:destination=''
$script:busy=$false
$script:jobOut=''
$script:jobErr=''
$script:lastLog=''
$script:launcherVersion='1.0'
function Color([string]$hex){[System.Drawing.ColorTranslator]::FromHtml($hex)}
function Font([float]$size,[bool]$bold=$false){$style=if($bold){[System.Drawing.FontStyle]::Bold}else{[System.Drawing.FontStyle]::Regular};New-Object System.Drawing.Font('Segoe UI',$size,$style)}
function TextLabel([string]$value,[int]$size=10,[bool]$bold=$false){$l=New-Object System.Windows.Forms.Label;$l.Text=$value;$l.Font=Font $size $bold;$l.ForeColor=Color '#e5e8ee';$l.AutoSize=$true;$l}
function Port-Open([int]$port){$tcp=New-Object System.Net.Sockets.TcpClient;try{$tcp.Connect('127.0.0.1',$port);return $true}catch{return $false}finally{$tcp.Dispose()}}
function Is-Running($p){return ($null -ne $p -and !$p.HasExited)}
function Stop-Owned($p){if(Is-Running $p){try{$p.Kill();[void]$p.WaitForExit(4000)}catch{}}}
function Read-Log($path){if(!$path -or !(Test-Path $path)){return ''};try{return (Get-Content -LiteralPath $path -Tail 500 -ErrorAction Stop | Out-String)}catch{return ''}}
function Add-Log([string]$s){$console.AppendText($s+"`r`n");$console.SelectionStart=$console.TextLength;$console.ScrollToCaret()}
function Update-Status {
    try {$pkg=Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json;$sha=(& git rev-parse --short HEAD 2>$null | Out-String).Trim();$branch=(& git branch --show-current 2>$null | Out-String).Trim();$version.Text="GENESIS $($pkg.version)  /  $branch  /  $sha"}catch{$version.Text='Repository unavailable'}
    $manifest=Join-Path $root 'public/art/production/manifest.json'
    try{$m=(Get-Content $manifest -Raw | ConvertFrom-Json).actors.mango;$asset.Text="Mango: $($m.status)  |  $($m.stats.triangles) triangles  |  $($m.source)"}catch{$asset.Text='Mango: no staged candidate. Use Build Mango.'}
    $serverLabel.Text=if(Is-Running $script:server){'Game server: running (launcher-owned)'}elseif(Port-Open 8090){'Game server: external process on port 8090'}else{'Game server: stopped'}
}
function Start-Game {
    if(Port-Open 8090){if(!(Is-Running $script:server)){Add-Log 'Port 8090 is already in use; using existing service. Restart it yourself after updates if necessary.'};return}
    if(!(Test-Path (Join-Path $root 'node_modules/babylonjs/babylon.js'))){throw 'Dependencies missing. Use Setup or Sync + Review first.'}
    $env:PORT='8090'
    $node=(Get-Command node.exe -ErrorAction Stop).Source
    $script:server=Start-Process -FilePath $node -ArgumentList 'server.mjs' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir 'server.out.log') -RedirectStandardError (Join-Path $logDir 'server.err.log') -PassThru
    Add-Log 'Starting FruitLegends on port 8090.'
}
function Open-View([string]$path){
    Start-Game
    $script:destination=$path
    $script:launchDeadline=(Get-Date).AddSeconds(15)
}
function Open-Library {
    if(!(Port-Open 8091)){
        $node=(Get-Command node.exe -ErrorAction Stop).Source
        $script:library=Start-Process -FilePath $node -ArgumentList 'tools/asset-library.mjs' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir 'library.out.log') -RedirectStandardError (Join-Path $logDir 'library.err.log') -PassThru
    }
    $script:destination='library'
    $script:launchDeadline=(Get-Date).AddSeconds(20)
}
function Set-Busy([bool]$value){$script:busy=$value;foreach($b in $script:buttons){$b.Enabled=!$value};$progress.Visible=$value}
function Start-JobAction([string]$action,[string]$after=''){
    if($script:busy){return}
    if($action -in @('Sync','Review','Build','Setup')){
        Stop-Owned $script:server;$script:server=$null
        Stop-Owned $script:library;$script:library=$null
        if(Port-Open 8090){Add-Log 'An external game server is running. It is not controlled by this launcher and will not be stopped.'}
    }
    $script:destination='';$script:action=$action;$script:after=$after
    $stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
    $script:jobOut=Join-Path $logDir "$stamp-$action.out.log"
    $script:jobErr=Join-Path $logDir "$stamp-$action.err.log"
    $script:lastLog='';$console.Clear();$state.Text="Running $action..."
    $worker=Join-Path $root 'tools\launcher-worker.ps1'
    $argsList='-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "'+$worker+'" -Action '+$action
    try{$script:job=Start-Process -FilePath 'powershell.exe' -ArgumentList $argsList -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput $script:jobOut -RedirectStandardError $script:jobErr -PassThru;Set-Busy $true}catch{$state.Text='Could not start operation';Add-Log $_.Exception.Message;Set-Busy $false}
}
$form=New-Object System.Windows.Forms.Form
$form.Text='FruitLegends | Development Launcher';$form.Size=New-Object System.Drawing.Size(1000,720);$form.MinimumSize=New-Object System.Drawing.Size(900,630);$form.StartPosition='CenterScreen';$form.BackColor=Color '#111820';$form.Font=Font 10
$layout=New-Object System.Windows.Forms.TableLayoutPanel
$layout.Dock='Fill';$layout.Padding=New-Object System.Windows.Forms.Padding(22,18,22,18);$layout.ColumnCount=1;$layout.RowCount=6
foreach($h in @(74,50,45,86,30)){[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle([System.Windows.Forms.SizeType]::Absolute,$h)))}
[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle([System.Windows.Forms.SizeType]::Percent,100)))
$form.Controls.Add($layout)
$header=New-Object System.Windows.Forms.FlowLayoutPanel;$header.Dock='Fill';$header.FlowDirection='TopDown';$header.WrapContents=$false
$title=TextLabel 'FRUITLEGENDS' 25 $true;$title.ForeColor=Color '#f3c36d';$header.Controls.Add($title)
$version=TextLabel 'Loading repository...' 10;$header.Controls.Add($version);$layout.Controls.Add($header,0,0)
$asset=TextLabel 'Mango: loading...' 10;$asset.AutoSize=$false;$asset.Dock='Fill';$asset.AutoEllipsis=$true;$layout.Controls.Add($asset,0,1)
$serverLabel=TextLabel 'Game server: stopped' 10;$layout.Controls.Add($serverLabel,0,2)
$bar=New-Object System.Windows.Forms.FlowLayoutPanel;$bar.Dock='Fill';$bar.WrapContents=$true;$layout.Controls.Add($bar,0,3)
$script:buttons=@()
function Button([string]$name,[int]$width,[scriptblock]$click,[bool]$primary=$false){
    $b=New-Object System.Windows.Forms.Button;$b.Text=$name;$b.Width=$width;$b.Height=34;$b.Margin=New-Object System.Windows.Forms.Padding(0,0,8,7);$b.FlatStyle='Flat';$b.FlatAppearance.BorderColor=Color '#435261';$b.BackColor=if($primary){Color '#dba952'}else{Color '#222e3b'};$b.ForeColor=if($primary){Color '#161d25'}else{Color '#e5e8ee'};$b.Font=Font 10 $primary
    $b.Add_Click({try{& $this.Tag}catch{Add-Log $_.Exception.Message;$state.Text='Action failed'}});$b.Tag=$click;$bar.Controls.Add($b);$script:buttons+=@($b)
}
Button 'Sync + Review Mango' 190 {Start-JobAction 'Review' '/studio.html'} $true
Button 'GitHub Sync' 122 {Start-JobAction 'Sync'}
Button 'Check GitHub' 126 {Start-JobAction 'Check'}
Button 'Build Mango' 126 {Start-JobAction 'Build' '/studio.html'}
Button 'Run Tests' 100 {Start-JobAction 'Test'}
Button 'Setup' 80 {Start-JobAction 'Setup'}
Button 'Play' 80 {Open-View '/?art=preview&quality=ultra&hero=Mango'}
Button 'Foundry' 105 {Open-View '/studio.html'}
Button 'Asset Library' 123 {Open-Library}
Button 'Stop Server' 122 {Stop-Owned $script:server;$script:server=$null;Stop-Owned $script:library;$script:library=$null;Update-Status;Add-Log 'Stopped launcher-owned servers only.'}
Button 'Logs' 80 {Start-Process explorer.exe ('"'+$logDir+'"')}
Button 'Desktop Shortcut' 145 {$desktop=[Environment]::GetFolderPath('Desktop');$shell=New-Object -ComObject WScript.Shell;$link=$shell.CreateShortcut((Join-Path $desktop 'FruitLegends.lnk'));$link.TargetPath=Join-Path $PSHOME 'powershell.exe';$link.Arguments='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $root 'launcher.ps1')+'"';$link.WorkingDirectory=$root;$link.Save();Add-Log 'Desktop shortcut created.'}
$statusRow=New-Object System.Windows.Forms.FlowLayoutPanel;$statusRow.Dock='Fill';$state=TextLabel 'Ready' 10 $true;$state.ForeColor=Color '#9fcda8';$statusRow.Controls.Add($state)
$progress=New-Object System.Windows.Forms.ProgressBar;$progress.Width=150;$progress.Height=17;$progress.Style='Marquee';$progress.Visible=$false;$statusRow.Controls.Add($progress);$layout.Controls.Add($statusRow,0,4)
$console=New-Object System.Windows.Forms.RichTextBox;$console.Dock='Fill';$console.ReadOnly=$true;$console.BackColor=Color '#0c1219';$console.ForeColor=Color '#c4d1de';$console.BorderStyle='None';$console.Font=New-Object System.Drawing.Font('Consolas',10);$console.DetectUrls=$false;$console.WordWrap=$false;$layout.Controls.Add($console,0,5)
$timer=New-Object System.Windows.Forms.Timer;$timer.Interval=350
$timer.Add_Tick({
    if($script:busy -and $script:job){
        $out=Read-Log $script:jobOut;$err=Read-Log $script:jobErr;$combined=$out+$(if($err){"`r`n--- Errors / stderr ---`r`n"+$err})
        if($combined -ne $script:lastLog){$script:lastLog=$combined;$console.Text=$combined;$console.SelectionStart=$console.TextLength;$console.ScrollToCaret()}
        if($script:job.HasExited){$exitCode=$script:job.ExitCode;$script:job.Dispose();$script:job=$null;Set-Busy $false;Update-Status
            if($exitCode -eq 0){$state.Text="$($script:action) complete";if($script:after){try{Open-View $script:after}catch{Add-Log $_.Exception.Message;$state.Text='Build succeeded; server launch failed'}}}
            else{$state.Text="$($script:action) failed (exit $exitCode)";Add-Log 'Operation stopped. Review the error; no automatic reset or rollback was performed.'}
        }
    }
    if($script:destination){
        $p=if($script:destination -eq 'library'){8091}else{8090}
        if(Port-Open $p){$url=if($p -eq 8091){'http://127.0.0.1:8091/'}else{'http://127.0.0.1:8090'+$script:destination};$script:destination='';Start-Process $url;Update-Status}
        elseif((Get-Date) -gt $script:launchDeadline){$script:destination='';Add-Log 'Server did not become ready. Check server logs.';$state.Text='Server startup failed';Update-Status}
    }
})
$form.Add_FormClosing({param($sender,$e) if($script:busy){$e.Cancel=$true;[void][System.Windows.Forms.MessageBox]::Show('An update is running. Allow it to finish before closing.','FruitLegends');return};$timer.Stop();Stop-Owned $script:server;Stop-Owned $script:library})
Update-Status;Add-Log 'Ready. Sync + Review Mango pulls GitHub updates, prepares assets, runs tests and opens Foundry.';Add-Log 'Local art and edits are never pushed or discarded. Only launcher-owned servers can be stopped.'
$timer.Start();[void]$form.ShowDialog();$timer.Dispose();$form.Dispose();$launcherLock.Dispose()
