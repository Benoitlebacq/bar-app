@echo off
TITLE Bar App
SET APP_DIR=%~dp0

:: Verifie si le port 3001 est deja utilise
netstat -an | find "3001" | find "LISTENING" >nul
IF %ERRORLEVEL%==0 (
    echo Le port 3001 est deja occupe. Ferme l'instance precedente.
    pause
    exit /b
)

:: Choisit node.exe embarque s'il est present, sinon node systeme
SET NODE_BIN="%APP_DIR%node\node.exe"
IF NOT EXIST %NODE_BIN% SET NODE_BIN=node

:: Lance le serveur Node en arriere-plan
start /B "" %NODE_BIN% "%APP_DIR%app\server\dist\index.js"

:: Attend que le serveur soit pret
timeout /t 2 /nobreak >nul

:: Ouvre le navigateur par defaut
start "" "http://localhost:3001"

echo Application lancee sur http://localhost:3001
echo Ferme cette fenetre pour arreter le serveur.
pause
