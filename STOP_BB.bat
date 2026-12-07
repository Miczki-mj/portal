@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo === Projekt BB — stop ===

call :stopPid "data\run\nextjs.pid" "Next.js"
call :stopPid "data\run\worker.pid" "Worker"

echo Gotowe — brak procesow w tle.
pause
exit /b 0

:stopPid
set PIDFILE=%~1
set LABEL=%~2
if not exist "%PIDFILE%" (
    echo %LABEL%: brak pliku PID — nic do zatrzymania.
    goto :eof
)
set PID=
set /p PID=<"%PIDFILE%"
if not "%PID%"=="" (
    tasklist /FI "PID eq %PID%" /NH 2>nul | find "%PID%" >nul
    if not errorlevel 1 (
        taskkill /PID %PID% /T /F >nul 2>nul
        echo %LABEL%: zatrzymano ^(PID %PID%^).
    ) else (
        echo %LABEL%: proces juz nie dzialal.
    )
)
del /f /q "%PIDFILE%" >nul 2>nul
goto :eof
