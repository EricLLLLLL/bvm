@echo off
setlocal
set "BVM_INSTALL_SOURCE=__BVM_SOURCE__"
set "BVM_DIR=__BVM_DIR__"
"%BVM_DIR%\runtime\current\bin\bun.exe" "%BVM_DIR%\src\index.js" %*
