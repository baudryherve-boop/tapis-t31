# Coach tapis T31

Application web (PWA) d'entraînement pour le tapis Merach T31 : plan progressif adaptatif, séance guidée avec pilotage Bluetooth FTMS (vitesse et pente), annonces vocales, alertes de zone cardio, journal des séances et du poids, analyse de progression.

- Ouvrir dans **Chrome sur Android** à l'adresse GitHub Pages, puis « Ajouter à l'écran d'accueil ».
- Données stockées sur l'appareil (localStorage), export JSON/CSV dans Réglages.
- Aucun build : fichiers statiques (`index.html`, `app.js`, `style.css`, `sw.js`).

## Version d'essai « Balades 3D » (branche `balades-3d`)

- Écran Séance, carte « Balades 3D » : Paris, New York et Zermatt. La vue (dossier `balades/`, moteur commun avec la page « Balades du monde ») est affichée dans une iframe et suit la distance et la vitesse du tapis, envoyées chaque seconde par `walkSend`.
- `ESSAI = true` (début de `app.js`) : données sous le préfixe `coachT31essai.`, copie des profils au premier lancement, synchro Drive coupée. Le cache de `sw.js` a aussi son propre nom. À remettre à l'état normal avant toute fusion dans `main`.
- Données des balades : © contributeurs OpenStreetMap (ODbL), Overture Maps, IGN, USGS, Copernicus ; matières Poly Haven et ambientCG (CC0) ; three.js (MIT, `balades/three-LICENSE.txt`).
