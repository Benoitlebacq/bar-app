🍺 Bar App — Application portable Windows
==========================================

LANCEMENT
---------
Double-cliquez sur LANCER.bat
L'application s'ouvre dans votre navigateur sur http://localhost:3001

PREMIER DEPLOIEMENT (sur la cle USB)
------------------------------------
1. Telecharger Node.js 20 LTS Windows Binary (.zip) depuis :
   https://nodejs.org/en/download
2. Extraire UNIQUEMENT node.exe dans le dossier : node/
3. Lancer LANCER.bat

DEVELOPPEMENT
-------------
Backend  : cd app/server  && npm run dev    (port 3001)
Frontend : cd app/client  && npm run dev    (port 5173, proxy vers 3001)

BUILD PRODUCTION
----------------
cd app/client && npm run build
cd app/server && npm run build

DONNEES
-------
La base SQLite est creee automatiquement dans app/data/bar.db
au premier lancement. Pour sauvegarder : copier ce fichier.

ANTIVIRUS
---------
Si Windows Defender bloque node.exe, autoriser l'executable
dans les exceptions de l'antivirus.
