@echo off
title Building VocalSearch Windows App...
echo ====================================================
echo  Building VocalSearch Agent - Windows PC Installer
echo  (All permissions pre-configured: Mic, Clipboard, Hotkeys)
echo ====================================================
echo.
echo [1/3] Checking dependencies...
call npm install
echo.
echo [2/3] Building React application assets...
call npm run build
echo.
echo [3/3] Generating Windows Installer and Portable EXE...
call npx electron-builder --win --x64
echo.
echo ====================================================
echo  SUCCESS! Windows executable generated in:
echo  - dist-electron\VocalSearch Agent Setup 1.0.0.exe (Installer)
echo  - dist-electron\VocalSearch Agent 1.0.0.exe (Portable)
echo ====================================================
pause
