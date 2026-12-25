@echo off
setlocal

REM ===========================================================================
REM BiteDash Deploy Script (Windows)
REM Deploys webapp/ into Apache Tomcat 10.1 webapps\OnlineFoodOrderingSystem
REM ===========================================================================

set "PROJECT_ROOT=%~dp0.."
set "TOMCAT_HOME=C:\Program Files\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57"
set "TARGET=%TOMCAT_HOME%\webapps\OnlineFoodOrderingSystem"

call "%~dp0build.bat"
if not "%ERRORLEVEL%"=="0" exit /b %ERRORLEVEL%

echo Deploying to "%TARGET%"...
if exist "%TARGET%" rmdir /S /Q "%TARGET%"
mkdir "%TARGET%"
xcopy "%PROJECT_ROOT%\webapp\*" "%TARGET%\" /E /I /Y /Q >nul

echo [SUCCESS] Deployed! Start Tomcat and visit:
echo   http://localhost:8080/OnlineFoodOrderingSystem/
endlocal
