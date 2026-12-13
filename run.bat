@echo off
title VocalSearch Agent - Windows AI Workspace Launcher
cls
echo ============================================================
echo   VOCAL SEARCH AGENT - Windows AI Workspace Launcher
echo   All permissions pre-configured: Mic, Clipboard, Hotkeys
echo ============================================================
echo.

:: Ensure we are working from the project root directory
cd /d "%~dp0"

:: 1. Check if Node.js is installed
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [WARNING] Node.js is not found on your system!
    echo [INFO] Downloading Node.js LTS Installer for Windows...
    
    powershell -Command "Invoke-WebRequest -Uri 'https://nodejs.org/dist/v20.12.2/node-v20.12.2-x64.msi' -OutFile 'node_installer.msi'"
    
    if exist node_installer.msi (
        echo [INFO] Installing Node.js... Please accept any Windows prompt.
        msiexec /i node_installer.msi /passive
        del node_installer.msi
        
        echo [SUCCESS] Node.js has been installed!
        echo ============================================================
        echo [IMPORTANT] Please close this window and double-click again.
        echo ============================================================
        pause
        exit /b
    ) else (
        echo [ERROR] Could not automatically download Node.js.
        echo Please download and install Node.js manually from: https://nodejs.org/
        pause
        exit /b
    )
)

:: 2. Pre-configure environment file
if not exist ".env" (
    if exist ".env.example" (
        copy .env.example .env >nul
        echo [INFO] Initialized local .env configuration from template.
    ) else (
        echo PORT=3000 > .env
        echo [INFO] Generated default .env file.
    )
)

:: 3. Auto-install dependencies if node_modules is missing or incomplete
if not exist "node_modules\" (
    echo [INFO] First time setup detected!
    echo [INFO] Installing required project dependencies via npm...
    echo [INFO] This usually takes about 60-90 seconds on first run.
    call npm install
    if %errorlevel% neq 0 (
        echo [ERROR] npm install encountered an issue. Retrying with --force...
        call npm install --force
    )
)

echo.
echo ============================================================
echo   Launching Native AI Workspace...
echo   URL: http://localhost:3000
echo ============================================================
echo [TIP] Keep this console window open while using the application.
echo.

:: 4. Auto-launch the web app in the default browser after server initializes
start "" /b cmd /c "timeout /t 3 /nobreak >nul && start http://localhost:3000"

:: 5. Execute electron:dev script (which runs the full-stack server and AI services)
call npm run electron:dev

:: Fallback if electron:dev was interrupted
if %errorlevel% neq 0 (
    echo [INFO] Attempting fallback launch with npm run dev...
    call npm run dev
)

pause
