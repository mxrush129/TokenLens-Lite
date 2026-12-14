@echo off
chcp 65001 >nul
title TokenLens Lite
echo 本次启动将在 127.0.0.1 开放随机调试端口，直到完全退出 Codex。
echo 本机其他程序可能通过该端口读取和控制页面。仅在可信电脑上使用。
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0start.ps1"
if errorlevel 1 pause
