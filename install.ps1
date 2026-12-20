# Katachi installer wrapper for Windows PowerShell.
# Local:  powershell -ExecutionPolicy Bypass -File .\install.ps1 --all
# Remote: $env:KATACHI_GIT_URL='<repo-url>'; irm <raw-url>/install.ps1 | iex
param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$CliArgs
)

$ErrorActionPreference = 'Stop'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error 'katachi install: Node.js 20+ is required.'
  exit 1
}

if ($PSScriptRoot) {
  $localInstaller = Join-Path $PSScriptRoot 'scripts\install.mjs'
  if (Test-Path $localInstaller) {
    & node $localInstaller @CliArgs
    exit $LASTEXITCODE
  }
}

if ($env:KATACHI_GIT_URL) {
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Error 'katachi install: git is required for remote install.'
    exit 1
  }
  $tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("katachi-install-" + [guid]::NewGuid().ToString('N'))
  try {
    & git clone --depth 1 $env:KATACHI_GIT_URL (Join-Path $tmp 'repo') | Out-Null
    if ($LASTEXITCODE -ne 0) {
      Write-Error "katachi install: failed to clone $($env:KATACHI_GIT_URL)"
      exit 1
    }
    # Remote clone is temporary: install a self-contained copy.
    & node (Join-Path $tmp 'repo\scripts\install.mjs') @CliArgs --copy
    exit $LASTEXITCODE
  } finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
  }
}

Write-Error 'katachi install: run from a Katachi checkout, or set KATACHI_GIT_URL when piping over the web.'
exit 1
