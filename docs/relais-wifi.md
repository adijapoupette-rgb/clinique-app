# Relais Wi-Fi : partager les données entre les appareils de la clinique

Sans relais, chaque appareil (PC de l'accueil, tablette du médecin…) garde **ses propres données**.
Avec le relais, ils voient tous les mêmes patients, la même file d'attente et la même caisse.

Le relais n'est **pas un serveur à acheter** : c'est un PC déjà présent à la clinique (celui de l'accueil, par exemple),
sur lequel on installe un logiciel **gratuit**, CouchDB. Il doit rester allumé pendant les heures d'ouverture.
Si le relais est éteint ou si le Wi-Fi tombe, chacun continue à travailler normalement ; tout se remet d'accord
dès que le relais revient.

## Ce qu'il faut

- Un PC Windows 10 ou 11, branché au Wi-Fi (ou au routeur) de la clinique.
- Les appareils (téléphones, tablettes, PC) sur **le même Wi-Fi**.
- **Google Chrome** sur chaque appareil (la première fois, Chrome demande l'autorisation d'accéder au réseau local : répondre « Autoriser »).

## 1. Installer CouchDB sur le PC relais (environ 10 minutes)

1. Télécharger l'installateur Windows de CouchDB : https://neighbourhood.ie/couchdb-support/download-binaries
   (lien donné par la documentation officielle : https://docs.couchdb.org/en/stable/install/windows.html).
2. Lancer l'installateur et garder les choix proposés. Quand il le demande :
   - choisir **« Single Node »** ;
   - nom d'administrateur : `admin` ;
   - mot de passe : en choisir un solide et **le noter** (on en a besoin à l'étape 2).
3. À la fin, CouchDB démarre tout seul, et redémarre aussi à chaque allumage du PC.

## 2. Préparer le relais (2 minutes)

1. Copier le fichier [`relais/preparer-relais.bat`](relais/preparer-relais.bat) sur le PC relais.
2. Clic droit dessus → **« Exécuter en tant qu'administrateur »**.
3. Taper le mot de passe administrateur noté à l'étape 1, puis un mot de passe pour l'utilisateur `medigest`
   (c'est celui que l'on tapera sur les appareils).
4. À la fin, le script affiche **l'adresse du relais**, par exemple `http://192.168.1.10:5984/medigest`. La noter.

Conseil : dans le routeur, donner au PC relais une **adresse fixe** (« réservation DHCP »), sinon l'adresse peut changer
après une coupure de courant.

## 3. Relier les appareils

Sur le **premier appareil** (celui qui a les bonnes données, par exemple le PC de l'accueil) :

1. Se connecter en **Administrateur** → **Paramètres** → carte « Synchronisation entre appareils ».
2. Adresse : celle notée à l'étape 2. Utilisateur : `medigest`. Mot de passe : celui choisi à l'étape 2.
3. Cliquer **« Premier appareil : envoyer mes données »**.

Sur **chaque autre appareil** :

1. Même chose, mais cliquer **« Autre appareil : rejoindre »** puis **« Confirmer : rejoindre »**.
   Les données de cet appareil sont remplacées par celles du relais.

En haut de l'écran, un petit voyant indique l'état : **À jour** (vert), **Synchronisation…** (orange),
**Relais injoignable** (rouge).

## Et si deux appareils travaillent sans relais en même temps ?

Tout est gardé. Si deux nouveaux patients ont reçu le même numéro de dossier, le second reçoit automatiquement
un nouveau numéro et l'accueil reçoit une notification. Si le même créneau de rendez-vous a été pris deux fois,
l'accueil reçoit une notification pour reprogrammer.

## Sauvegarde

Le relais garde une copie de toutes les données, mais ce n'est pas une sauvegarde hors de la clinique.
Chaque soir : **Paramètres → Sauvegarde → Télécharger une sauvegarde**, puis ranger le fichier sur une clé USB
ou dans Google Drive.
