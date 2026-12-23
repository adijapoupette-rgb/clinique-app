import { Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSaisieEnCours } from '../../components/BoutonRetour'
import { SaisieConstantes } from '../../components/ConstantesVitales'
import { Carte, Chargement, Champ, ChoixBoutons, Pastilles } from '../../components/ui'
import { valeursImpossibles } from '../../constantes'
import { enregistrer, preparerBase } from '../../db/base'
import { nomMedecin, useAnnuaire, useDocument } from '../../db/hooks'
import type { Constantes, Passage, Patient, RendezVous, VenuPour } from '../../db/types'
import { dateISO } from '../../db/donneesTest'
import { useListe } from '../../db/hooks'
import { dejaEnFile, motifVisite, nouveauPassage, SYMPTOMES, VENU_POUR } from '../../passages'
import { enregistrerPassage, peutCaisse } from '../../actionsCaisse'
import { useUtilisateur } from '../../utilisateur'
import type { DroitsCaisse } from '../../db/types'
import { calculerAge } from '../../utils/texte'
import { EnteteDossier } from './FichePatient'
import { VisiteDirecte } from './VisiteDirecte'

const rdvDuJour = (rdvs: RendezVous[] | null, patientId: string) =>
  rdvs?.find((r) => r.patientId === patientId && r.date === dateISO(new Date()) && r.statut !== 'annule')

/** Arrivée d'un patient : l'accueil choisit « Venu pour » et la page qui convient s'ouvre. */
export function NouveauPassage() {
  const { numero, type } = useParams()
  const patient = useDocument<Patient>(`patient:${numero}`)
  const rdvs = useListe<RendezVous>('rdv')
  const annuaire = useAnnuaire()
  const naviguer = useNavigate()
  if (patient === undefined || !annuaire.pret || rdvs === null) return <Chargement />
  if (!patient) return <p>Patient introuvable.</p>

  const venuPour = VENU_POUR.find((v) => v.valeur === type)?.valeur
  const base = `/patients/${patient.numeroDossier}/passage`
  const rdv = rdvDuJour(rdvs, patient._id)

  return (
    <div className="pile">
      <EnteteDossier patient={patient} />
      <Carte>
        <Champ libelle="Venu pour *">
          <select
            className="choix-venu-pour"
            value={venuPour ?? ''}
            // Changer d'avis remplace la page : « Retour » ne repasse pas par tous les choix essayés
            onChange={(e) => naviguer(e.target.value ? `${base}/${e.target.value}` : base, { replace: !!venuPour })}
          >
            <option value="">— Choisir —</option>
            {VENU_POUR.map((v) => <option key={v.valeur} value={v.valeur}>{v.libelle}</option>)}
          </select>
        </Champ>
        {!venuPour && rdv && (
          <div className="info encadre">
            <span>Ce patient a un rendez-vous aujourd'hui à <strong>{rdv.heure}</strong> ({rdv.motif}, {nomMedecin(annuaire.medecin.get(rdv.medecinId))}).</span>
            <Link className="bouton bouton-vert petit" to={`${base}/${/contr[oô]le/i.test(rdv.motif) ? 'controle' : 'consultation'}`}>Venu pour ce rendez-vous</Link>
          </div>
        )}
      </Carte>
      {venuPour === 'consultation' || venuPour === 'controle' ? (
        <ArriveeMedecin patient={patient} venuPour={venuPour} />
      ) : venuPour ? (
        <VisiteDirecte key={venuPour} patient={patient} type={venuPour} />
      ) : null}
    </div>
  )
}

