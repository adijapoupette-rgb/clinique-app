import { Save } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { SaisieConstantes } from '../components/ConstantesVitales'
import { Carte, Chargement } from '../components/ui'
import { valeursImpossibles } from '../constantes'
import { enregistrer, preparerBase } from '../db/base'
import { useDocument } from '../db/hooks'
import type { Constantes, Passage, Patient } from '../db/types'
import { envoyerNotification } from '../notifications'
import { messageUrgence, trier } from '../triage'
import { useUtilisateur } from '../utilisateur'
import { calculerAge } from '../utils/texte'
import { EnteteDossier } from './patient/FichePatient'

/** Tâche 1.8 : prendre (ou corriger) les constantes d'un patient déjà dans la file. */
export function ConstantesPassage() {
  const { id } = useParams()
  const passage = useDocument<Passage>(id)
  const patient = useDocument<Patient>(passage?.patientId)
  if (passage === undefined || (passage && patient === undefined)) return <Chargement />
  if (!passage || !patient) return <p>Passage introuvable.</p>
  return <Formulaire passage={passage} patient={patient} />
}

function Formulaire({ passage, patient }: { passage: Passage; patient: Patient }) {
  const [c, setC] = useState<Constantes>(passage.constantes)
  const [erreur, setErreur] = useState('')
  const naviguer = useNavigate()
  const { utilisateur } = useUtilisateur()

  async function sauver() {
    if (valeursImpossibles(c).length) return setErreur('Une valeur semble fausse : vérifie les cases en rouge.')
    const db = await preparerBase()
    const actuel = (await db.get(passage._id)) as Passage
    const nouveau = { ...actuel, constantes: { ...c, prisesLe: new Date().toISOString() } }
    await enregistrer(db, nouveau)
    // Aide n° 3 : si les constantes rendent le cas urgent, le médecin est prévenu
    const age = calculerAge(patient.dateNaissance)
    const tri = trier(nouveau, age)
    if (tri.niveau === 'urgent' && trier(actuel, age).niveau !== 'urgent') {
      await envoyerNotification({ pour: actuel.medecinId as `medecin:${string}`, de: utilisateur?.nom ?? 'Accueil', genre: 'message', message: messageUrgence(`${patient.nom} ${patient.prenoms}`, tri), lien: '/file-attente' })
    }
    naviguer(-1)
  }

  return (
    <div className="pile">
      <EnteteDossier patient={patient} />
      <Carte titre={`Constantes — ${passage.motif}`}>
        <SaisieConstantes valeur={c} changer={setC} age={calculerAge(patient.dateNaissance)} />
        {erreur && <p className="champ-message-erreur gros" role="alert">{erreur}</p>}
        <div className="barre-boutons">
          <button className="bouton bouton-secondaire" onClick={() => naviguer(-1)}>Annuler</button>
          <button className="bouton bouton-primaire" onClick={sauver}><Save size={20} /> Enregistrer les constantes</button>
        </div>
      </Carte>
    </div>
  )
}
