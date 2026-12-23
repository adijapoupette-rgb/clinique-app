# Relais Wi-Fi : partager les données entre les appareils de la clinique

Sans relais, chaque appareil (PC de l'accueil, tablette du médecin…) garde **ses propres données**.
Avec le relais, ils voient tous les mêmes patients, la même file d'attente et la même caisse.

Le relais n'est **pas un serveur à acheter** : c'est un PC déjà présent à la clinique (celui de l'accueil, par exemple),
sur lequel on installe le programme gratuit « MEDIGEST Relais » (il contient CouchDB). Il doit rester allumé pendant les heures d'ouverture.
Si le relais est éteint ou si le Wi-Fi tombe, chacun continue à travailler normalement ; tout se remet d'accord
dès que le relais revient.

## Ce qu'il faut

- Un PC Windows 10 ou 11, branché au Wi-Fi (ou à la box) de la clinique. Celui de l'accueil peut faire l'affaire.
- Internet sur ce PC **pendant l'installation seulement** (téléchargement de CouchDB, environ 100 Mo).
- Les appareils (téléphones, tablettes, PC) sur **le même Wi-Fi**, avec **Google Chrome**.

## 1. Installer le relais (une seule fois, environ 10 minutes)

1. Sur le PC relais, ouvrir MEDIGEST → **Paramètres** → « Synchronisation entre appareils » →
   **Programme « MEDIGEST Relais » (Windows)**. (Lien direct :
   https://adijapoupette-rgb.github.io/clinique-app/relais/MEDIGEST-Relais-Installation.exe)
2. Double-cliquer sur le fichier téléchargé.
   - Chrome peut demander de « Conserver » le fichier, puis Windows peut afficher « Windows a protégé votre ordinateur » :
     cliquer **« Informations complémentaires »** puis **« Exécuter quand même »**. C'est normal : le programme n'est pas
     encore « signé » (un certificat payant, à prévoir avant la vente).
   - Windows demande « Voulez-vous autoriser cette application à apporter des modifications ? » : répondre **Oui**.
3. Cliquer **Suivant**, attendre (le programme télécharge, installe et règle CouchDB tout seul), puis **Terminer**.
4. Le navigateur s'ouvre sur l'écran du relais : un **QR code**, l'**adresse** du relais (ex. `192.168.1.10`)
   et un **code** de 8 caractères (ex. `K7MP-Q4XZ`). Pour le revoir plus tard : icône **« MEDIGEST Relais »** sur le Bureau.

Le relais redémarre tout seul à chaque allumage du PC. Il faut juste que le PC reste allumé pendant les heures d'ouverture.

## 2. Relier chaque appareil (30 secondes par appareil)

1. Connecter l'appareil au Wi-Fi de la clinique, ouvrir MEDIGEST dans Chrome.
2. Sur l'écran « Je suis : », toucher **« Relier cet appareil au relais de la clinique »**
   (ou, pour l'administrateur : Paramètres → « Relier cet appareil au relais »).
3. Toucher **« Scanner le QR code du relais »** et viser l'écran du PC relais.
   Sans caméra : taper l'adresse et le code affichés sous le QR code.
   (On peut aussi viser le QR code avec l'appareil photo du téléphone : le lien ouvre MEDIGEST.)
4. La première fois, Chrome demande l'accès au réseau local : répondre **« Autoriser »**.
5. L'app choisit toute seule :
   - **premier appareil** (relais encore vide) : « Envoyer les données de cet appareil » ;
   - **appareils suivants** : « Recevoir les données de la clinique » (les données d'essai de l'appareil sont effacées).

En haut de l'écran, un petit voyant indique l'état : **À jour** (vert), **Synchronisation…** (orange),
**Relais injoignable** (rouge).

## Si l'adresse du relais change

Après une coupure de courant, la box peut donner une autre adresse au PC relais (ex. `192.168.1.10` devient `192.168.1.14`).
Les appareils le **cherchent tout seuls** sur le Wi-Fi au bout d'une minute et reprennent la synchronisation.
Si ça ne marche pas : rescanner le QR code (icône « MEDIGEST Relais » sur le Bureau du PC relais). Les données de l'appareil sont gardées.

Conseil pour éviter ça : dans la box, donner au PC relais une **adresse fixe** (« réservation DHCP »).

## Méthode manuelle (si le programme d'installation ne marche pas)

1. Installer CouchDB depuis https://couchdb.apache.org (Windows), choisir « Single Node », administrateur `admin`, noter le mot de passe.
2. Copier [`relais/preparer-relais.bat`](relais/preparer-relais.bat) sur le PC, clic droit → « Exécuter en tant qu'administrateur ».
3. Sur chaque appareil : Paramètres → « Réglage manuel (avancé) », adresse `http://<adresse du PC>:5984/medigest`, utilisateur `medigest`.

## Et si plusieurs postes d'accueil travaillent en même temps ?

Aucun problème, même à 5 postes :

- **Numéros de dossier et de reçu** : chaque appareil réserve à l'avance, sur le relais, un « carnet » de 20 numéros
  (le relais ne donne jamais le même carnet à deux appareils). Chaque poste pioche dans son carnet, même si le Wi-Fi
  est coupé : deux patients ne peuvent pas recevoir le même numéro. Les numéros ne se suivent donc pas toujours
  d'un poste à l'autre (ex. MED-000021 à l'accueil 1, MED-000041 à l'accueil 2) : c'est normal.
- **Même patient enregistré sur deux postes** : à l'enregistrement, l'app montre les patients qui ressemblent.
  Si deux postes l'ont créé au même moment, l'accueil reçoit après la synchro une notification
  « Ce patient a peut-être été enregistré deux fois » avec les deux dossiers à vérifier. Si c'est bien la même personne, le bouton « Réunir les deux dossiers »
  met toutes ses visites, rendez-vous et paiements dans un seul dossier.
- **Même dossier modifié sur deux postes** : les changements des deux sont gardés (ex. téléphone corrigé
  à l'accueil 1 et quartier corrigé à l'accueil 2). Si la même information a été changée des deux côtés,
  une seule valeur est gardée et l'accueil reçoit une notification pour vérifier avec le patient.
- **Cas rare** (appareil jamais relié au relais) : si deux patients ont reçu le même numéro, le second reçoit
  automatiquement un nouveau numéro et l'accueil reçoit une notification. Si le même créneau de rendez-vous
  a été pris deux fois, l'accueil reçoit une notification pour reprogrammer.

## Sauvegarde

Le relais garde une copie de toutes les données, mais ce n'est pas une sauvegarde hors de la clinique.
Chaque soir : **Paramètres → Sauvegarde → Télécharger une sauvegarde**, puis ranger le fichier sur une clé USB
ou dans Google Drive.
