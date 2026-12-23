import { CheckCircle2, FileText, ListChecks, Pencil, Plus, Save, Stethoscope, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AffichageConstantes } from '../components/ConstantesVitales'
import { ControleOrdonnance } from '../components/ControleOrdonnance'
import { DossierOnglets } from '../components/DossierOnglets'
import { ProchainRdv } from '../components/ProchainRdv'
import { BadgeStatut, Carte, Chargement, Champ, Pastilles } from '../components/ui'
import { cloturer, CONSULTATION_VIDE, DIAGNOSTICS_FREQUENTS, EXAMENS, nettoyerConsultation } from '../consultation'
import { useSaisieEnCours } from '../components/BoutonRetour'
import { controlerOrdonnance, estEnceinte } from '../controleOrdonnance'
import { enregistrer, preparerBase } from '../db/base'
import { MEDICAMENTS } from '../medicaments'
import { nomMedecin, useAnnuaire, useDocument, useListe } from '../db/hooks'
import type { Consultation, Passage, Patient, Prestation } from '../db/types'
import { synchroniserActes } from '../actionsCaisse'
import { useUtilisateur } from '../utilisateur'
import { calculerAge } from '../utils/texte'
import { EnteteDossier } from './patient/FichePatient'

/** Tâches 1.11 et 1.13 : la consultation (maquette medecin.png) avec les onglets du dossier. */
export function ConsultationPage() {
  const { id } = useParams()
  const passage = useDocument<Passage>(id)
  const patient = useDocument<Patient>(passage?.patientId)
  const passages = useListe<Passage>('passage')
  if (passage === undefined || (passage && patient === undefined) || passages === null) return <Chargement />
  if (!passage || !patient) return <p>Consultation introuvable.</p>
  const historique = passages.filter((p) => p.patientId === patient._id).sort((a, b) => b._id.localeCompare(a._id))
  return <Ecran key={passage._id} passage={passage} patient={patient} historique={historique} />
}

