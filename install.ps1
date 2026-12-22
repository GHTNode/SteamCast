# Steam Player Trends installer for Windows. Run in PowerShell:
#   irm https://raw.githubusercontent.com/GHTNode/SteamPlayerTrends/main/install.ps1 | iex
$ErrorActionPreference = "Stop"
$dir = Join-Path $HOME "SteamPlayerTrends"

# Updating replaces the folder, so stop if it is a git clone or something this installer didn't make.
if (Test-Path $dir) {
  $pkg = Join-Path $dir "package.json"
  $ours = (Test-Path $pkg) -and (Select-String -Path $pkg -Pattern '"name": "steam-player-trends"' -SimpleMatch -Quiet)
  if (-not $ours -or (Test-Path (Join-Path $dir ".git"))) {
    throw "$dir already exists and wasn't made by this installer. Move or rename it, then run this again."
  }
}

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

Write-Host "Downloading Steam Player Trends to $dir ..."
$zip = Join-Path $env:TEMP "SteamPlayerTrends.zip"
$tmp = Join-Path $env:TEMP "SteamPlayerTrends-extract"
Invoke-WebRequest "https://github.com/GHTNode/SteamPlayerTrends/archive/refs/heads/main.zip" -OutFile $zip -UseBasicParsing
if (Test-Path $tmp) { Remove-Item $tmp -Recurse -Force }
Expand-Archive $zip $tmp
if (Test-Path $dir) { Remove-Item $dir -Recurse -Force }
Move-Item (Join-Path $tmp "SteamPlayerTrends-main") $dir
Remove-Item $zip, $tmp -Recurse -Force

Set-Location $dir
Write-Host "Installing dependencies..."
# npm.cmd: plain npm picks npm.ps1, which default Windows settings block.
npm.cmd ci --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw "npm ci failed." }

Write-Host ""
Write-Host "Loading Steam Player Trends into Raycast. Make sure Raycast is running."
Write-Host "Once 'Steam Player Trends' shows up in Raycast, press Ctrl+C here. The extension stays installed."
Write-Host ""
npm.cmd run dev
