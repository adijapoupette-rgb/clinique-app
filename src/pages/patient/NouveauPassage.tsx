import { Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { SaisieConstantes } from '../../components/ConstantesVitales'
import { Carte, Chargement, Champ, ChoixBoutons, Pastilles } from '../../components/ui'
import { valeursImpossibles } from '../../constantes'
import { enregistrer, preparerBase } from '../../db/base'
import { nomMedecin, useAnnuaire, useDocument } from '../../db/hooks'
import type { Constantes, Patient, RendezVous } from '../../db/types'
import { dateISO } from '../../db/donneesTest'
import { useListe } from '../../db/hooks'
import { MOTIFS_FREQUENTS, nouveauPassage, SYMPTOMES } from '../../passages'
import { enregistrerPassage, peutCaisse } from '../../actionsCaisse'
import { useUtilisateur } from '../../utilisateur'
import type { DroitsCaisse } from '../../db/types'
import { calculerAge } from '../../utils/texte'
import { EnteteDossier } from './FichePatient'

/** Tâches 1.7 et 1.8 : patient sans rendez-vous → motif, symptômes, service, médecin, constantes → file d'attente. */
export function NouveauPassage() {
  const { numero } = useParams()
  const patient = useDocument<Patient>(`patient:${numero}`)
  const annuaire = useAnnuaire()
  const naviguer = useNavigate()
  const { utilisateur } = useUtilisateur()
  const droits = useDocument<DroitsCaisse>('parametre:droits-caisse')

  const [motif, setMotif] = useState('')
  const [symptomes, setSymptomes] = useState<string[]>([])
  const [autreSymptome, setAutreSymptome] = useState('')
  const [serviceId, setServiceId] = useState('')
  const [medecinId, setMedecinId] = useState('')
  const [constantes, setConstantes] = useState<Constantes>({})
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)
  const rdvs = useListe<RendezVous>('rdv')
  const rdv = rdvs?.find((r) => r.patientId === `patient:${numero}` && r.date === dateISO(new Date()) && r.statut !== 'annule')
  const [avecRdv, setAvecRdv] = useState<boolean | null>(null)
  const utiliseRdv = avecRdv ?? !!rdv
  // Rendez-vous trouvé : on pré-remplit motif, service et médecin
  useEffect(() => {
    if (rdv && avecRdv === null) {
      setMotif((m) => m || rdv.motif)
      setServiceId((s) => s || rdv.serviceId)
      setMedecinId((m) => m || rdv.medecinId)
    }
  }, [rdv?._id])

  if (patient === undefined || !annuaire.pret) return <Chargement />
  if (!patient) return <p>Patient introuvable.</p>

  const medecinsDuService = annuaire.medecins.filter((m) => m.serviceId === serviceId)

  async function envoyer() {
    if (!motif.trim()) return setErreur('Indique le motif de la visite.')
    if (!serviceId) return setErreur('Choisis le service.')
    if (!medecinId) return setErreur('Choisis le médecin.')
    if (valeursImpossibles(constantes).length) return setErreur('Une constante semble fausse : vérifie les cases en rouge.')
    setEnCours(true)
    const db = await preparerBase()
    const tous = [...symptomes, ...autreSymptome.split(',').map((s) => s.trim()).filter(Boolean)]
    const aConstantes = Object.values(constantes).some((v) => v !== undefined)
    await enregistrerPassage(
      nouveauPassage({
        patientId: patient!._id, motif, symptomes: tous, serviceId, medecinId,
        constantes: aConstantes ? { ...constantes, prisesLe: new Date().toISOString() } : {},
        avecRendezVous: !!(rdv && utiliseRdv), rendezVousId: rdv && utiliseRdv ? rdv._id : undefined,
      }),
      utilisateur?.nom ?? 'Accueil',
    )
    // Le rendez-vous est confirmé (le patient est arrivé)
    if (rdv && utiliseRdv && rdv.statut !== 'confirme') await enregistrer(db, { ...rdv, statut: 'confirme' })
    // La consultation se paie juste après l'admission (tâche 3.2)
    naviguer(peutCaisse(utilisateur, droits, 'encaisser') ? `/facturation/encaisser/${patient!.numeroDossier}` : '/file-attente')
  }

  return (
    <div className="pile">
      <EnteteDossier patient={patient} />
      <Carte titre={rdv && utiliseRdv ? 'Arrivée avec rendez-vous' : 'Arrivée sans rendez-vous'}>
        {rdv && (
          <label className="case encadre">
            <input
              type="checkbox"
              checked={utiliseRdv}
              onChange={(e) => {
                setAvecRdv(e.target.checked)
                if (e.target.checked) {
                  setMotif(rdv.motif)
                  setServiceId(rdv.serviceId)
                  setMedecinId(rdv.medecinId)
                }
              }}
            />
            Ce patient a un rendez-vous aujourd'hui à <strong>{rdv.heure}</strong> ({rdv.motif}, {nomMedecin(annuaire.medecin.get(rdv.medecinId))})
          </label>
        )}
        <Champ libelle="Motif de la visite *">
          <input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Ex. : Fièvre depuis 3 jours" />
        </Champ>
        <div className="pastilles petites">
          {MOTIFS_FREQUENTS.map((m) => (
            <button type="button" key={m} onClick={() => setMotif(m)}>{m}</button>
          ))}
        </div>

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
          <button className="bouton bouton-secondaire" onClick={() => naviguer(-1)}>Annuler</button>
          <button className="bouton bouton-vert" onClick={envoyer} disabled={enCours}>
            <Send size={20} /> Envoyer en file d'attente
          </button>
        </div>
      </Carte>
    </div>
  )
}
