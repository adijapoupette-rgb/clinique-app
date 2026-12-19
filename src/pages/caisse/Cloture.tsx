import { Calculator, Save } from 'lucide-react'
import { useState } from 'react'
import { enregistrerCloture } from '../../actionsCaisse'
import { attenduCaisse, fcfa, MODES } from '../../caisse'
import { Carte, Chargement, Champ } from '../../components/ui'
import { dateISO } from '../../db/donneesTest'
import { useListe } from '../../db/hooks'
import type { Cloture as TypeCloture, Paiement } from '../../db/types'
import { aRole } from '../../roles'
import { useUtilisateur } from '../../utilisateur'
import { heure } from '../../utils/dates'

/** Tâche 3.6 : clôture de caisse — attendu, compté, écart. */
export function Cloture() {
  const paiements = useListe<Paiement>('paiement')
  const clotures = useListe<TypeCloture>('cloture')
  const { utilisateur } = useUtilisateur()
  const jour = dateISO(new Date())
  const [caissierChoisi, setCaissier] = useState('')
  const [compteTexte, setCompte] = useState('')
  const [commentaire, setCommentaire] = useState('')
  const [message, setMessage] = useState('')

  if (paiements === null || clotures === null) return <Chargement />
  const caissiers = [...new Set(paiements.filter((p) => p.date === jour).map((p) => p.caissier))]
  const proprietaire = aRole(utilisateur, 'proprietaire')
  const caissier = proprietaire ? caissierChoisi || caissiers[0] || utilisateur!.nom : utilisateur!.nom
  const attendu = attenduCaisse(paiements, jour, caissier)
  const compte = compteTexte.trim() === '' ? undefined : Math.round(Number(compteTexte.replace(/\s/g, '')))
  const ecart = compte === undefined || !Number.isFinite(compte) ? undefined : compte - attendu.especes

  async function sauver() {
    if (ecart === undefined || compte === undefined) return setMessage('Saisis le montant compté.')
    if (ecart !== 0 && !commentaire.trim()) return setMessage('Il y a un écart : explique-le en commentaire.')
    await enregistrerCloture({ date: jour, caissier, parMode: attendu.parMode, attenduEspeces: attendu.especes, compteEspeces: compte, ecart, commentaire: commentaire.trim() })
    setCompte('')
    setCommentaire('')
    setMessage('Clôture enregistrée.')
  }

  const duJour = clotures.filter((c) => c.date === jour).sort((a, b) => b.creeLe.localeCompare(a.creeLe))

  return (
    <div className="pile">
      <Carte titre="Clôture de caisse" icone={Calculator}>
        {proprietaire && caissiers.length > 0 && (
          <Champ libelle="Caissier">
            <select value={caissier} onChange={(e) => setCaissier(e.target.value)}>
              {[...new Set([...caissiers, caissier])].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Champ>
        )}
        <table className="tableau">
          <thead><tr><th>Mode</th><th>Attendu aujourd'hui ({caissier})</th></tr></thead>
          <tbody>
            {MODES.map((m) => <tr key={m.mode}><td>{m.libelle}</td><td>{fcfa(attendu.parMode[m.mode])}</td></tr>)}
            <tr><th>Total</th><th>{fcfa(attendu.total)}</th></tr>
          </tbody>
        </table>
        <div className="grille-2 cloture-saisie">
          <Champ libelle="Espèces comptées dans la caisse (FCFA)">
            <input inputMode="numeric" value={compteTexte} onChange={(e) => { setCompte(e.target.value); setMessage('') }} aria-label="Espèces comptées" />
          </Champ>
          <div className={`monnaie ${ecart === undefined ? '' : ecart === 0 ? 'ecart-ok' : 'ecart-ko'}`}>
            Écart (compté − attendu {fcfa(attendu.especes)})
            <strong>{ecart === undefined ? '—' : `${ecart > 0 ? '+' : ''}${fcfa(ecart)}`}</strong>
          </div>
        </div>
        <Champ libelle="Commentaire">
          <input value={commentaire} onChange={(e) => setCommentaire(e.target.value)} placeholder="Obligatoire s'il y a un écart" />
        </Champ>
        {message && <p className={message.startsWith('Clôture') ? 'message-ok' : 'champ-message-erreur gros'}>{message}</p>}
        <button className="bouton bouton-primaire" onClick={sauver}><Save size={20} /> Enregistrer la clôture</button>
      </Carte>

      <Carte titre="Clôtures d'aujourd'hui">
        {duJour.length === 0 ? <p className="a-venir">Aucune clôture aujourd'hui.</p> : (
          <table className="tableau">
            <thead><tr><th>Heure</th><th>Caissier</th><th>Attendu espèces</th><th>Compté</th><th>Écart</th><th>Commentaire</th></tr></thead>
            <tbody>
              {duJour.map((c) => (
                <tr key={c._id}>
                  <td>{heure(new Date(c.creeLe))}</td><td>{c.caissier}</td><td>{fcfa(c.attenduEspeces)}</td><td>{fcfa(c.compteEspeces)}</td>
                  <td className={c.ecart === 0 ? 'texte-ok' : 'texte-alerte'}>{c.ecart > 0 ? '+' : ''}{fcfa(c.ecart)}</td><td>{c.commentaire}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Carte>
    </div>
  )
}
