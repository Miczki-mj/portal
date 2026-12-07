@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

echo === Projekt BB — start ===

echo [1/6] Kontrola srodowiska...
where node >nul 2>nul
if errorlevel 1 (
    echo BLAD: Node.js nie jest zainstalowany lub niedostepny w PATH.
    pause
    exit /b 1
)

echo [2/6] Sprawdzenie konfiguracji...
if not exist ".env.local" (
    echo OSTRZEZENIE: brak .env.local — tworze z .env.example.
    copy ".env.example" ".env.local" >nul
    echo UWAGA: edytuj .env.local i ustaw SESSION_SECRET (min. 32 znaki) przed dalsza praca.
)

if not exist "data\run" mkdir "data\run"

echo [3/6] Sprawdzenie bazy danych...
call npm run db:migrate
if errorlevel 1 (
    echo BLAD: migracja bazy danych nie powiodla sie.
    pause
    exit /b 1
)

echo [4/6] Proces Next.js...
set NEXTJS_PID_FILE=data\run\nextjs.pid
call :isAlive "%NEXTJS_PID_FILE%"
if "!ALIVE!"=="1" (
    echo Next.js juz dziala ^(PID !PID!^) — pomijam.
) else (
    for /f %%P in ('powershell -NoProfile -Command "(Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npm run dev' -WindowStyle Hidden -PassThru).Id"') do set PID=%%P
    echo !PID!>"%NEXTJS_PID_FILE%"
    echo Next.js uruchomiony ^(PID !PID!^).
)

echo [5/6] Worker monitoringu zrodel i agentow...
set WORKER_PID_FILE=data\run\worker.pid
call :isAlive "%WORKER_PID_FILE%"
if "!ALIVE!"=="1" (
    echo Worker juz dziala ^(PID !PID!^) — pomijam.
) else (
    for /f %%P in ('powershell -NoProfile -Command "(Start-Process -FilePath 'cmd.exe' -ArgumentList '/c','npm run worker' -WindowStyle Hidden -PassThru).Id"') do set PID=%%P
    echo !PID!>"%WORKER_PID_FILE%"
    echo Worker uruchomiony ^(PID !PID!^).
)

echo [6/6] Gotowe.
echo Portal i CMS: http://127.0.0.1:3000
echo Panel administratora: http://127.0.0.1:3000/admin
pause
exit /b 0

:isAlive
set ALIVE=0
set PID=
if not exist "%~1" goto :eof
set /p PID=<"%~1"
if "%PID%"=="" goto :eof
tasklist /FI "PID eq %PID%" /NH 2>nul | find "%PID%" >nul
if not errorlevel 1 set ALIVE=1
goto :eof
