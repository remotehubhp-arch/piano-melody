@echo off
title Piano Melody - PushGit (hocpiano.ungdung.cloud)
cd /d "%~dp0"
if exist PushGit_Cloudflare.py (
    python PushGit_Cloudflare.py
) else if exist PushGit.py (
    python PushGit.py
) else (
    echo Khong tim thay file PushGit script!
    pause
)
