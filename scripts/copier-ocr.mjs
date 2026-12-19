// Copie dans public/ocr les fichiers de lecture de texte (Tesseract) pour qu'ils soient
// servis par l'app elle-même : la lecture des cartes marche sans internet et sans service externe.
import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const dossier = join(dirname(new URL(import.meta.url).pathname), '..', 'public', 'ocr')
mkdirSync(dossier, { recursive: true })

const tesseract = dirname(require.resolve('tesseract.js/package.json'))
const coeur = dirname(require.resolve('tesseract.js-core/package.json'))
const langue = dirname(require.resolve('@tesseract.js-data/fra/package.json'))

const fichiers = [
  [join(tesseract, 'dist', 'worker.min.js'), 'worker.min.js'],
  // Trois versions du moteur : l'app choisit la plus rapide que l'appareil sait faire tourner.
  [join(coeur, 'tesseract-core-lstm.wasm.js'), 'tesseract-core-lstm.wasm.js'],
  [join(coeur, 'tesseract-core-simd-lstm.wasm.js'), 'tesseract-core-simd-lstm.wasm.js'],
  [join(coeur, 'tesseract-core-relaxedsimd-lstm.wasm.js'), 'tesseract-core-relaxedsimd-lstm.wasm.js'],
  // Français, modèle compact (~700 Ko)
  [join(langue, '4.0.0_best_int', 'fra.traineddata.gz'), 'fra.traineddata.gz'],
]
for (const [source, nom] of fichiers) copyFileSync(source, join(dossier, nom))
console.log(`Lecture des cartes : ${fichiers.length} fichiers copiés dans public/ocr`)
