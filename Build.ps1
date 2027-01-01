param([switch]$QA,[string]$OutDir="$PSScriptRoot\bin")
$ErrorActionPreference='Stop'
$compiler="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
if (!(Test-Path -LiteralPath $compiler)) { throw "Requires a 64-bit Windows .NET Framework installation." }
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$OutDir=(Resolve-Path -LiteralPath $OutDir).Path
Push-Location -LiteralPath $PSScriptRoot
try {
    $out=if ($QA) {"$OutDir\MiniOS-Test.exe"} else {"$OutDir\MiniOS.exe"}
    $opts=@('/nologo','/target:winexe','/platform:x64','/optimize+','/codepage:65001','/win32manifest:app.manifest','/win32icon:MiniOS.ico',"/out:$out",'/r:System.Web.Extensions.dll')
    foreach ($name in 'Microsoft.Web.WebView2.Core.dll','Microsoft.Web.WebView2.WinForms.dll') {
        $opts+="/r:lib\$name"
        $opts+="/resource:lib\$name,$name"
    }
    $opts+='/resource:lib\WebView2Loader.dll,WebView2Loader.dll'
    foreach ($name in 'index.html','style.css','icons.js','desktop.js','apps.js','browser.js','lake.png','WebView2-LICENSE.txt','WebView2-NOTICE.txt') {
        $opts+="/resource:$name,$name"
    }
    if ($QA) { $opts+='/define:QA' }
    & $compiler @opts Program.cs Desktop.cs WebPages.cs Checks.cs
    if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
    Get-Item -LiteralPath $out
} finally { Pop-Location }

