@echo off
chcp 65001 >nul
REM MEDIGEST : prépare CouchDB sur le PC relais de la clinique.
REM A lancer une seule fois, par clic droit puis "Exécuter en tant qu'administrateur".
setlocal
set COUCH=http://127.0.0.1:5984

echo.
echo === Préparation du relais MEDIGEST ===
echo.
set /p ADMINPW=Mot de passe administrateur de CouchDB (choisi à l'installation) : 
set /p MEDPW=Nouveau mot de passe pour l'utilisateur "medigest" : 

echo.
echo 1/5 Accès depuis le Wi-Fi...
curl -s -X PUT "%COUCH%/_node/_local/_config/chttpd/bind_address" -u admin:%ADMINPW% -d "\"0.0.0.0\"" || goto erreur

echo 2/5 Autoriser l'application MEDIGEST (CORS)...
curl -s -X PUT "%COUCH%/_node/_local/_config/chttpd/enable_cors" -u admin:%ADMINPW% -d "\"true\"" >nul
curl -s -X PUT "%COUCH%/_node/_local/_config/cors/origins" -u admin:%ADMINPW% -d "\"https://adijapoupette-rgb.github.io, http://localhost:5173\"" >nul
curl -s -X PUT "%COUCH%/_node/_local/_config/cors/credentials" -u admin:%ADMINPW% -d "\"true\"" >nul
curl -s -X PUT "%COUCH%/_node/_local/_config/cors/methods" -u admin:%ADMINPW% -d "\"GET, PUT, POST, HEAD, DELETE\"" >nul
curl -s -X PUT "%COUCH%/_node/_local/_config/cors/headers" -u admin:%ADMINPW% -d "\"accept, authorization, content-type, origin, referer\"" >nul

echo 3/5 Création de la base "medigest" et de l'utilisateur "medigest"...
curl -s -X PUT "%COUCH%/medigest" -u admin:%ADMINPW% >nul
curl -s -X PUT "%COUCH%/_users/org.couchdb.user:medigest" -u admin:%ADMINPW% -H "Content-Type: application/json" -d "{\"name\":\"medigest\",\"password\":\"%MEDPW%\",\"roles\":[],\"type\":\"user\"}" >nul
curl -s -X PUT "%COUCH%/medigest/_security" -u admin:%ADMINPW% -H "Content-Type: application/json" -d "{\"admins\":{\"names\":[],\"roles\":[]},\"members\":{\"names\":[\"medigest\"],\"roles\":[]}}" >nul

echo 4/5 Ouverture du pare-feu Windows (port 5984)...
netsh advfirewall firewall add rule name="MEDIGEST relais" dir=in action=allow protocol=TCP localport=5984 >nul

echo 5/5 Redémarrage de CouchDB...
net stop "Apache CouchDB" >nul 2>&1
net start "Apache CouchDB" >nul 2>&1

echo.
echo === C'est prêt ! ===
echo Adresse du relais à taper sur les appareils (Paramètres, Synchronisation) :
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /c:"IPv4"') do for /f "tokens=*" %%b in ("%%a") do echo    http://%%b:5984/medigest
echo Utilisateur : medigest
echo.
pause
exit /b 0

:erreur
echo.
echo Erreur : CouchDB ne répond pas ou le mot de passe administrateur est faux.
pause
exit /b 1
