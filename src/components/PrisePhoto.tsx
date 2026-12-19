import { Camera, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { reduirePhoto } from '../utils/photo'

/** Bouton « Prendre une photo » : ouvre l'appareil photo sur téléphone/tablette, ou choisit un fichier sur PC. */
export function PrisePhoto({ libelle, photo, changer }: { libelle: string; photo?: string; changer: (p: string | undefined) => void }) {
  const entree = useRef<HTMLInputElement>(null)
  const [erreur, setErreur] = useState('')

  async function choisir(fichier: File | undefined) {
    if (!fichier) return
    try {
      setErreur('')
      changer(await reduirePhoto(fichier))
    } catch {
      setErreur('Photo illisible, réessaie.')
    }
  }

  return (
    <div className="prise-photo">
      <span className="champ-libelle">{libelle}</span>
      {photo ? (
        <div className="photo-apercu">
          <img src={photo} alt={libelle} />
          <div className="photo-boutons">
            <button type="button" className="bouton bouton-secondaire" onClick={() => entree.current?.click()}>
              <Camera size={18} /> Reprendre
            </button>
            <button type="button" className="bouton bouton-secondaire" onClick={() => changer(undefined)} aria-label={`Supprimer ${libelle}`}>
              <Trash2 size={18} />
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="bouton-photo" onClick={() => entree.current?.click()}>
          <Camera size={30} />
          Prendre une photo
        </button>
      )}
      <input ref={entree} type="file" accept="image/*" capture="environment" hidden onChange={(e) => choisir(e.target.files?.[0])} />
      {erreur && <span className="champ-message-erreur">{erreur}</span>}
    </div>
  )
}
