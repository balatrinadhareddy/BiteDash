@echo off
setlocal EnableDelayedExpansion

REM ===========================================================================
REM BiteDash Build Script (Windows)
REM Compiles all Java Servlets/DAOs/Models against Apache Tomcat 10.1
REM ===========================================================================

set "PROJECT_ROOT=%~dp0.."
set "SRC_DIR=%PROJECT_ROOT%\src"
set "CLASSES_DIR=%PROJECT_ROOT%\webapp\WEB-INF\classes"
set "LIB_DIR=%PROJECT_ROOT%\webapp\WEB-INF\lib"
set "RESOURCES_DIR=%PROJECT_ROOT%\resources"

set "TOMCAT_HOME=C:\Program Files\apache-tomcat-10.1.57-windows-x64\apache-tomcat-10.1.57"
set "SERVLET_API=%TOMCAT_HOME%\lib\servlet-api.jar"
set "MYSQL_JAR=C:\Program Files\mysql-connector-j-9.7.0\mysql-connector-j-9.7.0\mysql-connector-j-9.7.0.jar"

REM Pick a valid JDK compiler (falls back to jdk-22/jdk-25 if JAVA_HOME is stale)
set "JAVAC_BIN=javac"
if exist "%JAVA_HOME%\bin\javac.exe" (
    set "JAVAC_BIN=%JAVA_HOME%\bin\javac.exe"
) else if exist "C:\Program Files\Java\jdk-22\bin\javac.exe" (
    set "JAVAC_BIN=C:\Program Files\Java\jdk-22\bin\javac.exe"
) else if exist "C:\Program Files\Java\jdk-25\bin\javac.exe" (
    set "JAVAC_BIN=C:\Program Files\Java\jdk-25\bin\javac.exe"
)

echo Using compiler: "%JAVAC_BIN%"

if not exist "%SERVLET_API%" (
    echo [ERROR] Tomcat servlet-api.jar not found at: %SERVLET_API%
    exit /b 1
)

if not exist "%CLASSES_DIR%" mkdir "%CLASSES_DIR%"
if not exist "%LIB_DIR%" mkdir "%LIB_DIR%"

REM Copy MySQL JDBC driver into WEB-INF/lib
if exist "%MYSQL_JAR%" (
    copy /Y "%MYSQL_JAR%" "%LIB_DIR%\" >nul
    echo Copied mysql-connector-j-9.7.0.jar to WEB-INF\lib\
) else (
    echo [WARN] MySQL Connector JAR not found at %MYSQL_JAR%. Place it manually in WEB-INF\lib\.
)

REM Generate list of all Java source files (forward slashes required for javac @argfile)
set "SOURCES_FILE=%TEMP%\bitedash_sources.txt"
if exist "%SOURCES_FILE%" del "%SOURCES_FILE%"
for /R "%SRC_DIR%" %%f in (*.java) do (
    set "SRC_PATH=%%f"
    set "SRC_PATH=!SRC_PATH:\=/!"
    echo "!SRC_PATH!">>"%SOURCES_FILE%"
)

echo Compiling Java source files...
"%JAVAC_BIN%" -encoding UTF-8 --release 17 -cp "%SERVLET_API%;%LIB_DIR%\*" -d "%CLASSES_DIR%" @"%SOURCES_FILE%"
set "BUILD_ERR=%ERRORLEVEL%"
del "%SOURCES_FILE%"

if not "%BUILD_ERR%"=="0" (
    echo [ERROR] Compilation failed!
    exit /b %BUILD_ERR%
)

REM Copy db.properties to WEB-INF/classes
if exist "%RESOURCES_DIR%\db.properties" (
    copy /Y "%RESOURCES_DIR%\db.properties" "%CLASSES_DIR%\" >nul
    echo Copied db.properties to WEB-INF\classes\
)

echo [SUCCESS] Build completed cleanly into webapp\WEB-INF\classes\
endlocal
