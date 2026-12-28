@echo off
setlocal EnableExtensions DisableDelayedExpansion

REM ==========
REM CONSTANTS
REM ==========

set "NODE_MAJOR=24"
set "NODE_PACKAGE=OpenJS.NodeJS.LTS"
set "NODE_PATH_64=%ProgramFiles%\nodejs"
set "NODE_PATH_32=%ProgramFiles(x86)%\nodejs"

goto Start


REM =========
REM FUNCTIONS
REM =========

REM Checks whether the minimum Node.js version is installed
:CheckNode
where node >nul 2>&1
if errorlevel 1 exit /b 1
node -e "process.exit(parseInt(process.versions.node, 10) >= Number(process.argv[1]) ? 0 : 1)" "%~1" >nul 2>&1
exit /b %ERRORLEVEL%


REM Checks whether Windows Package Manager is available
:CheckWinget
where winget >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Windows Package Manager is not installed.
    echo [INFO] Install App Installer from the Microsoft Store.
    exit /b 1
)
exit /b 0


REM Downloads and installs Node.js using Windows Package Manager
:InstallNode
echo [INFO] Installing or updating Node.js...
winget install --id "%~1" --exact --source winget --silent --accept-package-agreements --accept-source-agreements
if not "%ERRORLEVEL%"=="0" (
    echo [ERROR] Node.js installation failed.
    exit /b 1
)
exit /b 0


REM Refreshes the Node.js executable paths
:RefreshNodePath
set "PATH=%~1;%~2;%PATH%"
exit /b 0


REM Checks dependencies and installs Node.js when required
:EnsureNode
call :CheckNode "%~1"
if not errorlevel 1 exit /b 0
echo [INFO] Node.js %~1 or newer required.
call :CheckWinget
if errorlevel 1 exit /b 1
call :InstallNode "%~2"
if errorlevel 1 exit /b 1
call :RefreshNodePath "%~3" "%~4"
call :CheckNode "%~1"
if errorlevel 1 (
    echo [ERROR] Unable to locate a compatible Node.js installation.
    echo [INFO] Restart this script and try again.
    exit /b 1
)
exit /b 0


REM Executes all automated tests
:RunTests
echo ===================================================
echo WEB FORM FILLER - AUTOMATED TESTS
echo ===================================================
echo Node.js version:
node --version
echo ===================================================
echo.
node --test
exit /b %ERRORLEVEL%


REM Displays the final test result
:DisplayResult
echo.
echo ===================================================
if "%~1"=="0" (
    echo [SUCCESS] All tests passed.
) else (
    echo [ERROR] Tests failed with exit code %~1.
)
echo ===================================================
exit /b 0


REM ====
REM MAIN
REM ====

REM Coordinates dependency installation and test execution
:Main
call :EnsureNode "%NODE_MAJOR%" "%NODE_PACKAGE%" "%NODE_PATH_64%" "%NODE_PATH_32%"
if errorlevel 1 (
    echo [ERROR] Unable to set up Node.js. Tests were not run.
    exit /b 1
)
call :RunTests
set "RESULT=%ERRORLEVEL%"
call :DisplayResult "%RESULT%"
exit /b %RESULT%


REM =====
REM START
REM =====

:Start
pushd "%~dp0" || exit /b 1
call :Main
set "RESULT=%ERRORLEVEL%"
popd
if not defined CI pause
exit /b %RESULT%