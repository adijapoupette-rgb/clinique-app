import { Banknote, FlaskConical, ScanLine, Syringe } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { enregistrerVisiteDirecte, peutCaisse } from '../../actionsCaisse'
import { calculerParts, fcfa, tauxPatient, totaux } from '../../caisse'
import { useSaisieEnCours } from '../../components/BoutonRetour'
import { Carte, Chargement, Champ } from '../../components/ui'
import { nomMedecin, useAnnuaire, useDocument, useListe } from '../../db/hooks'
import type { Acte, DroitsCaisse, Patient, Prestation } from '../../db/types'
import { motifVisite, nouveauPassage, VENU_POUR } from '../../passages'
import { useUtilisateur } from '../../utilisateur'

export type TypeDirect = 'analyse' | 'radio' | 'soins'

const TEXTES: Record<TypeDirect, { titre: string; question: string; icone: typeof FlaskConical; choisir: string }> = {
  analyse: { titre: 'Analyse', question: 'Quelles analyses ?', icone: FlaskConical, choisir: 'Choisis au moins une analyse.' },
  radio: { titre: 'Radio', question: 'Quels examens ?', icone: ScanLine, choisir: 'Choisis au moins un examen.' },
  soins: { titre: 'Soins infirmiers', question: 'Quels soins ?', icone: Syringe, choisir: 'Choisis au moins un soin.' },
}

/** Patient venu pour une analyse, une radio ou un soin, sans consultation : choisir → payer → labo ou infirmier. */
export function VisiteDirecte({ patient, type }: { patient: Patient; type: TypeDirect }) {
  const prestations = useListe<Prestation>('prestation')
  const actes = useListe<Acte>('acte')
  const droits = useDocument<DroitsCaisse>('parametre:droits-caisse')
  const annuaire = useAnnuaire()
  const { utilisateur } = useUtilisateur()
  const naviguer = useNavigate()
  const [choisies, setChoisies] = useState<string[]>([])
  const [medecinId, setMedecinId] = useState('')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  useSaisieEnCours(choisies.length > 0)

  if (!prestations || !actes || !annuaire.pret) return <Chargement />

  const { titre, question, icone, choisir } = TEXTES[type]
  const categorie = VENU_POUR.find((v) => v.valeur === type)!.categorie
  // Déjà demandé (par un médecin ou plus tôt) et pas encore fait : on évite de le facturer deux fois
  const dejaDemandes = enCours ? [] : actes.filter((a) => a.patientId === patient._id && a.categorie === categorie && a.statut !== 'annule' && !a.realise)
  const aPayer = dejaDemandes.some((a) => a.statut === 'a-payer')
  const possibles = prestations
    .filter((p) => p.categorie === categorie && p.actif && !dejaDemandes.some((a) => a.prestationId === p._id))
    .sort((a, b) => a.nom.localeCompare(b.nom, 'fr'))
  const selection = possibles.filter((p) => choisies.includes(p._id))
  const { taux } = tauxPatient(patient)
  const total = totaux(selection.map((p) => ({ prix: p.prix, ...calculerParts(p.prix, taux, p.couverte) })))
  const peutEncaisser = peutCaisse(utilisateur, droits, 'encaisser')

  async function envoyer() {
    if (selection.length === 0) return setErreur(choisir)
    setEnCours(true)
    try {
      await enregistrerVisiteDirecte(
        nouveauPassage({
          patientId: patient._id, venuPour: type, motif: motifVisite(type, selection.map((p) => p.nom).join(', ')),
          symptomes: [], serviceId: '', medecinId: '', medecinAPrevenirId: medecinId || undefined, constantes: {},
        }),
        selection,
        utilisateur?.nom ?? 'Accueil',
      )
      naviguer(peutEncaisser ? `/facturation/encaisser/${patient.numeroDossier}` : '/file-attente', { replace: true })
    } catch (e) {
      setErreur((e as Error).message)
      setEnCours(false)
    }
  }

  return (
    <Carte titre={titre} icone={icone}>
      {dejaDemandes.length > 0 && (
        <div className="info encadre">
          <span>Déjà demandé pour ce patient : <strong>{dejaDemandes.map((a) => `${a.nom} (${a.statut === 'paye' ? 'payé, à faire' : 'à payer'})`).join(', ')}</strong></span>
          {aPayer && peutEncaisser && (
            <Link className="bouton bouton-vert petit" to={`/facturation/encaisser/${patient.numeroDossier}`}><Banknote size={16} /> Encaisser</Link>
          )}
        </div>
      )}

      <h3 className="sous-titre">{question} *</h3>
      {possibles.length === 0 ? (
        <p className="a-venir">Rien à choisir ici. L'administrateur ajoute les prestations et les prix dans Paramètres.</p>
      ) : (
        <div className="choix-prestations">
          {possibles.map((p) => (
            <label key={p._id} className={choisies.includes(p._id) ? 'choisie' : ''}>
              <input
                type="checkbox"
                checked={choisies.includes(p._id)}
                onChange={(e) => { setChoisies(e.target.checked ? [...choisies, p._id] : choisies.filter((x) => x !== p._id)); setErreur('') }}
              />
              <span>{p.nom}</span>
              <strong>{fcfa(p.prix)}</strong>
            </label>
          ))}
        </div>
      )}

      {type !== 'soins' && (
        <Champ libelle="Médecin à prévenir du résultat">
          <select value={medecinId} onChange={(e) => setMedecinId(e.target.value)}>
            <option value="">Aucun (ordonnance d'un autre médecin)</option>
            {annuaire.medecins.map((m) => <option key={m._id} value={m._id}>{nomMedecin(m)}</option>)}
          </select>
        </Champ>
      )}

      {selection.length > 0 && (
        <div className="a-payer-gros">
          À payer par le patient : <strong>{fcfa(total.patient)}</strong>
          {total.assureur > 0 && <small> (assurance : {fcfa(total.assureur)})</small>}
        </div>
      )}
      {erreur && <p className="champ-message-erreur gros" role="alert">{erreur}</p>}
      <div className="barre-boutons">
        <button className="bouton bouton-vert" onClick={envoyer} disabled={enCours || possibles.length === 0}>
          <Banknote size={20} /> {peutEncaisser ? 'Enregistrer et passer à la caisse' : 'Enregistrer'}
        </button>
      </div>
    </Carte>
  )
}
