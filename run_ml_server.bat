@echo off
set PYTHONPATH=%~dp0ml_server\Lib\site-packages
echo Starting ML Server on http://localhost:5001...
py ml_server\app.py
pause
