@echo off
title Starting VocalSearch Agent...
cd /d "%~dp0"

:: Check if the compiled EXE exists in dist-electron\win-unpacked
if exist "dist-electron\win-unpacked\VocalSearch Agent.exe" (
    echo Starting VocalSearch Agent...
    start "" "dist-electron\win-unpacked\VocalSearch Agent.exe"
    exit
)

:: If not yet compiled, launch via Electron
echo Starting VocalSearch Agent...
call npm run electron:dev
