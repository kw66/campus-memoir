@echo off
setlocal
chcp 65001 >nul
title 校园回忆录
pushd "%~dp0" || exit /b 1
where.exe node.exe >nul 2>nul
if errorlevel 1 (
  echo 请先安装 Node.js，再双击启动校园回忆录。
  pause
  popd
  exit /b 1
)
node.exe tools\preview.cjs --open
if errorlevel 1 pause
popd
endlocal
