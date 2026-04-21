@echo off
chcp 65001 >nul
echo 正在安装依赖...
call npm install
echo.
echo 安装完成，正在启动...
call npm run dev
pause