/** Tâches 1.7 et 1.8 : consultation ou contrôle → symptômes, service, médecin, constantes → file d'attente. */
function ArriveeMedecin({ patient, venuPour }: { patient: Patient; venuPour: Extract<VenuPour, 'consultation' | 'controle'> }) {
  const annuaire = useAnnuaire()
  const naviguer = useNavigate()
  const { utilisateur } = useUtilisateur()
  const droits = useDocument<DroitsCaisse>('parametre:droits-caisse')

  const [precisions, setPrecisions] = useState('')
  const [symptomes, setSymptomes] = useState<string[]>([])
  const [autreSymptome, setAutreSymptome] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [medecinId, setMedecinId] = useState('')
  const [constantes, setConstantes] = useState<Constantes>({})
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const rdvs = useListe<RendezVous>('rdv')
  const passages = useListe<Passage>('passage')
  const rdv = rdvDuJour(rdvs, patient._id)
  const [avecRdv, setAvecRdv] = useState<boolean | null>(null)
  const utiliseRdv = avecRdv ?? !!rdv
  // Rendez-vous trouvé : on pré-remplit les précisions, service et médecin
  useEffect(() => {
    if (rdv && avecRdv === null) {
      setPrecisions((m) => m || rdv.motif)
      setServiceId((s) => s || rdv.serviceId)
      setMedecinId((m) => m || rdv.medecinId)
    }
  }, [rdv?._id])

  useSaisieEnCours(!!(precisions && precisions !== rdv?.motif) || symptomes.length > 0 || !!autreSymptome || Object.values(constantes).some((v) => v !== undefined))

  if (!annuaire.pret || passages === null) return <Chargement />
  if (!enCours && dejaEnFile(passages, patient._id, dateISO(new Date()))) {
    return (
      <Carte titre="Déjà dans la file d'attente">
        <p>Ce patient attend déjà un médecin aujourd'hui.</p>
        <Link className="bouton bouton-primaire" to="/file-attente">Voir la file d'attente</Link>
      </Carte>
    )
  }

  const medecinsDuService = annuaire.medecins.filter((m) => m.serviceId === serviceId)

  async function envoyer() {
    if (!serviceId) return setErreur('Choisis le service.')
    if (!medecinId) return setErreur('Choisis le médecin.')
    if (valeursImpossibles(constantes).length) return setErreur('Une constante semble fausse : vérifie les cases en rouge.')
    setEnCours(true)
    const db = await preparerBase()
    const tous = [...symptomes, ...autreSymptome.split(',').map((s) => s.trim()).filter(Boolean)]
    const aConstantes = Object.values(constantes).some((v) => v !== undefined)
    await enregistrerPassage(
      nouveauPassage({
        patientId: patient._id, venuPour, motif: motifVisite(venuPour, precisions), symptomes: tous, serviceId, medecinId,
        constantes: aConstantes ? { ...constantes, prisesLe: new Date().toISOString() } : {},
        avecRendezVous: !!(rdv && utiliseRdv), rendezVousId: rdv && utiliseRdv ? rdv._id : undefined,
      }),
      utilisateur?.nom ?? 'Accueil',
    )
    // Le rendez-vous est confirmé (le patient est arrivé)
    if (rdv && utiliseRdv && rdv.statut !== 'confirme') await enregistrer(db, { ...rdv, statut: 'confirme' })
    // La consultation se paie juste après l'admission (tâche 3.2)
    naviguer(peutCaisse(utilisateur, droits, 'encaisser') ? `/facturation/encaisser/${patient.numeroDossier}` : '/file-attente', { replace: true })
  }

  return (
      <Carte titre={`${motifVisite(venuPour)} — ${rdv && utiliseRdv ? 'avec' : 'sans'} rendez-vous`}>
        {rdv && (
          <label className="case encadre">
            <input
              type="checkbox"
              checked={utiliseRdv}
              onChange={(e) => {
                setAvecRdv(e.target.checked)
                if (e.target.checked) {
                  setPrecisions(rdv.motif)
                  setServiceId(rdv.serviceId)
                  setMedecinId(rdv.medecinId)
                }
              }}
            />
            Ce patient a un rendez-vous aujourd'hui à <strong>{rdv.heure}</strong> ({rdv.motif}, {nomMedecin(annuaire.medecin.get(rdv.medecinId))})
          </label>
        )}
        <Champ libelle="Précisions (facultatif)">
          <input value={precisions} onChange={(e) => setPrecisions(e.target.value)} placeholder="Ex. : Fièvre depuis 3 jours" />
        </Champ>

        <h3 className="sous-titre">Symptômes déclarés</h3>
        <Pastilles options={SYMPTOMES} choisies={symptomes} changer={setSymptomes} />
        <Champ libelle="Autres symptômes">
          <input value={autreSymptome} onChange={(e) => setAutreSymptome(e.target.value)} placeholder="Séparés par des virgules" />
        </Champ>

        <h3 className="sous-titre">Service *</h3>
        <ChoixBoutons
          libelle="Service"
          valeur={serviceId}
          changer={(v) => {
            setServiceId(v)
            const ms = annuaire.medecins.filter((m) => m.serviceId === v)
            setMedecinId(ms.length === 1 ? ms[0]._id : '')
          }}
          options={annuaire.services.map((s) => ({ valeur: s._id, libelle: s.nom }))}
        />
        {serviceId && (
          <>
            <h3 className="sous-titre">Médecin *</h3>
            <ChoixBoutons libelle="Médecin" valeur={medecinId} changer={setMedecinId} options={medecinsDuService.map((m) => ({ valeur: m._id, libelle: nomMedecin(m) }))} />
          </>
        )}

        <h3 className="sous-titre">Constantes (si déjà prises)</h3>
        <SaisieConstantes valeur={constantes} changer={setConstantes} age={calculerAge(patient.dateNaissance)} />

        {erreur && <p className="champ-message-erreur gros" role="alert">{erreur}</p>}
        <div className="barre-boutons">
          <button className="bouton bouton-vert" onClick={envoyer} disabled={enCours}>
            <Send size={20} /> Envoyer en file d'attente
          </button>
        </div>
      </Carte>
  )
}
