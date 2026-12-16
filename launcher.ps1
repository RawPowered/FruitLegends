 # Windows PowerShell 5.1 / Windows Forms. No elevated privileges needed.
param([ValidateSet('','/lobby.html','/studio.html','/mango-review.html')][string]$ResumeView='')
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
$script:launcherVersion='3.1'
$script:restartLauncher=$false
$script:restartView=''
$script:instance=''
$script:loadedLauncherHash=(Get-FileHash -LiteralPath $PSCommandPath -Algorithm SHA256).Hash
$script:receipt=''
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
    try{$m=(Get-Content $manifest -Raw | ConvertFrom-Json).actors.mango;$asset.Text="Local champion art: Mango $($m.status)  |  $($m.stats.triangles) triangles"}catch{$asset.Text='Local champion art: Mango candidate not staged. Development build available.'}
    $serverLabel.Text=if(Is-Running $script:server){'Game server: running (launcher-owned)'}elseif(Port-Open 8090){'Game server: external process on port 8090'}else{'Game server: stopped'}
}
function Start-Game {
    if(Port-Open 8090){if(!(Is-Running $script:server)){throw 'Port 8090 is occupied by an external process. Stop that process yourself before launching FruitLegends. No external process was stopped.'};return}
    if(!(Test-Path (Join-Path $root 'node_modules/babylonjs/babylon.js'))){throw 'Dependencies missing. Use Setup or Sync + Review first.'}
    $env:PORT='8090'
    $node=(Get-Command node.exe -ErrorAction Stop).Source
    $script:instance=[guid]::NewGuid().ToString('N')
    $env:FL_LAUNCH_INSTANCE=$script:instance
    try{$script:server=Start-Process -FilePath $node -ArgumentList 'server.mjs' -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput (Join-Path $logDir 'server.out.log') -RedirectStandardError (Join-Path $logDir 'server.err.log') -PassThru}
    finally{Remove-Item Env:FL_LAUNCH_INSTANCE -ErrorAction SilentlyContinue}
    Add-Log 'Starting FruitLegends on port 8090.'
}
function Game-Ready {
    if(!(Is-Running $script:server)){return $false}
    try{
        $health=Invoke-RestMethod -Uri 'http://127.0.0.1:8090/api/health' -TimeoutSec 1 -ErrorAction Stop
        $expected=(Get-Content (Join-Path $root 'package.json') -Raw | ConvertFrom-Json).version
        return ($health.service -eq 'FruitLegends' -and $health.version -eq $expected -and $health.instance -eq $script:instance)
    }catch{return $false}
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
    if($action -in @('Sync','Review','Build','Setup','Caldera','Play')){
        Stop-Owned $script:server;$script:server=$null
        Stop-Owned $script:library;$script:library=$null
        if(Port-Open 8090){Add-Log 'An external game server is running. It is not controlled by this launcher and will not be stopped.'}
    }
    $script:destination='';$script:action=$action;$script:after=$after
    $stamp=Get-Date -Format 'yyyyMMdd-HHmmss-fff'
    $script:jobOut=Join-Path $logDir "$stamp-$action.out.log"
    $script:jobErr=Join-Path $logDir "$stamp-$action.err.log"
    $script:receipt=Join-Path $logDir "$stamp-$action.exit"
    $script:lastLog='';$console.Clear();$state.Text="Running $action..."
    $worker=Join-Path $root 'tools\launcher-worker.ps1'
    $argsList='-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "'+$worker+'" -Action '+$action+' -ReceiptPath "'+$script:receipt+'"'
    try{$script:job=Start-Process -FilePath 'powershell.exe' -ArgumentList $argsList -WorkingDirectory $root -WindowStyle Hidden -RedirectStandardOutput $script:jobOut -RedirectStandardError $script:jobErr -PassThru; $null=$script:job.Handle; Set-Busy $true}catch{$state.Text='Could not start operation';Add-Log $_.Exception.Message;Set-Busy $false}
}
$form=New-Object System.Windows.Forms.Form
$form.Text='FruitLegends | Genesis';$form.Size=New-Object System.Drawing.Size(1120,780);$form.MinimumSize=New-Object System.Drawing.Size(950,720);$form.StartPosition='CenterScreen';$form.BackColor=Color '#0b1417';$form.Font=Font 10;$form.AutoScaleMode=[System.Windows.Forms.AutoScaleMode]::Dpi
$layout=New-Object System.Windows.Forms.TableLayoutPanel
$layout.Dock='Fill';$layout.Padding=New-Object System.Windows.Forms.Padding(26,22,26,22);$layout.ColumnCount=1;$layout.RowCount=8
foreach($h in @(144,31,31,67,24,94,35)){[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle([System.Windows.Forms.SizeType]::Absolute,$h)))}
[void]$layout.RowStyles.Add((New-Object System.Windows.Forms.RowStyle([System.Windows.Forms.SizeType]::Percent,100)))
$form.Controls.Add($layout)
$header=New-Object System.Windows.Forms.Panel;$header.Dock='Fill';$header.Margin=New-Object System.Windows.Forms.Padding(0,0,0,14)
$header.Add_Paint({
 param($sender,$e)
 $r=$sender.ClientRectangle;if($r.Width -lt 1 -or $r.Height -lt 1){return}
 $g=$e.Graphics;$g.SmoothingMode=[System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
 $brush=New-Object System.Drawing.Drawing2D.LinearGradientBrush($r,(Color '#173a3b'),(Color '#0c191e'),[single]20)
 try{$g.FillRectangle($brush,$r)}finally{$brush.Dispose()}
 $gold=New-Object System.Drawing.Pen((Color '#92754b'),[single]1)
 $teal=New-Object System.Drawing.Pen((Color '#345a59'),[single]1)
 try{
  $g.DrawRectangle($gold,0,0,$r.Width-1,$r.Height-1)
  $cx=$r.Width-95;$cy=[int]($r.Height/2)
  foreach($radius in @(32,48,67)){$g.DrawEllipse($teal,$cx-$radius,$cy-$radius,$radius*2,$radius*2)}
  $pts=[System.Drawing.Point[]]@([System.Drawing.Point]::new($cx,$cy-37),[System.Drawing.Point]::new($cx+23,$cy),[System.Drawing.Point]::new($cx,$cy+37),[System.Drawing.Point]::new($cx-23,$cy))
  $g.DrawPolygon($gold,$pts)
  $g.DrawLine($gold,$cx-23,$cy,$cx+23,$cy)
 }finally{$gold.Dispose();$teal.Dispose()}
})
$edition=TextLabel 'G E N E S I S   /   D R A G O N F R U I T   C A L D E R A' 9 $true;$edition.Location=New-Object System.Drawing.Point(23,14);$edition.ForeColor=Color '#bfa478';$edition.BackColor=[System.Drawing.Color]::Transparent;$header.Controls.Add($edition)
$title=TextLabel 'FRUIT LEGENDS' 29 $true;$title.Font=New-Object System.Drawing.Font('Georgia',29,[System.Drawing.FontStyle]::Bold);$title.ForeColor=Color '#f0d59b';$title.BackColor=[System.Drawing.Color]::Transparent;$title.Location=New-Object System.Drawing.Point(19,34);$header.Controls.Add($title)
$version=TextLabel 'Loading repository...' 10;$version.ForeColor=Color '#b8ceca';$version.BackColor=[System.Drawing.Color]::Transparent;$version.Location=New-Object System.Drawing.Point(24,93);$header.Controls.Add($version);$layout.Controls.Add($header,0,0)
$asset=TextLabel 'Local content: checking...' 10;$asset.AutoSize=$false;$asset.Dock='Fill';$asset.AutoEllipsis=$true;$layout.Controls.Add($asset,0,1)
$serverLabel=TextLabel 'Game server: stopped' 10;$layout.Controls.Add($serverLabel,0,2)
$primaryBar=New-Object System.Windows.Forms.FlowLayoutPanel;$primaryBar.Dock='Fill';$primaryBar.WrapContents=$false;$layout.Controls.Add($primaryBar,0,3)
$toolsTitle=TextLabel 'D E V E L O P M E N T   /   T O O L S' 9 $true;$toolsTitle.ForeColor=Color '#bfa478';$layout.Controls.Add($toolsTitle,0,4)
$bar=New-Object System.Windows.Forms.FlowLayoutPanel;$bar.Dock='Fill';$bar.WrapContents=$true;$layout.Controls.Add($bar,0,5)
$script:buttons=@()
function Button([string]$name,[int]$width,[scriptblock]$click,[bool]$primary=$false,[bool]$featured=$false){
    $b=New-Object System.Windows.Forms.Button;$b.Text=$name;$b.Width=$width;$b.Height=if($featured){51}else{34};$b.Margin=New-Object System.Windows.Forms.Padding(0,0,9,8);$b.FlatStyle='Flat';$b.FlatAppearance.BorderColor=Color '#365453';$b.BackColor=if($primary){Color '#dcb77a'}else{Color '#14272b'};$b.ForeColor=if($primary){Color '#112125'}else{Color '#d6e7df'};$b.Font=Font $(if($featured){12}else{10}) $primary;$b.Cursor=[System.Windows.Forms.Cursors]::Hand;$b.FlatAppearance.MouseOverBackColor=if($primary){Color '#f1d49b'}else{Color '#254346'}
    $b.Add_Click({try{& $this.Tag}catch{Add-Log $_.Exception.Message;$state.Text='Action failed'}});$b.Tag=$click;if($featured){$primaryBar.Controls.Add($b)}else{$bar.Controls.Add($b)};$script:buttons+=@($b)
}
Button 'UPDATE + PLAY' 268 {Start-JobAction 'Caldera' '/lobby.html'} $true $true
Button 'Play Offline' 175 {Start-JobAction 'Play' '/lobby.html'} $false $true
Button 'Mango Review' 185 {Open-View '/mango-review.html'} $false $true
Button 'Update + Mango Review' 190 {Start-JobAction 'Review' '/mango-review.html'}
Button 'GitHub Sync' 122 {Start-JobAction 'Sync'}
Button 'Check GitHub' 126 {Start-JobAction 'Check'}
Button 'Legacy Foundry' 126 {Open-View '/studio.html'}
Button 'Run Tests' 100 {Start-JobAction 'Test'}
Button 'Setup' 80 {Start-JobAction 'Setup'}

Button 'Asset Library' 123 {Open-Library}
Button 'Stop Server' 122 {Stop-Owned $script:server;$script:server=$null;Stop-Owned $script:library;$script:library=$null;Update-Status;Add-Log 'Stopped launcher-owned servers only.'}
Button 'Logs' 80 {Start-Process explorer.exe ('"'+$logDir+'"')}
Button 'Desktop Shortcut' 145 {$desktop=[Environment]::GetFolderPath('Desktop');$shell=New-Object -ComObject WScript.Shell;$link=$shell.CreateShortcut((Join-Path $desktop 'FruitLegends.lnk'));$link.TargetPath=Join-Path $PSHOME 'powershell.exe';$link.Arguments='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $root 'launcher.ps1')+'"';$link.WorkingDirectory=$root;$link.Save();Add-Log 'Desktop shortcut created.'}
$statusRow=New-Object System.Windows.Forms.FlowLayoutPanel;$statusRow.Dock='Fill';$state=TextLabel 'Ready' 10 $true;$state.ForeColor=Color '#9fcda8';$statusRow.Controls.Add($state)
$progress=New-Object System.Windows.Forms.ProgressBar;$progress.Width=150;$progress.Height=17;$progress.Style='Marquee';$progress.Visible=$false;$statusRow.Controls.Add($progress);$layout.Controls.Add($statusRow,0,6)
$console=New-Object System.Windows.Forms.RichTextBox;$console.Dock='Fill';$console.ReadOnly=$true;$console.BackColor=Color '#0c1219';$console.ForeColor=Color '#c4d1de';$console.BorderStyle='None';$console.Font=New-Object System.Drawing.Font('Consolas',10);$console.DetectUrls=$false;$console.WordWrap=$false;$layout.Controls.Add($console,0,7)
$timer=New-Object System.Windows.Forms.Timer;$timer.Interval=350
$timer.Add_Tick({
    if($script:busy -and $script:job){
        $out=Read-Log $script:jobOut;$err=Read-Log $script:jobErr;$combined=$out+$(if($err){"`r`n--- Diagnostic output / stderr ---`r`n"+$err})
        if($combined -ne $script:lastLog){$script:lastLog=$combined;$console.Text=$combined;$console.SelectionStart=$console.TextLength;$console.ScrollToCaret()}
        if($script:job.HasExited){
            $script:job.WaitForExit()
            $native=$null;try{$native=$script:job.ExitCode}catch{}
            $receiptCode=$null
            try{if(Test-Path -LiteralPath $script:receipt){$raw=(Get-Content -LiteralPath $script:receipt -Raw).Trim();if($raw -in @('0','1')){$receiptCode=[int]$raw}}}catch{}
            $out=Read-Log $script:jobOut;$err=Read-Log $script:jobErr
            $console.Text=$out+$(if($err){"`r`n--- Diagnostic output / stderr ---`r`n"+$err})
            $console.SelectionStart=$console.TextLength;$console.ScrollToCaret()
            $script:job.Dispose();$script:job=$null;Set-Busy $false;Update-Status
            # An old worker may lack a receipt, but a new worker must prove completion.
            # A nonzero native result always overrides a success receipt.
            $success=($receiptCode -eq 0 -and ($null -eq $native -or $native -eq 0))
            if($success){$state.Text="$($script:action) complete";Add-Log 'Worker completion verified.';if((Get-FileHash -LiteralPath (Join-Path $root 'launcher.ps1') -Algorithm SHA256).Hash -ne $script:loadedLauncherHash){$script:restartLauncher=$true;$script:restartView=$script:after;Add-Log 'Launcher updated; restarting with the new client.';$form.Close();return};if($script:after){try{Open-View $script:after}catch{Add-Log $_.Exception.Message;$state.Text='Build succeeded; server launch failed'}}}
            else{
                $display=if($null -ne $native){[string]$native}else{'unavailable'}
                $status=if($null -ne $receiptCode){[string]$receiptCode}else{'missing'}
                $state.Text="$($script:action) not confirmed (exit $display; receipt $status)"
                Add-Log 'Operation not confirmed. Review diagnostic logs; no automatic reset or rollback was performed.'
            }
        }
    }
    if($script:destination){
        $p=if($script:destination -eq 'library'){8091}else{8090}
        $ready=if($p -eq 8091){Port-Open $p}else{Game-Ready}
        if($ready){$url=if($p -eq 8091){'http://127.0.0.1:8091/'}else{'http://127.0.0.1:8090'+$script:destination};$script:destination='';Start-Process $url;Update-Status}
        elseif((Get-Date) -gt $script:launchDeadline){$script:destination='';Add-Log 'Server did not become ready. Check server logs.';$state.Text='Server startup failed';Update-Status}
    }
})
$form.Add_FormClosing({param($sender,$e) if($script:busy){$e.Cancel=$true;[void][System.Windows.Forms.MessageBox]::Show('An update is running. Allow it to finish before closing.','FruitLegends');return};$timer.Stop();Stop-Owned $script:server;Stop-Owned $script:library})
Update-Status;Add-Log 'Welcome to Caldera. Update + Play synchronizes GitHub, runs the updated preparation worker and regression suite, verifies the game server, then opens champion select. Play Offline skips GitHub.';Add-Log 'Local art and edits are never pushed or discarded. Only launcher-owned servers can be stopped.'
$form.Add_Shown({if($ResumeView){try{Open-View $ResumeView;Add-Log 'Updated launcher resumed after verified preparation.'}catch{Add-Log $_.Exception.Message;$state.Text='Server launch failed'}}})
$timer.Start();[void]$form.ShowDialog();$timer.Dispose();$form.Dispose();$launcherLock.Dispose()
# Release the lock and owned servers before spawning the new version. No restart loop or repeated sync.
if($script:restartLauncher){$argsList='-NoProfile -STA -WindowStyle Hidden -ExecutionPolicy Bypass -File "'+(Join-Path $root 'launcher.ps1')+'"';if($script:restartView){$argsList+=' -ResumeView '+$script:restartView};Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') -ArgumentList $argsList -WorkingDirectory $root}
