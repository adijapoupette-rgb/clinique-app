// Transforme la photo d'une carte en texte, directement sur l'appareil (sans internet).
// Moteur : Tesseract (gratuit). Ses fichiers sont servis par l'app elle-même (dossier ocr/).
import type { Worker } from 'tesseract.js'
import type { LigneLue } from './lectureCarte'

const DOSSIER = `${import.meta.env.BASE_URL}ocr`

let moteur: Promise<Worker> | null = null
let suivi: ((pourcentage: number) => void) | null = null

/** Démarre le moteur une seule fois (le premier démarrage télécharge ~4 Mo, ensuite gardés sur l'appareil). */
function demarrer(): Promise<Worker> {
  if (!moteur) {
    moteur = import('tesseract.js')
      .then(({ createWorker, OEM }) =>
        createWorker('fra', OEM.LSTM_ONLY, {
          workerPath: `${DOSSIER}/worker.min.js`,
          corePath: DOSSIER,
          langPath: DOSSIER,
          gzip: true,
          workerBlobURL: false,
          logger: (m) => {
            if (m.status === 'recognizing text' && suivi) suivi(Math.round(m.progress * 100))
          },
        }),
      )
      .catch((e) => {
        moteur = null // on pourra réessayer
        throw e
      })
  }
  return moteur
}

/** À appeler quand on ouvre le formulaire : prépare le moteur pendant que l'accueil remplit le reste. */
export function preparerLecture(): void {
  if (typeof navigator !== 'undefined' && navigator.onLine === false && !moteur) return
  demarrer().catch(() => {})
}

/** Agrandit et passe en gris la photo : la lecture est plus fiable. */
async function preparerImage(fichier: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(fichier)
  const cote = Math.max(bitmap.width, bitmap.height)
  const echelle = cote > 2400 ? 2400 / cote : cote < 1400 ? 1400 / cote : 1
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * echelle)
  canvas.height = Math.round(bitmap.height * echelle)
  const ctx = canvas.getContext('2d')!
  ctx.filter = 'grayscale(1) contrast(1.4)'
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas
}

/** Lit le texte de la photo, ligne par ligne, avec la confiance de chaque ligne. */
export async function lireTexte(fichier: Blob, progression?: (pourcentage: number) => void): Promise<LigneLue[]> {
  const [worker, image] = await Promise.all([demarrer(), preparerImage(fichier)])
  suivi = progression ?? null
  try {
    const { data } = await worker.recognize(image, {}, { text: true, blocks: true })
    const lignes: LigneLue[] = []
    for (const bloc of data.blocks ?? []) {
      for (const paragraphe of bloc.paragraphs) {
        for (const ligne of paragraphe.lines) lignes.push({ texte: ligne.text.trim(), confiance: ligne.confidence })
      }
    }
    if (lignes.length === 0) return data.text.split('\n').map((t) => ({ texte: t.trim(), confiance: data.confidence }))
    return lignes
  } finally {
    suivi = null
  }
}
