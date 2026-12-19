# CLAUDE.md — Application de gestion de clinique

Ce fichier explique le projet à Claude Code. Lis-le en entier avant chaque tâche.

## Qui travaille sur ce projet

- **Abdel** pilote le projet. Il ne sait pas programmer : il donne les tâches une par une (voir `TACHES.md`) et Claude Code écrit tout le code.
  - Réponds-lui en **français simple**, en le **tutoyant**, sans jargon technique.
  - Après chaque tâche, explique en 3 à 5 lignes ce qui a changé et comment le voir/tester.
- **La partenaire d'Abdel** travaille dans une clinique privée à Abidjan. Elle connaît le métier et teste l'app sur son téléphone via un lien. Elle ne lit pas de code.

## Le produit

Une application de gestion pour **cliniques privées de 10 à 50 lits à Abidjan** (Côte d'Ivoire), à vendre ensuite à d'autres cliniques en Afrique (abonnement).

Clinique pilote : environ **100 patients par jour**. Une seule personne à l'accueil fait tout : admission, caisse et prise des constantes. Aujourd'hui le médecin reçoit les constantes sur papier.

### Règles métier fixes (ne pas changer sans accord d'Abdel)

- **Pas de CMU.** La CMU ne concerne que le public. Pas de champ CMU, pas de lecteur de carte.
- **Numéro de dossier propre à la clinique** (ex. `CL-2026-000123`). Le **téléphone** est la clé de recherche principale.
- **Assurances privées** (Allianz, NSIA, MUGEFCI, …) : on saisit l'assureur, le n° de carte et le **taux de prise en charge**. Le taux est souvent sur la carte ; sinon l'accueil le vérifie sur le site de l'assureur et le saisit à la main.
- Trois cas d'admission : **carte d'assurance**, **pièce d'identité**, **sans document**.
- **Paiement** : la consultation est payée juste après l'admission. Chaque autre prestation (analyse, soin…) est payée **avant** d'être faite. Part patient / part assureur calculées avec le taux.
- Le **propriétaire** voit les recettes du jour **dans l'app** : par mode de paiement, par prestation, par caissier, clôture de caisse avec écart, parts assureurs en attente.
- **Pas de pharmacie** : les ordonnances sont imprimées ou envoyées par WhatsApp.
- **Pas de serveur dans la clinique.**

## Choix techniques

- **PWA** (application web installable) qui marche **hors ligne**. Elle tourne sur téléphone Android, tablette et PC.
- **Vite + React + TypeScript**.
- **Base de données locale dans chaque appareil** : PouchDB (stockage IndexedDB). Choisie parce que la synchronisation avec CouchDB est intégrée (synchro Wi-Fi puis cloud plus tard).
- Synchro entre appareils et cloud : **plus tard** (voir `TACHES.md`). Pour l'instant, tout est local.
- **Interface 100 % en français.** Montants en **FCFA** (entiers, sans décimales). Dates au format `jj/mm/aaaa`. Téléphones ivoiriens à 10 chiffres (`07 07 12 34 56`).
- Écrans pensés pour **un téléphone d'abord** : gros boutons, peu de saisie, utilisable d'une main.
- **Hébergement de test gratuit** : GitHub Pages, déployé automatiquement par GitHub Actions à chaque fusion dans `main`.
- Pas de dépendance payante. Pas de service externe obligatoire.

## Règles pour Claude Code

1. Fais **une seule tâche** de `TACHES.md` à la fois. Ne commence pas la suivante sans qu'Abdel le demande.
2. Quand une tâche est finie, coche-la dans `TACHES.md` (`[x]`).
3. Travaille sur une branche et ouvre une **pull request** ; Abdel la fusionne lui-même.
4. Garde le code simple et lisible. Pas de sur-ingénierie.
5. Ajoute des tests pour les calculs (montants, taux, numéros de dossier).
6. Avant de finir : `npm run build` et `npm test` doivent passer.
7. Ne mets **jamais** de vraies données de patients dans le dépôt. Utilise des données fictives.
8. Si une règle métier n'est pas claire, **demande à Abdel** au lieu de deviner.

## Documents de référence

- Concept produit : https://claude.ai/artifact/C7FQHFzHq12PudCbVu7N8M
- Parcours du patient (FR) : https://claude.ai/artifact/FGYh6BvjKmwDBhHb1fkTMM
- Ancien prototype d'accueil (HTML seul, utilise encore la CMU : reprendre seulement les idées d'écran).
