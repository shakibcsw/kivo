<#
.SYNOPSIS
    Automated Android setup & build helper for Windows.
.DESCRIPTION
    Runs the native Windows MAX_PATH patches and verifies ADB connection.
.PARAMETER Clean
    Cleans all .cxx native cache directories before patching.
.PARAMETER Device
    Optional device address, e.g. 192.168.0.101:33233
.EXAMPLE
    .\scripts\setup-android.ps1
    .\scripts\setup-android.ps1 -Clean
    .\scripts\setup-android.ps1 -Device 192.168.0.101:33233
#>
param(
    [switch]$Clean,
    [string]$Device
)

$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$RootDir = Split-Path -Parent $ScriptDir

Write-Host "========================================" -ForegroundColor Cyan
Write-Host " Android Windows Setup & Patch Helper" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan

# 1. Connect ADB device if specified
if ($Device) {
    Write-Host "`n[*] Connecting to ADB device: $Device..." -ForegroundColor Yellow
    adb connect $Device
}

# 2. Check connected devices
Write-Host "`n[*] Checking connected ADB devices:" -ForegroundColor Yellow
adb devices

# 3. Reverse Metro port 8081
try {
    adb reverse tcp:8081 tcp:8081 2>$null
    Write-Host "[+] Port reverse configured: adb reverse tcp:8081 tcp:8081" -ForegroundColor Green
} catch {
    Write-Host "[!] Note: No active device found for adb reverse (connect device first)." -ForegroundColor Gray
}

# 4. Run Node patch script
Write-Host "`n[*] Running Windows MAX_PATH CMake patcher..." -ForegroundColor Yellow
$cleanArg = if ($Clean) { "--clean" } else { "" }
node "$ScriptDir\patch-windows-cmake.mjs" $cleanArg

Write-Host "[+] Setup completed successfully!" -ForegroundColor Green
Write-Host "You can now run:" -ForegroundColor White
Write-Host "  pnpm --filter mobile android" -ForegroundColor Cyan
Write-Host "  or cd apps/mobile && npm run android`n" -ForegroundColor Cyan
