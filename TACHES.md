# Liste des tâches

Abdel, pour lancer une tâche, écris simplement à Claude Code :
**« Fais la tâche N de TACHES.md »** (remplace N par le numéro).

Une tâche à la fois. Quand elle est finie, Claude Code ouvre une pull request ; tu la fusionnes, puis tu passes à la suivante.

L'apparence suit les maquettes de `docs/maquettes/`.

## Étape 0 — Préparer le projet

- [x] **0.1** Écrire `CLAUDE.md` et cette liste de tâches.
- [x] **0.1b** Ajouter les maquettes (accueil + médecin) et mettre à jour les règles.
- [x] **0.2** Créer le squelette de l'app (Vite + React + TypeScript) avec le cadre des maquettes : menu bleu à gauche, barre du haut (date, heure, cloche, utilisateur), pages vides pour chaque entrée du menu. Commandes `npm run dev`, `npm run build`, `npm test`.
- [x] **0.3** Mettre l'app en ligne gratuitement sur GitHub Pages (déploiement automatique à chaque fusion). Donner à Abdel le lien à envoyer à sa partenaire.
- [x] **0.4** Rendre l'app installable et utilisable hors ligne (PWA : icône, écran plein, fonctionne sans internet après la première ouverture).

## Étape 1 — Accueil, file d'attente et espace médecin (MVP 1)

- [x] **1.1** Base de données locale (PouchDB) avec des données fictives : patients, médecins, services, rendez-vous. Bouton caché « Réinitialiser les données de test ».
- [x] **1.2** Choix de l'utilisateur au démarrage (« Je suis : Accueil / Médecin / Administrateur ») et **droits par rôle** : chaque rôle ne voit que son menu et ses écrans.
- [x] **1.3** **Rechercher un patient** par téléphone, nom ou n° de dossier. Avertir si un patient semblable existe déjà (anti-doublon).
- [x] **1.4** **Nouveau patient** : nom, prénoms, sexe, date de naissance (ou âge), téléphone, profession, commune/quartier, personne à prévenir. Numéro de dossier `MED-000001`.
- [x] **1.5** Les 3 cas d'admission : **carte d'assurance** (assureur, n° de carte, taux), **pièce d'identité** (type et n°), **sans document**. Liste d'assureurs modifiable.
- [x] **1.6** Photo du patient et de la carte ou de la pièce avec l'appareil photo, rangées dans le dossier.
- [x] **1.7** **Patient sans rendez-vous** : enregistrer l'arrivée, le motif, les symptômes, le service et le médecin → le patient entre dans la file d'attente.
- [x] **1.8** Constantes : température, tension, fréquence cardiaque, poids, taille, IMC calculé. Alerte rouge si une valeur est anormale.
- [x] **1.9** **Tableau de bord de l'accueil** (maquette `accueil.png`) : les 4 grandes cartes d'action, compteurs du jour (arrivées, avec RDV, sans RDV), file d'attente avec filtre par service et statut (en attente / en consultation / terminé), raccourcis.
- [x] **1.10** **Espace médecin** (maquette `medecin.png`) : sa file d'attente, bouton « Appeler », fiche du patient avec motif, constantes et symptômes.
- [x] **1.11** **Consultation** : observations, diagnostic, examens demandés (cases à cocher), traitement et recommandations, bouton « Clôturer la consultation ».
- [x] **1.12** **Ordonnance** : imprimer ou partager par WhatsApp.
- [x] **1.13** Onglets du dossier : Antécédents, Examens, Ordonnances, Suivi (historique des visites).
- [ ] **1.14** Test complet avec la partenaire : 5 patients fictifs, de l'accueil à la fin de la consultation. Elle note ce qui gêne ; Claude Code corrige.

## Étape 2 — Rendez-vous et notifications

