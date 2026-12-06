@echo off
rem Brings GitHub's copy of the code up to date with this folder. GitHub's history is kept: its commits are
rem merged in normally, so changes made on GitHub (merged pull requests) are kept too. A conflict stops it.
setlocal
cd /d "%~dp0"
set "LOG=%~dp0sync-log.txt"
echo PoE Helper GitHub sync %DATE% %TIME% > "%LOG%"
for /f "delims=" %%b in ('git rev-parse --abbrev-ref HEAD') do set "BR=%%b"
echo branch %BR% >> "%LOG%"
git rm --cached -q release-log.txt sync-log.txt >nul 2>&1
git add -A >> "%LOG%" 2>&1
git commit -m "PoE Helper: local changes" >> "%LOG%" 2>&1
git pull --no-rebase --no-edit origin main >> "%LOG%" 2>&1
echo merge exit %ERRORLEVEL% >> "%LOG%"
if errorlevel 1 goto conflict
git push origin HEAD:main >> "%LOG%" 2>&1
echo push exit %ERRORLEVEL% >> "%LOG%"
git branch --set-upstream-to=origin/main >> "%LOG%" 2>&1
git log --oneline -3 >> "%LOG%" 2>&1
goto end
:conflict
git merge --abort >> "%LOG%" 2>&1
echo This folder and GitHub changed the same lines. Nothing was pushed. Ask Claude to merge them.
:end
echo DONE >> "%LOG%"
echo Done. You can close this window.
pause
