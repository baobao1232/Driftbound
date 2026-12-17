@echo off
title Driftbound - Local Preview
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  echo Starting Driftbound at http://localhost:8080
  start "" http://localhost:8080
  npx --yes http-server -p 8080 -c-1
) else (
  echo Node.js was not found.
  echo Install Node.js LTS, then run this file again.
  pause
)