# clinique-app (MEDIGEST)

Application de gestion pour cliniques privées à Abidjan. Voir `CLAUDE.md` et `TACHES.md`.

## Commandes

```bash
npm install      # une seule fois : installe les outils
npm run dev      # lance l'app sur l'ordinateur (http://localhost:5173)
npm run build    # prépare la version à mettre en ligne (dossier dist/)
npm test         # lance les tests
```

## Mise en ligne

À chaque fusion dans `main`, GitHub Actions lance les tests, construit l'app et la met en ligne sur GitHub Pages :
**https://adijapoupette-rgb.github.io/clinique-app/**

Réglage à faire une seule fois : *Settings → Pages → Source : GitHub Actions*.

## Installer l'app sur un téléphone ou une tablette (Android)

1. Ouvrir le lien dans **Chrome**.
2. Menu ⋮ → **Ajouter à l'écran d'accueil** (ou **Installer l'application**).
3. L'icône MEDIGEST apparaît. Après la première ouverture, l'app marche **sans internet**.

Les données restent dans l'appareil (pas encore de partage entre appareils : étape 4).
