import { Loader2, ScanLine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { analyserCarte, nombreChamps, type LectureCarte } from '../lectureCarte'
import { lireTexte, preparerLecture } from '../ocr'
import { reduirePhoto } from '../utils/photo'

/**
 * Bouton « Lire la carte » : on prend la carte en photo, l'app lit le texte imprimé
 * (sans internet) et pré-remplit le formulaire. L'accueil vérifie avant d'enregistrer.
 */
export function LecteurCarte({ assureurs, quoi, lu }: { assureurs: string[]; quoi: 'assurance' | 'piece'; lu: (lecture: LectureCarte, photo: string) => number }) {
  const entree = useRef<HTMLInputElement>(null)
  const [etat, setEtat] = useState<{ type: 'pret' } | { type: 'lecture'; pct: number } | { type: 'fini'; message: string; ok: boolean }>({ type: 'pret' })

  useEffect(() => preparerLecture(), [])

  async function lire(fichier: File | undefined) {
    if (!fichier) return
    setEtat({ type: 'lecture', pct: 0 })
    try {
      const [lignes, photo] = await Promise.all([lireTexte(fichier, (pct) => setEtat({ type: 'lecture', pct })), reduirePhoto(fichier)])
      const lecture = analyserCarte(lignes, assureurs)
      const remplis = nombreChamps(lecture) > 0 ? lu(lecture, photo) : 0
      if (remplis > 0) setEtat({ type: 'fini', ok: true, message: `${remplis} champ${remplis > 1 ? 's' : ''} rempli${remplis > 1 ? 's' : ''}. Vérifie ceux en jaune, et bien ceux en orange.` })
      else if (nombreChamps(lecture) > 0) setEtat({ type: 'fini', ok: true, message: 'Les champs étaient déjà remplis : rien n\'a été changé. Compare avec la carte.' })
      else setEtat({ type: 'fini', ok: false, message: 'Je n\'ai pas réussi à lire la carte. Reprends la photo bien à plat, de près, sans reflet, ou remplis à la main.' })
    } catch {
      setEtat({ type: 'fini', ok: false, message: 'La lecture n\'a pas marché. La première fois, il faut internet pour préparer la lecture. Remplis à la main ou réessaie.' })
    } finally {
      if (entree.current) entree.current.value = ''
    }
  }

  return (
    <div className="lecteur-carte">
      <button type="button" className="bouton bouton-primaire bouton-lire-carte" disabled={etat.type === 'lecture'} onClick={() => entree.current?.click()}>
        {etat.type === 'lecture' ? <Loader2 size={22} className="tourne" /> : <ScanLine size={22} />}
        {etat.type === 'lecture' ? `Lecture de la carte… ${etat.pct} %` : quoi === 'assurance' ? 'Lire la carte d\'assurance (photo)' : 'Lire la pièce d\'identité (photo)'}
      </button>
      <span className="champ-aide">Carte bien à plat, de près, sans reflet. L'app remplit les champs, tu vérifies.</span>
      {etat.type === 'fini' && (
        <p className={etat.ok ? 'message-lecture' : 'message-lecture message-lecture-echec'} role="status">
          {etat.message}
        </p>
      )}
      <input ref={entree} type="file" accept="image/*" capture="environment" hidden aria-label="Photo de la carte à lire" onChange={(e) => lire(e.target.files?.[0])} />
    </div>
  )
}
