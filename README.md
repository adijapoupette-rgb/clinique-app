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
