# Liste des tâches

Abdel, pour lancer une tâche, écris simplement à Claude Code :
**« Fais la tâche N de TACHES.md »** (remplace N par le numéro).

Une tâche à la fois. Quand elle est finie, Claude Code ouvre une pull request ; tu la fusionnes, puis tu passes à la suivante.

## Étape 0 — Préparer le projet

- [x] **0.1** Écrire `CLAUDE.md` et cette liste de tâches.
- [ ] **0.2** Créer le squelette de l'app (Vite + React + TypeScript), une page d'accueil « Clinique — Accueil » en français, et les commandes `npm run dev`, `npm run build`, `npm test`.
- [ ] **0.3** Mettre l'app en ligne gratuitement sur GitHub Pages (déploiement automatique à chaque fusion). Donner à Abdel le lien à envoyer à sa partenaire.
- [ ] **0.4** Rendre l'app installable et utilisable hors ligne (PWA : icône, écran plein, fonctionne sans internet après la première ouverture).

## Étape 1 — Accueil des patients et file d'attente (MVP 1)

- [ ] **1.1** Base de données locale (PouchDB) avec des données fictives de test. Bouton caché « Réinitialiser les données de test ».
- [ ] **1.2** Choix de l'utilisateur au démarrage (« Je suis : Accueil / Médecin / Propriétaire »), sans mot de passe pour l'instant.
- [ ] **1.3** Rechercher un patient par **téléphone** ou par nom. Si trouvé : ouvrir son dossier. Sinon : bouton « Nouveau patient ».
- [ ] **1.4** Fiche nouveau patient : nom, prénoms, sexe, date de naissance (ou âge), téléphone, commune/quartier, personne à prévenir. Création du **numéro de dossier** clinique (ex. `CL-2026-000123`).
- [ ] **1.5** Les 3 cas d'admission : **carte d'assurance** (assureur, n° de carte, taux), **pièce d'identité** (type et n°), **sans document**. Liste d'assureurs modifiable.
- [ ] **1.6** Photo de la carte ou de la pièce avec l'appareil photo du téléphone, rangée dans le dossier.
- [ ] **1.7** Motif de la visite : symptômes (boutons rapides + texte libre), depuis quand.
- [ ] **1.8** Constantes : température, tension, pouls, poids, taille, saturation. Alerte couleur si une valeur est anormale.
- [ ] **1.9** Envoyer le patient dans la **file d'attente** d'un médecin, avec priorité (normale / urgente).
- [ ] **1.10** Écran **Médecin** : la file d'attente en direct, avec motif et constantes. Boutons « Appeler » et « Terminé ».
- [ ] **1.11** Test complet avec la partenaire : elle fait 5 admissions fictives sur son téléphone et note ce qui gêne. Claude Code corrige.

## Étape 2 — Caisse

- [ ] **2.1** Liste des prestations et des prix (consultation, analyses, soins…), modifiable par le propriétaire.
- [ ] **2.2** Paiement de la consultation juste après l'admission : calcul part patient / part assureur avec le taux.
- [ ] **2.3** Modes de paiement : espèces, Orange Money, MTN MoMo, Wave, Moov, carte. Reçu imprimable / partage WhatsApp.
- [ ] **2.4** Règle « payer avant » : une prestation ne peut pas être lancée sans paiement.
- [ ] **2.5** Clôture de caisse de fin de journée : montant attendu, montant compté, écart.
- [ ] **2.6** Tableau du **propriétaire** : recettes du jour par mode de paiement, par prestation, par caissier, parts assureurs en attente.

## Étape 3 — Plusieurs appareils

- [ ] **3.1** Synchronisation entre appareils sur le Wi-Fi de la clinique.
- [ ] **3.2** Sauvegarde et synchronisation dans le cloud quand internet est disponible.
- [ ] **3.3** Comptes utilisateurs avec code PIN et rôles.

## Plus tard (à détailler)

- Consultation médicale et ordonnance (impression / WhatsApp).
- Laboratoire, hospitalisation, bordereaux mensuels pour les assureurs.
- IA : lecture automatique de la carte (photo), dictée pour le médecin.
