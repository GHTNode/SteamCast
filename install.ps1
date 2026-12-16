# SteamCast installer for Windows. Run in PowerShell:
#   irm https://raw.githubusercontent.com/GHTNode/SteamCast/main/install.ps1 | iex
$ErrorActionPreference = "Stop"
$dir = Join-Path $HOME "SteamCast"

function Test-Node {
  if (-not (Get-Command node -ErrorAction SilentlyContinue)) { return $false }
  $v = [version]((node --version).TrimStart("v"))
  return $v -ge [version]"22.22.2"
}

if (-not (Test-Node)) {
  Write-Host "Node.js 22.22.2 or newer is needed. Installing Node.js LTS with winget..."
  winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
  # winget doesn't update this session's PATH
  $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User")
  if (-not (Test-Node)) { throw "Node.js install failed. Install it from https://nodejs.org and run this again." }
}

Write-Host "Downloading SteamCast to $dir ..."
$zip = Join-Path $env:TEMP "SteamCast.zip"
$tmp = Join-Path $env:TEMP "SteamCast-extract"
Invoke-WebRequest "https://github.com/GHTNode/SteamCast/archive/refs/heads/main.zip" -OutFile $zip -UseBasicParsing
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Expand-Archive $zip $tmp
if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
Move-Item (Join-Path $tmp "SteamCast-main") $dir
Remove-Item $zip, $tmp -Recurse -Force

Set-Location $dir
Write-Host "Installing dependencies..."
npm ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw "npm ci failed." }

Write-Host ""
Write-Host "Loading SteamCast into Raycast. Make sure Raycast is running."
Write-Host "Once 'Steam Player Count' shows up in Raycast, press Ctrl+C here. The extension stays installed."
Write-Host ""
npm run dev
