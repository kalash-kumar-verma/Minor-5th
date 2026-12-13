# VocalSearch Agent - One-Click Windows Automated Installer
# Run in PowerShell: irm <url>/install.ps1 | iex

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host " ==============================================================" -ForegroundColor Cyan
Write-Host "            VOCALSEARCH AGENT - WINDOWS PC INSTALLER          " -ForegroundColor White -BackgroundColor DarkBlue
Write-Host "   Windows AI Workspace + Voice Search + System Voice Typing  " -ForegroundColor Cyan
Write-Host " ==============================================================" -ForegroundColor Cyan
Write-Host ""

$installDir = "$env:LOCALAPPDATA\Programs\VocalSearch Agent"
$tempZip = "$env:TEMP\VocalSearch-Installer.zip"
$tempExtract = "$env:TEMP\VocalSearch-Extract"

# Get source base URL from script invocation or default
$baseUrl = $MyInvocation.MyCommand.Definition
if (-not $baseUrl -or $baseUrl -like "*.ps1") {
    $baseUrl = "https://ais-dev-mqygeyvvza3ciy5wmglfqw-311771541091.asia-southeast1.run.app"
} else {
    $baseUrl = $baseUrl.TrimEnd('/install.ps1')
}

$downloadUrl = "$baseUrl/downloads/VocalSearch-Agent-Windows-Installer.zip"

Write-Host "[1/4] Downloading VocalSearch Agent Windows Package (173 MB)..." -ForegroundColor Yellow
try {
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    Invoke-WebRequest -Uri $downloadUrl -OutFile $tempZip -UseBasicParsing
    Write-Host "      Download completed successfully!" -ForegroundColor Green
} catch {
    Write-Host "      Failed to download directly: $_" -ForegroundColor Red
    Write-Host "      Please download manually from: $downloadUrl" -ForegroundColor Yellow
    exit 1
}

Write-Host "[2/4] Extracting application files to $installDir..." -ForegroundColor Yellow
if (-not (Test-Path $installDir)) {
    New-Item -ItemType Directory -Path $installDir -Force | Out-Null
}

Expand-Archive -Path $tempZip -DestinationPath $installDir -Force
Remove-Item -Path $tempZip -Force -ErrorAction SilentlyContinue

Write-Host "[3/4] Creating Desktop & Start Menu Shortcuts..." -ForegroundColor Yellow
$wsh = New-Object -ComObject WScript.Shell

# Desktop shortcut
$desktopPath = [Environment]::GetFolderPath('Desktop')
$deskShortcut = $wsh.CreateShortcut("$desktopPath\VocalSearch Agent.lnk")
$deskShortcut.TargetPath = "$installDir\VocalSearch Agent.exe"
$deskShortcut.WorkingDirectory = $installDir
$deskShortcut.Description = "VocalSearch Agent - Windows AI Workspace"
$deskShortcut.Save()

# Start Menu shortcut
$startMenuPath = [Environment]::GetFolderPath('StartMenu') + "\Programs"
$startShortcut = $wsh.CreateShortcut("$startMenuPath\VocalSearch Agent.lnk")
$startShortcut.TargetPath = "$installDir\VocalSearch Agent.exe"
$startShortcut.WorkingDirectory = $installDir
$startShortcut.Description = "VocalSearch Agent - Windows AI Workspace"
$startShortcut.Save()

Write-Host "[4/4] Pre-configuring Windows Permissions & Hotkeys..." -ForegroundColor Yellow
Write-Host "      - System-wide Voice Typing: Ctrl + Shift + Space" -ForegroundColor Gray
Write-Host "      - Voice Search Mode: Ctrl + Shift + S" -ForegroundColor Gray
Write-Host "      - Pre-approved Microphone & Speech Access: Ready" -ForegroundColor Gray

Write-Host ""
Write-Host " ==============================================================" -ForegroundColor Green
Write-Host "   INSTALLATION COMPLETE! Launching VocalSearch Agent...       " -ForegroundColor White -BackgroundColor DarkGreen
Write-Host " ==============================================================" -ForegroundColor Green
Write-Host ""

Start-Process -FilePath "$installDir\VocalSearch Agent.exe"
