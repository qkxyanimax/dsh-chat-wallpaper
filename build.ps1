# Build, verify and prepare the client bundle.
# Usage: powershell -ExecutionPolicy Bypass -File build.ps1 [-Placeholder]
param(
  [switch]$Placeholder,
  [string]$Image = '',
  [int]$Width = 2730,
  [double]$Blur = 1
)

$ErrorActionPreference = 'Stop'
$root = if ($PSScriptRoot) { $PSScriptRoot } else { Split-Path -Parent $MyInvocation.MyCommand.Path }
$python = 'python'
$node = 'node'
$bundle = Join-Path $root 'client.js'

if ($Placeholder -or -not $Image) {
  & $python (Join-Path $root 'make_client.py') --placeholder
} else {
  & $python (Join-Path $root 'make_client.py') $Image --width $Width --blur $Blur
}
if ($LASTEXITCODE -ne 0) { throw 'make_client.py failed' }

& $node --check $bundle
if ($LASTEXITCODE -ne 0) { throw 'syntax check failed' }

& $node (Join-Path $root '_strict.cjs') $bundle
if ($LASTEXITCODE -ne 0) { throw 'strict-mode parse failed' }

& $node (Join-Path $root '_smoke.cjs') $bundle
if ($LASTEXITCODE -ne 0) { throw 'load smoke test failed' }

Write-Host 'build ok'