function Ecran({ passage, patient, historique }: { passage: Passage; patient: Patient; historique: Passage[] }) {
  const annuaire = useAnnuaire()
  const naviguer = useNavigate()
  const { utilisateur } = useUtilisateur()
  const prestations = useListe<Prestation>('prestation')
  const soinsPossibles = (prestations ?? []).filter((p) => p.categorie === 'soin' && p.actif).map((p) => p.nom)
  const [c, setC] = useState<Consultation>(passage.consultation ?? CONSULTATION_VIDE)
  const [autreExamen, setAutreExamen] = useState('')
  const [modifie, setModifie] = useState(false)
  useSaisieEnCours(modifie || !!autreExamen.trim())
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null)
  const age = calculerAge(patient.dateNaissance)
  const maj = <K extends keyof Consultation>(k: K, v: Consultation[K]) => { setC((x) => ({ ...x, [k]: v })); setModifie(true); setMessage(null) }

  const examensChoisis = () => [...c.examens, ...autreExamen.split(',').map((s) => s.trim()).filter(Boolean)]

  async function sauver(clore: boolean) {
    const db = await preparerBase()
    const actuel = (await db.get(passage._id)) as Passage
    const saisie = { ...c, examens: examensChoisis() }
    try {
      const nouveau = clore ? cloturer(actuel, saisie) : { ...actuel, consultation: nettoyerConsultation(saisie) }
      await enregistrer(db, nouveau)
      // Tâche 3.4 : examens et soins demandés → à payer à la caisse
      const sansPrix = await synchroniserActes(nouveau, [...(nouveau.consultation?.examens ?? []), ...(nouveau.consultation?.soins ?? [])], utilisateur?.nom ?? 'Médecin')
      setAutreExamen('')
      setC(nouveau.consultation!)
      setModifie(false)
      if (clore) naviguer('/')
      else setMessage({ ok: true, texte: `Consultation enregistrée.${sansPrix.length ? ` Sans prix dans la liste des prestations : ${sansPrix.join(', ')}.` : ''}` })
    } catch (e) {
      setMessage({ ok: false, texte: (e as Error).message })
    }
  }

  // Aide n° 2 : contrôle de l'ordonnance pendant la saisie
  const alertesOrdonnance = useMemo(
    () => controlerOrdonnance(c.traitement, {
      age,
      poids: passage.constantes.poids,
      enceinte: estEnceinte(patient.sexe, [passage.motif, c.diagnostic, c.observations]),
      antecedents: patient.antecedents ?? '',
    }),
    [c.traitement, c.diagnostic, c.observations, age, passage, patient],
  )
  const lignesEnDanger = new Set(alertesOrdonnance.filter((a) => a.gravite === 'danger').flatMap((a) => a.lignes))

  const majLigne = (i: number, champ: 'medicament' | 'posologie', v: string) => maj('traitement', c.traitement.map((l, j) => (j === i ? { ...l, [champ]: v } : l)))

  const ongletConsultation = (
    <div className="grille-consultation">
      <div className="pile">
        <Carte>
          <AffichageConstantes c={passage.constantes} age={age} />
          <Link className="bouton bouton-secondaire petit" to={`/file-attente/${encodeURIComponent(passage._id)}/constantes`}>
            <Pencil size={16} /> Modifier les constantes
          </Link>
        </Carte>
        <Carte titre="Symptômes déclarés" icone={ListChecks}>
          {passage.symptomes.length ? (
            <ul className="liste-symptomes">{passage.symptomes.map((s) => <li key={s}><CheckCircle2 size={18} /> {s}</li>)}</ul>
          ) : (
            <p className="a-venir">Aucun symptôme noté.</p>
          )}
        </Carte>
      </div>

      <Carte titre="Examen clinique et diagnostic" icone={Stethoscope}>
        <Champ libelle="Observations cliniques">
          <textarea rows={3} value={c.observations} onChange={(e) => maj('observations', e.target.value)} />
        </Champ>
        <Champ libelle="Diagnostic">
          <input list="diagnostics" value={c.diagnostic} onChange={(e) => maj('diagnostic', e.target.value)} placeholder="Écrire ou choisir…" />
        </Champ>
        <datalist id="diagnostics">{DIAGNOSTICS_FREQUENTS.map((d) => <option key={d} value={d} />)}</datalist>

        <h3 className="sous-titre">Examens demandés</h3>
        <Pastilles options={[...new Set([...EXAMENS, ...c.examens])]} choisies={c.examens} changer={(l) => maj('examens', l)} />
        <Champ libelle="Autre examen">
          <input value={autreExamen} onChange={(e) => setAutreExamen(e.target.value)} placeholder="Séparés par des virgules" />
        </Champ>

        <h3 className="sous-titre">Soins à faire à la clinique</h3>
        <Pastilles options={soinsPossibles} choisies={c.soins ?? []} changer={(l) => maj('soins', l)} />
        <p className="a-venir petit-texte">Examens et soins sont à payer à la caisse avant d'être faits.</p>

        <h3 className="sous-titre">Traitement prescrit</h3>
        <div className="lignes-ordonnance">
          {c.traitement.map((l, i) => (
            <div key={i} className={`ligne-ordonnance ${lignesEnDanger.has(i + 1) ? 'ligne-ordonnance-danger' : ''}`}>
              <input list="medicaments" value={l.medicament} onChange={(e) => majLigne(i, 'medicament', e.target.value)} placeholder="Médicament et dosage" aria-label={`Médicament ${i + 1}`} />
              <input value={l.posologie} onChange={(e) => majLigne(i, 'posologie', e.target.value)} placeholder="Posologie (ex. 1 cp 3 fois/jour pendant 3 jours)" aria-label={`Posologie ${i + 1}`} />
              <button type="button" className="bouton bouton-secondaire petit" onClick={() => maj('traitement', c.traitement.filter((_, j) => j !== i))} aria-label={`Retirer la ligne ${i + 1}`}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button type="button" className="bouton bouton-secondaire petit" onClick={() => maj('traitement', [...c.traitement, { medicament: '', posologie: '' }])}>
            <Plus size={16} /> Ajouter un médicament
          </button>
          <datalist id="medicaments">{MEDICAMENTS.map((m) => <option key={m.id} value={m.nom} />)}</datalist>
          <ControleOrdonnance alertes={alertesOrdonnance} vide={!c.traitement.some((l) => l.medicament.trim())} />
        </div>
        <Champ libelle="Recommandations">
          <textarea rows={2} value={c.recommandations} onChange={(e) => maj('recommandations', e.target.value)} placeholder="Repos, boire beaucoup d'eau…" />
        </Champ>
      </Carte>
      <div />
      <ProchainRdv passage={passage} />
    </div>
  )

  return (
    <div className="pile page-consultation">
      <EnteteDossier patient={patient}>
        <div className="ed-motif">
          <span>Motif de consultation</span>
          <strong>{passage.motif}</strong>
          <span>Service</span>
          <strong className="pastille-service">{annuaire.service.get(passage.serviceId)?.nom}</strong>
          <small>{nomMedecin(annuaire.medecin.get(passage.medecinId))} · <BadgeStatut statut={passage.statut} /></small>
        </div>
      </EnteteDossier>

      <DossierOnglets patient={patient} passages={historique} consultation={ongletConsultation} />

      {message && <p className={message.ok ? 'message-ok' : 'champ-message-erreur gros'} role="status">{message.texte}</p>}
      <div className="barre-boutons gauche barre-collante">
        <button className="bouton bouton-secondaire" onClick={async () => { await sauver(false); naviguer(`/ordonnances/${encodeURIComponent(passage._id)}`) }}>
          <FileText size={20} /> Ordonnance
        </button>
        <button className="bouton bouton-primaire" onClick={() => sauver(false)}><Save size={20} /> Enregistrer</button>
        <button className="bouton bouton-vert" onClick={() => sauver(true)}><CheckCircle2 size={20} /> Clôturer la consultation</button>
      </div>
    </div>
  )
}
