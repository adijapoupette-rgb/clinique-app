import { KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { choisirSonCode } from '../comptes'
import { enregistrer, obtenir, preparerBase } from '../db/base'
import type { Compte } from '../db/types'

const champCode = (v: string) => v.replace(/\D/g, '').slice(0, 6)

/**
 * Choisir son propre code PIN. Deux usages :
 * - première connexion avec un code provisoire (ancien déjà vérifié → passé en « ancien ») ;
 * - « Changer mon code » (on redemande le code actuel).
 */
export function FormulaireNouveauCode({ compteId, ancien, fini, clair = false }: { compteId: string; ancien?: string; fini: (c: Compte) => void; clair?: boolean }) {
  const [actuel, setActuel] = useState(ancien ?? '')
  const [nouveau, setNouveau] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState('')
  const classeTexte = clair ? 'texte-blanc' : ''

  async function valider(e: FormEvent) {
    e.preventDefault()
    try {
      const db = await preparerBase()
      const c = await obtenir<Compte>(db, compteId)
      if (!c) throw new Error('Compte introuvable.')
      const maj = await choisirSonCode(c, actuel, nouveau, confirmation)
      await enregistrer(db, maj)
      fini(maj)
    } catch (err) {
      setErreur((err as Error).message)
      setNouveau('')
      setConfirmation('')
    }
  }

  return (
    <form className="formulaire-code" onSubmit={valider}>
      {ancien === undefined && (
        <label className={classeTexte}>Ton code actuel
          <input className="champ-pin" type="password" inputMode="numeric" autoComplete="off" value={actuel} onChange={(e) => { setActuel(champCode(e.target.value)); setErreur('') }} autoFocus aria-label="Code actuel" />
        </label>
      )}
      <label className={classeTexte}>Ton nouveau code (4 à 6 chiffres)
        <input className="champ-pin" type="password" inputMode="numeric" autoComplete="off" value={nouveau} onChange={(e) => { setNouveau(champCode(e.target.value)); setErreur('') }} autoFocus={ancien !== undefined} aria-label="Nouveau code" />
      </label>
      <label className={classeTexte}>Tape-le une deuxième fois
        <input className="champ-pin" type="password" inputMode="numeric" autoComplete="off" value={confirmation} onChange={(e) => { setConfirmation(champCode(e.target.value)); setErreur('') }} aria-label="Confirmer le nouveau code" />
      </label>
      {erreur && <p className="erreur-pin" role="alert">{erreur}</p>}
      <button type="submit" className="bouton bouton-primaire gros" disabled={nouveau.length < 4 || confirmation.length < 4 || actuel.length < 4}>
        <KeyRound size={20} /> Enregistrer mon code
      </button>
    </form>
  )
}
