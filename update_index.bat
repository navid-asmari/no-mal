@echo off
rem Double-click to rebuild artists\index.json
where py >nul 2>nul && (py -3 "%~dp0update_index.py") || (python "%~dp0update_index.py")
pause
