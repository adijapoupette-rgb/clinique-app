import { ArrowLeft, MessageCircle, Printer } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { Chargement } from '../components/ui'
import { ADRESSE_CLINIQUE, NOM_CLINIQUE } from '../config'
import { lienWhatsApp, texteOrdonnance } from '../consultation'
import { nomMedecin, useDocument } from '../db/hooks'
import type { Medecin, Passage, Patient } from '../db/types'
import { calculerAge, formaterTelephone, isoVersFr, telephoneWhatsApp } from '../utils/texte'

/** Tâche 1.12 : ordonnance à imprimer ou à envoyer par WhatsApp. */
export function OrdonnancePage() {
  const { id } = useParams()
  const naviguer = useNavigate()
  const passage = useDocument<Passage>(id)
  const patient = useDocument<Patient>(passage?.patientId)
  const medecin = useDocument<Medecin>(passage?.medecinId)
  if (passage === undefined || (passage && (patient === undefined || medecin === undefined))) return <Chargement />
  if (!passage || !patient) return <p>Ordonnance introuvable.</p>

  const c = passage.consultation
  const lignes = c?.traitement ?? []
  const whatsapp = lienWhatsApp(telephoneWhatsApp(patient.telephone), texteOrdonnance(passage, patient, medecin ?? undefined, NOM_CLINIQUE))

  return (
    <div className="pile">
      <div className="barre-boutons gauche ne-pas-imprimer">
        <button className="bouton bouton-secondaire" onClick={() => naviguer(-1)}><ArrowLeft size={20} /> Retour</button>
        <button className="bouton bouton-primaire" onClick={() => window.print()} disabled={!lignes.length}><Printer size={20} /> Imprimer</button>
        <a className={`bouton bouton-whatsapp ${lignes.length ? '' : 'desactive'}`} href={lignes.length ? whatsapp : undefined} target="_blank" rel="noreferrer">
          <MessageCircle size={20} /> Envoyer par WhatsApp au {formaterTelephone(patient.telephone)}
        </a>
      </div>
      {!lignes.length && <p className="champ-message-erreur gros ne-pas-imprimer">Aucun médicament prescrit : ajoute le traitement dans la consultation.</p>}

      <article className="ordonnance">
        <header>
          <div>
            <strong>{NOM_CLINIQUE}</strong>
            <span>{ADRESSE_CLINIQUE}</span>
          </div>
          <div className="ord-medecin">
            <strong>{nomMedecin(medecin ?? undefined)}</strong>
          </div>
        </header>
        <h1>Ordonnance</h1>
        <p className="ord-date">Abidjan, le {isoVersFr(passage.date)}</p>
        <p>
          <strong>{patient.nom} {patient.prenoms}</strong> — {calculerAge(patient.dateNaissance)} ans{passage.constantes.poids ? ` — ${passage.constantes.poids} kg` : ''} — {patient.numeroDossier}
        </p>
        <ol>
          {lignes.map((l, i) => (
            <li key={i}><strong>{l.medicament}</strong>{l.posologie && <span>{l.posologie}</span>}</li>
          ))}
        </ol>
        {c?.recommandations && <p className="ord-reco"><em>Recommandations :</em> {c.recommandations}</p>}
        <footer>Signature et cachet</footer>
      </article>
    </div>
  )
}
