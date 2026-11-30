@echo off
setlocal
cd /d "%~dp0"
if not exist ".env" (
  echo [ERROR] .env is missing. Copy .env.example to .env and fill in your bot token.
  pause
  exit /b 1
)
if not exist ".venv\Scripts\python.exe" (
  py -3 -m venv .venv
)
call ".venv\Scripts\activate.bat"
python -m pip install --upgrade pip
pip install -r requirements.txt
python bot.py
pause
