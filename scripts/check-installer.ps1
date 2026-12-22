param(
  [Parameter(Mandatory)][string]$Directory,
  [Parameter(Mandatory)][string]$Version
)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$dir = (Resolve-Path -LiteralPath $Directory).Path
if ((Split-Path $dir) -ne (Join-Path $root 'desktop-build') -or
    $Version -notmatch '^\d+\.\d+\.\d+\.\d+$' -or
    !(Split-Path $dir -Leaf).StartsWith("release-v$Version-")) { throw 'Invalid release directory' }
$zip = Join-Path $root 'node_modules/electron-winstaller/vendor/7z.exe'
$nsis = Join-Path $dir 'validation/nsis'
$payload = Join-Path $dir 'validation/payload'
& $zip x -y "-o$nsis" (Join-Path $dir "MiMo-Audio-Workstation-Setup-v$Version-win64.exe") '$PLUGINSDIR/app-64.7z'
if ($LASTEXITCODE) { throw 'Cannot extract installer' }
& $zip x -y "-o$payload" (Join-Path $nsis '$PLUGINSDIR/app-64.7z')
if ($LASTEXITCODE) { throw 'Cannot extract Windows app' }
node (Join-Path $PSScriptRoot 'verify-release.mjs') $dir $Version $payload
if ($LASTEXITCODE) { throw 'Release validation failed' }
