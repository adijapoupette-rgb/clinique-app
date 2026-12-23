// Espace Laboratoire et espace Infirmier (need to know) :
// seulement les examens / soins payés à faire, avec le minimum sur le patient.
import { CheckCircle2, FlaskConical, Syringe, Thermometer } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { enregistrerResultat, marquerRealise } from '../actionsCaisse'
import { Carte, Chargement } from '../components/ui'
import { constantesVides } from '../constantes'
import { dateISO } from '../db/donneesTest'
import { nomMedecin, useAnnuaire, useListe } from '../db/hooks'
import type { Acte, Passage, Patient } from '../db/types'
import { aFaire, enAttenteDePaiement, estExamen, estSoin } from '../parcours'
import { sansConsultation } from '../passages'
import { useUtilisateur } from '../utilisateur'
import { calculerAge } from '../utils/texte'

const identite = (p: Patient | undefined) => {
  if (!p) return '—'
  const age = calculerAge(p.dateNaissance)
  return `${p.nom} ${p.prenoms} · ${p.sexe === 'F' ? 'F' : 'H'}${age !== null ? `, ${age} ans` : ''}`
}

/** Liste « à faire » commune au labo et aux soins. */
function ListeAFaire({ titre, icone, filtre, vide, Ligne }: {
  titre: string; icone: typeof FlaskConical; filtre: (a: Acte) => boolean; vide: string
  Ligne: (p: { a: Acte; patient?: Patient; medecin: string }) => React.ReactNode
}) {
  const actes = useListe<Acte>('acte')
  const passages = useListe<Passage>('passage')
  const annuaire = useAnnuaire()
  if (!actes || !passages || !annuaire.pret) return <Chargement />
  const passageParId = new Map(passages.map((p) => [p._id, p]))
  // Sans consultation, il n'y a pas de médecin : on montre qui a enregistré la demande
  const demandeur = (a: Acte) => {
    const m = annuaire.medecin.get(passageParId.get(a.passageId)?.medecinId ?? '')
    return m ? nomMedecin(m) : a.demandePar
  }
  const liste = aFaire(actes, filtre)
  const nonPayes = enAttenteDePaiement(actes, filtre)
  const jour = dateISO(new Date())
  const faitsAujourdhui = actes.filter((a) => filtre(a) && a.realise && a.resultat?.le.slice(0, 10) === jour).length
  return (
    <div className="pile">
      <Carte titre={titre} icone={icone}>
        <p className="petit-texte">
          {liste.length} à faire · {faitsAujourdhui} fait(s) aujourd'hui
          {nonPayes > 0 && ` · ${nonPayes} demande(s) pas encore payée(s) : elles apparaîtront ici après le passage à la caisse.`}
        </p>
        {liste.length === 0 ? <p className="a-venir">{vide}</p> : (
          <div className="pile-serree">
            {liste.map((a) => (
              <Ligne key={a._id + a._rev} a={a} patient={annuaire.patient.get(a.patientId)}
                medecin={demandeur(a)} />
            ))}
          </div>
        )}
      </Carte>
    </div>
  )
}

function LigneExamen({ a, patient, medecin }: { a: Acte; patient?: Patient; medecin: string }) {
  const { utilisateur } = useUtilisateur()
  const [texte, setTexte] = useState('')
  const [anormal, setAnormal] = useState(false)
  const [erreur, setErreur] = useState('')

  async function valider() {
    try {
      await enregistrerResultat(a, { texte, anormal, par: utilisateur?.nom ?? 'Laboratoire' })
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  return (
    <section className="ligne-a-faire">
      <div className="ligne-a-faire-tete">
        <strong>{a.nom}</strong>
        <span>{identite(patient)} <small>{patient?.numeroDossier}</small></span>
        <span className="petit-texte">Demandé par {medecin} · {new Date(a._id.split(':').slice(1, 4).join(':')).toTimeString().slice(0, 5)}</span>
      </div>
      <textarea value={texte} onChange={(e) => { setTexte(e.target.value); setErreur('') }} rows={2} placeholder="Résultat (valeurs, unités, commentaire)" aria-label={`Résultat ${a.nom} ${patient?.nom ?? ''}`} />
      <div className="barre-boutons gauche">
        <label className="case"><input type="checkbox" checked={anormal} onChange={(e) => setAnormal(e.target.checked)} /> Résultat anormal (le médecin est alerté)</label>
        <button className="bouton bouton-vert" onClick={valider}><CheckCircle2 size={18} /> Envoyer le résultat au médecin</button>
      </div>
      {erreur && <p className="champ-message-erreur">{erreur}</p>}
    </section>
  )
}

function LigneSoin({ a, patient, medecin }: { a: Acte; patient?: Patient; medecin: string }) {
  const { utilisateur } = useUtilisateur()
  const [note, setNote] = useState('')
  return (
    <section className="ligne-a-faire">
      <div className="ligne-a-faire-tete">
        <strong>{a.nom}</strong>
        <span>{identite(patient)} <small>{patient?.numeroDossier}</small></span>
        <span className="petit-texte">Demandé par {medecin}</span>
      </div>
      <div className="ajout-ligne large">
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Note (facultatif)" aria-label={`Note ${a.nom} ${patient?.nom ?? ''}`} />
        <button className="bouton bouton-vert" onClick={() => marquerRealise(a, { texte: note, par: utilisateur?.nom ?? 'Infirmier' })}><CheckCircle2 size={18} /> Soin fait</button>
      </div>
    </section>
  )
}

export function EspaceLaboratoire() {
  return <ListeAFaire titre="Examens à faire" icone={FlaskConical} filtre={estExamen} vide="Aucun examen payé en attente." Ligne={LigneExamen} />
}

export function EspaceSoins() {
  return <ListeAFaire titre="Soins à faire" icone={Syringe} filtre={estSoin} vide="Aucun soin payé en attente." Ligne={LigneSoin} />
}

/** Page d'accueil de l'infirmier : constantes à prendre, puis soins à faire. */
export function EspaceInfirmier() {
  const passages = useListe<Passage>('passage')
  const annuaire = useAnnuaire()
  if (!passages || !annuaire.pret) return <Chargement />
  const jour = dateISO(new Date())
  const aPrendre = passages.filter((p) => p.date === jour && p.statut === 'en-attente' && !sansConsultation(p) && constantesVides(p.constantes)).sort((a, b) => a.heureArrivee.localeCompare(b.heureArrivee))
  return (
    <div className="pile">
      <Carte titre="Constantes à prendre" icone={Thermometer}>
        {aPrendre.length === 0 ? <p className="a-venir">Tous les patients en attente ont leurs constantes.</p> : (
          <ul className="liste-simple">
            {aPrendre.map((p) => (
              <li key={p._id}>
                <strong>{p.heureArrivee}</strong> — {identite(annuaire.patient.get(p.patientId))}{' '}
                <Link className="bouton bouton-orange petit" to={`/file-attente/${encodeURIComponent(p._id)}/constantes`}><Thermometer size={16} /> Prendre</Link>
              </li>
            ))}
          </ul>
        )}
      </Carte>
      <EspaceSoins />
    </div>
  )
}
