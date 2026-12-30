@echo off
setlocal
where python >nul 2>&1
if errorlevel 1 (
    py -3 -u "%~dp0..\src\lan_server.py"
) else (
    python -u "%~dp0..\src\lan_server.py"
)
if errorlevel 1 pause
