@echo off
REM ============================================================
REM  MAIKA Rutas del Alma - arranque local
REM  Backend (3001) en ventana minimizada + front vite (5173)
REM  en esta ventana. concurrently mataba a vite en Windows,
REM  por eso cada servidor va en su propia consola.
REM ============================================================
cd /d "%~dp0"
title MAIKA local - front (no cerrar mientras trabajes)

echo Cerrando instancias anteriores...
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":5173" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001" ^| findstr "LISTENING"') do taskkill /F /PID %%a >nul 2>&1
timeout /t 1 /nobreak >nul

echo Arrancando backend (3001) en segundo plano...
start "MAIKA-backend" /min cmd /c "cd /d %~dp0 && npm run backend:dev"

echo Arrancando front (5173)...
start "" /min cmd /c "timeout /t 7 /nobreak >nul && start "" http://127.0.0.1:5173"
npm run dev
