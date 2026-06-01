@echo off
setlocal EnableExtensions

REM ============================================================
REM  clean-pnpm launcher (Windows, standalone binary)
REM  Put this .bat next to clean-pnpm-windows-x64.exe and
REM  double-click it. It self-elevates to Administrator (UAC),
REM  then runs the binary which asks for the folder to scan.
REM ============================================================

set "EXE=clean-pnpm-windows-x64.exe"

REM --- self-elevate to Administrator via UAC ---
net session >nul 2>&1
if %errorlevel% neq 0 (
    echo Requesting administrator privileges...
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

cd /d "%~dp0"
title clean-pnpm

if not exist "%EXE%" (
    echo.
    echo Error: %EXE% was not found next to this launcher.
    echo Download it from the GitHub Releases page and place it here.
    echo.
    pause
    exit /b 1
)

"%~dp0%EXE%"

echo.
echo Done. Press any key to close this window.
pause >nul
endlocal
exit /b 0
