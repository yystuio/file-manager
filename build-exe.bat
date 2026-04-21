@echo off
chcp 65001 >nul
echo 正在安装打包依赖...
call npm install -D electron-builder
echo.
echo 正在编译并打包软件，这可能需要几分钟时间...
call npm run package
echo.
echo 打包完成！你可以在项目的 release 文件夹下找到免安装的独立运行版和安装包！
pause
