#!/usr/bin/env pwsh
# viewsesh bootstrap script (PowerShell 7 / cross-platform parity with scripts/bootstrap.sh).
# Checks Node.js against .node-version (RFC-0008 REQ-BLD-071), then installs
# dependencies with `npm ci` and runs `npm run smoke` (REQ-BLD-072).

[CmdletBinding()]
param(
    [Alias('h')]
    [switch]$Help,

    [Parameter(ValueFromRemainingArguments = $true)]
    [string[]]$RemainingArgs
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$NodeDownloadUrl = 'https://nodejs.org/en/download'

function Get-UtcTimestamp {
    return [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ', [System.Globalization.CultureInfo]::InvariantCulture)
}

function Write-LogInfo {
    param([Parameter(Mandatory = $true)][string]$Message)
    [Console]::Out.WriteLine("$(Get-UtcTimestamp) [INFO] [bootstrap] $Message")
}

function Write-LogError {
    param([Parameter(Mandatory = $true)][string]$Message)
    [Console]::Error.WriteLine("$(Get-UtcTimestamp) [ERROR] [bootstrap] $Message")
}

function Write-Usage {
    $usage = @"
Usage: scripts/bootstrap.ps1 [--help | -Help]

Bootstraps a local viewsesh development checkout:
  1. Verifies that the installed Node.js release matches .node-version.
  2. Runs ``npm ci`` in the repository root.
  3. Runs ``npm run smoke`` in the repository root.

Official Node.js downloads: $NodeDownloadUrl

Options:
  -h, -Help, --help  Show this help message and exit 0.

Exit codes:
  0  Toolchain matched, dependencies installed, and smoke test passed.
  1  Toolchain check, dependency install, or smoke test failed.
  2  Invalid command-line argument.
"@
    [Console]::Out.WriteLine($usage)
}

$ExtraArgs = @()
if ($null -ne $RemainingArgs) {
    $ExtraArgs = @($RemainingArgs)
}

if ($Help -and $ExtraArgs.Count -eq 0) {
    Write-Usage
    exit 0
}

if ($ExtraArgs.Count -gt 0) {
    if (-not $Help -and $ExtraArgs.Count -eq 1 -and ($ExtraArgs[0] -eq '--help' -or $ExtraArgs[0] -eq '-?' -or $ExtraArgs[0] -eq '-h')) {
        Write-Usage
        exit 0
    }
    $ArgText = ($ExtraArgs -join ' ')
    Write-LogError "Unknown argument: $ArgText. Action: run scripts/bootstrap.ps1 --help (or -Help) for usage."
    exit 2
}

$RepoRoot = Split-Path -Parent $PSScriptRoot
$NodeVersionFile = Join-Path $RepoRoot '.node-version'

if (-not (Test-Path -LiteralPath $NodeVersionFile -PathType Leaf)) {
    Write-LogError "Required file .node-version not found at $NodeVersionFile. Action: run scripts/bootstrap.ps1 from a complete viewsesh repository checkout."
    exit 1
}

$VersionLines = [System.IO.File]::ReadAllLines($NodeVersionFile)
if ($VersionLines.Length -eq 0) {
    Write-LogError "File .node-version at $NodeVersionFile is empty. Action: restore .node-version from the repository and re-run scripts/bootstrap.ps1."
    exit 1
}

$RequiredNode = $VersionLines[0].Trim()
if ($RequiredNode -notmatch '^\d+\.\d+\.\d+$') {
    Write-LogError "Invalid .node-version value '$RequiredNode' in $NodeVersionFile (expected exact release X.Y.Z). Action: restore .node-version to a valid Node.js release and re-run scripts/bootstrap.ps1."
    exit 1
}

$NodeCmd = Get-Command node -ErrorAction SilentlyContinue
if ($null -eq $NodeCmd) {
    Write-LogError "Node.js is not installed or not on PATH. Required (.node-version): $RequiredNode; observed: not installed. Action: install Node.js $RequiredNode from the official Node.js download page ($NodeDownloadUrl) and re-run scripts/bootstrap.ps1."
    exit 1
}

$NodeExit = 0
$ObservedRaw = ''
try {
    $NodeOutput = & $NodeCmd.Source --version 2>&1
    $NodeExit = if ($null -eq $LASTEXITCODE) { 0 } else { $LASTEXITCODE }
    $ObservedRaw = ($NodeOutput | ForEach-Object { $_.ToString() }) -join "`n"
} catch {
    $NodeExit = if ($null -ne $LASTEXITCODE -and $LASTEXITCODE -ne 0) { $LASTEXITCODE } else { 1 }
    $ObservedRaw = $_.Exception.Message
}

if ($NodeExit -ne 0) {
    Write-LogError "Failed to determine installed Node.js version (node --version exited $NodeExit). Required (.node-version): $RequiredNode. Action: install Node.js $RequiredNode from the official Node.js download page ($NodeDownloadUrl) and re-run scripts/bootstrap.ps1."
    exit 1
}

$ObservedNode = ($ObservedRaw.Trim() -replace '^v', '')
if ($ObservedNode -ne $RequiredNode) {
    Write-LogError "Node.js version mismatch. Required (.node-version): $RequiredNode; observed: $ObservedNode. Action: install Node.js $RequiredNode from the official Node.js download page ($NodeDownloadUrl) and re-run scripts/bootstrap.ps1."
    exit 1
}

Write-LogInfo "Node.js $ObservedNode matches .node-version ($RequiredNode)."

$NpmCmd = Get-Command npm -ErrorAction SilentlyContinue
if ($null -eq $NpmCmd) {
    Write-LogError "npm is not installed or not on PATH. Required for installing dependencies with Node.js $RequiredNode. Action: install Node.js $RequiredNode (which bundles npm) from the official Node.js download page ($NodeDownloadUrl) and re-run scripts/bootstrap.ps1."
    exit 1
}

Push-Location -LiteralPath $RepoRoot
try {
    Write-LogInfo 'Installing dependencies with npm ci...'
    & $NpmCmd.Source ci
    $NpmStatus = if ($null -eq $LASTEXITCODE) { 0 } else { $LASTEXITCODE }
    if ($NpmStatus -ne 0) {
        Write-LogError "npm ci failed with exit code $NpmStatus. Action: inspect the npm output above, verify package-lock.json and network access, and re-run scripts/bootstrap.ps1."
        exit $NpmStatus
    }

    Write-LogInfo 'Running smoke test (npm run smoke)...'
    & $NpmCmd.Source run smoke
    $SmokeStatus = if ($null -eq $LASTEXITCODE) { 0 } else { $LASTEXITCODE }
    if ($SmokeStatus -ne 0) {
        Write-LogError "Smoke test (npm run smoke) failed with exit code $SmokeStatus. Action: inspect the failing test output above, fix the failure, and re-run scripts/bootstrap.ps1."
        exit $SmokeStatus
    }
} finally {
    Pop-Location
}

Write-LogInfo 'Bootstrap complete.'
exit 0
