@echo off
setlocal EnableExtensions

REM ============================================================
REM  clean-pnpm launcher (Windows)
REM  Double-click to run. Self-elevates to Administrator (UAC),
REM  opens a terminal, then asks for the root folder to scan.
REM ============================================================

REM --- Step 1: self-elevate to Administrator via UAC ---
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting administrator privileges...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

REM --- Step 2: running elevated. Move to the script's own folder ---
cd /d "%~dp0"
title clean-pnpm

REM --- Step 3: make sure node is available ---
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo Error: Node.js was not found on PATH. Install Node.js ^>=18 and retry.
    echo.
    pause
    exit /b 1
)

REM --- Step 4: build the tool if the bundle has not been produced yet ---
if not exist "dist\clean-pnpm.mjs" (
    echo Bundle not found. Building the tool with pnpm...
    call pnpm install
    if errorlevel 1 goto buildfail
    call pnpm build
    if errorlevel 1 goto buildfail
)

echo.
echo ==================================================
echo   clean-pnpm  -  normalize Node projects to pnpm
echo ==================================================
echo.
echo Tip: type or PASTE the folder path, then press Enter.
echo      (Drag-and-drop is blocked by Windows in an
echo       elevated window, so use paste instead.)
echo.

:askRoot
set "ROOT="
set /p "ROOT=Enter the root folder to scan: "
if not defined ROOT goto askRoot
REM strip any surrounding double quotes the user may have pasted
set "ROOT=%ROOT:"=%"

echo.
node "dist\clean-pnpm.mjs" "%ROOT%"

echo.
echo Done. Press any key to close this window.
pause >nul
endlocal
exit /b 0

:buildfail
echo.
echo Build failed. See the messages above.
echo.
pause
exit /b 1