- [x] **2.1** Horaires de travail de chaque médecin (jours, heures, durée d'un RDV).
- [x] **2.2** **Programmer un rendez-vous** : choisir service, médecin, puis un créneau libre.
- [x] **2.3** **Agenda du jour** du médecin et liste « Rendez-vous à venir » à l'accueil (confirmé / à venir / annulé).
- [x] **2.4** **Patient avec rendez-vous** : confirmer son arrivée en un clic → il entre dans la file d'attente.
- [x] **2.5** Le médecin fixe le **prochain rendez-vous** depuis la consultation (« Planifier un RDV »).
- [x] **2.6** **Notifications** internes : cloche avec compteur, liste « Notifications récentes » (RDV annulé, résultat d'examen disponible, agenda modifié, message d'un médecin).

## Étape 3 — Caisse et facturation

- [x] **3.1** Liste des prestations et des prix (consultation, analyses, soins…), modifiable par l'administrateur.
- [x] **3.2** Paiement de la consultation juste après l'admission : calcul part patient / part assureur avec le taux.
- [x] **3.3** Modes de paiement : espèces, Orange Money, MTN MoMo, Wave, Moov, carte. Reçu imprimable / partage WhatsApp.
- [x] **3.4** Règle « payer avant » : une prestation ne peut pas être lancée sans paiement.
- [x] **3.5** Droits de facturation par agent (qui peut encaisser, annuler, faire une remise).
- [x] **3.6** Clôture de caisse de fin de journée : montant attendu, montant compté, écart.
- [x] **3.7** **Rapports de l'administrateur** : recettes du jour par mode de paiement, par prestation, par caissier, parts assureurs en attente.

## Étape 4 — Plusieurs appareils

- [x] **4.1** Synchronisation entre appareils sur le Wi-Fi de la clinique (indispensable pour que la file d'attente de l'accueil arrive chez le médecin). Guide : `docs/relais-wifi.md`.
- [x] **4.2** Sauvegarde et synchronisation dans le cloud quand internet est disponible. Fait : sauvegarde par fichier + réglage « Copie en ligne » prêt. Reste : choisir le service en ligne (décision d'Abdel).
- [x] **4.3** Comptes utilisateurs avec code PIN, remplaçant le simple choix de rôle.
- [x] **4.4** Code personnel (décision d'Abdel du 20/12/2026) : l'administrateur donne un code provisoire, la personne choisit le sien à la première connexion ; code oublié = réinitialisation par l'administrateur, sans jamais voir l'ancien ; « Changer mon code » pour tous. Appareil sans compte : création du compte administrateur ou ajout des comptes d'essai.
- [x] **4.5** Installation vide (décision d'Abdel du 20/12/2026) : « Tout effacer » dans Paramètres → aucun compte, aucun médecin, aucun service. Seul l'écran Administrateur crée le premier compte ; l'administrateur ajoute ensuite les services, les médecins (avec leur compte) et les autres comptes. « Propriétaire » est renommé « Administrateur ».
- [x] **4.6** Droits « qui fait quoi » (décision d'Abdel du 20/12/2026) : seul l'accueil crée/modifie/admet un patient et prend les RDV ; le médecin consulte, fixe le prochain RDV en consultation et peut annuler ses RDV ; l'administrateur ne voit plus patients ni file (gestion seulement). Services à cocher dans une liste toute prête ; nom, prénoms et téléphone obligatoires pour un compte ; code provisoire obligatoire pour un médecin ; carte « Tarifs » expliquée.
- [x] **4.7** Après la connexion, chacun arrive sur sa page d'accueil ; plus de photos du patient ni de la carte dans l'enregistrement (la photo sert seulement à « Lire la carte », sans être gardée) ; liste des assurances courantes en Côte d'Ivoire + « Autre assurance » gardée pour la suite.
- [x] **4.8** Relais simple (accord d'Abdel du 21/12/2026) : programme Windows « MEDIGEST Relais » à double-cliquer (installe et règle CouchDB tout seul), écran du relais avec QR code + adresse et code de 8 caractères pour les PC sans caméra, « Relier cet appareil au relais » dès l'écran de démarrage, relais retrouvé automatiquement sur le Wi-Fi s'il change d'adresse.
- [x] **4.9** Plusieurs postes d'accueil en même temps (demande d'Abdel du 21/12/2026) : numéros de dossier et de reçu uniques entre appareils (carnets de 20 numéros réservés sur le relais), même dossier modifié sur deux postes sans rien perdre, notification « enregistré deux fois ? » après la synchro.
- [x] **4.10** Réunir deux dossiers du même patient (accord d'Abdel du 21/12/2026) : bouton « Réunir avec un autre dossier » sur la fiche (accueil), ou depuis la notification « enregistré deux fois ». Visites, RDV, actes et paiements passent dans le dossier gardé ; l'ancien numéro se retrouve par la recherche.

## « Venu pour » à l'arrivée (demande d'Abdel du 23/12/2026)

- [x] **V.1** À l'arrivée d'un patient, la liste « Venu pour » (Analyse, Radio, Soins infirmiers, Contrôle, Consultation) remplace le motif de visite ; chaque choix ouvre sa page. Analyse, radio et soins : choisir les prestations → caisse → labo ou infirmier, sans payer de consultation.
- [x] **V.2** Bouton « Retour » bien visible en haut de chaque page (sauf l'accueil), avec confirmation si une saisie n'est pas enregistrée.

## Rôles « need to know » (décision d'Abdel du 19/12/2026)

- [x] **R.1** Cinq rôles : Accueil (coordination, sans médical), Médecin, Laboratoire, Infirmier, Administrateur (gestion, sans médical). Un compte peut avoir plusieurs rôles.
- [x] **R.2** Espace Laboratoire : examens payés à faire, saisie des résultats, notification au médecin (et « résultat prêt » à l'accueil, sans le contenu).
- [x] **R.3** Espace Infirmier : constantes à prendre et soins payés à faire.
- [x] **R.4** L'accueil voit l'étape de chaque patient dans la file (examens à payer, au labo, résultats prêts, soins à faire).

## Lecture des cartes (demande d'Abdel du 19/12/2026)

- [x] **L.1** Lire une carte d'assurance ou une pièce d'identité (texte imprimé, sans puce) en la prenant en photo, sans internet. L'app pré-remplit le formulaire (nom, prénoms, sexe, naissance, assureur, n° de carte, taux) ; les champs lus sont surlignés et l'accueil vérifie avant d'enregistrer.
- [ ] **L.2** Améliorer la lecture avec des photos des vraies cartes les plus fréquentes (données masquées).

## Aides intelligentes sans internet (accord d'Abdel du 19/12/2026)

- [x] **IA.1** Doublons : retrouver un patient même si son nom est écrit autrement (« Kwasi Aïa » = « KOUASSI Aya »), dans la recherche et à la création.
- [x] **IA.2** Contrôle de l'ordonnance : allergie notée dans les antécédents, médicament en double, associations à risque, dose trop forte (enfant : selon le poids), âge, grossesse. Aide seulement, le médecin décide.
- [x] **IA.3** Tri à l'accueil : badge « URGENT » / « Prioritaire » selon constantes, symptômes et motif ; ces patients passent en tête de la file ; le médecin est prévenu d'un cas urgent.
- [ ] **IA.4** Faire relire par un médecin de la clinique la liste des médicaments, les doses maximales (`src/medicaments.ts`) et les règles de tri (`src/triage.ts`).
- [ ] **IA.5** Dictée vocale pour le médecin (en ligne, service payant à choisir).

## Sécurité (revue rapide du 20/12/2026)

- [x] Limiter les essais de code PIN (5 codes faux → attente de 1 minute, puis plus longue).
- [x] Déconnexion après 15 minutes aussi quand le téléphone ou la tablette sort de veille.

À faire **avant d'utiliser de vrais patients** (à décider avec Abdel) :

- [ ] Démarrer la clinique sur un appareil vide (« Tout effacer ») : les comptes d'essai (code 1234) ne doivent jamais exister à côté des vrais comptes, ni partir vers le relais.
- [ ] Sauvegarde protégée par un mot de passe (aujourd'hui, le fichier se lit en clair, avec tous les patients).
- [ ] Relais Wi-Fi : Wi-Fi réservé au personnel (pas celui des patients), mot de passe long pour `medigest`, et connexion chiffrée (https) si possible.
- [ ] Données de l'appareil chiffrées, ou au minimum : appareils avec code de verrouillage, comptes Windows personnels, pas de PC partagé avec d'autres usages.
- [ ] Revue de sécurité complète.

## Plus tard (à détailler)

- Rappel de RDV par SMS (service payant, à choisir).
- Laboratoire et radiologie (résultats dans le dossier), hospitalisation, bordereaux mensuels pour les assureurs.
