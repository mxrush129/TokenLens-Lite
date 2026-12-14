$ErrorActionPreference='Stop'
$pkg=Get-AppxPackage -Name OpenAI.Codex | Select-Object -First 1
if(!$pkg){throw 'Microsoft Store Codex not found.'}
$exe=Join-Path $pkg.InstallLocation 'app\ChatGPT.exe'
$aliasPath=Join-Path $env:LOCALAPPDATA 'Microsoft\WindowsApps\chatgpt-desktop.exe'
$node=(Get-Command node.exe).Source
if([int](& $node -p 'parseInt(process.versions.node)') -lt 22){throw 'Node.js 22+ required.'}
$current=Get-Process -Name ChatGPT -ErrorAction SilentlyContinue | Where-Object {$_.Path -eq $exe}
$port=$null
if($current){
 foreach($app in $current){
   $arg=(Get-CimInstance Win32_Process -Filter "ProcessId=$($app.Id)").CommandLine
   if($arg -match '--remote-debugging-port=(\d+)' -and $arg.Contains('--tokenlens-lite-start')){
     $port=[int]$Matches[1];break
   }
 }
 if(!$port){Write-Host '请先从托盘完全退出原版 Codex，再双击启动。不会强制关闭现有窗口。';exit 2}
}else{
 $listener=[Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback,0)
 $listener.Start()
 $port=$listener.LocalEndpoint.Port
 $listener.Stop()
 Start-Process -FilePath $aliasPath -ArgumentList @('--tokenlens-lite-start','--remote-debugging-address=127.0.0.1',"--remote-debugging-port=$port")
}
for($i=0;$i -lt 30;$i++){
 $tcp=Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
 if($tcp){break}
 Start-Sleep -Milliseconds 500
}
if(!$tcp -or @($tcp).Count -ne 1 -or $tcp.LocalAddress -ne '127.0.0.1' -or (Get-Process -Id $tcp.OwningProcess).Path -ne $exe){throw '无法验证本地 Codex 调试端口，请退出本次启动的客户端。'}
& $node (Join-Path $PSScriptRoot 'load.mjs') $port
exit $LASTEXITCODE
