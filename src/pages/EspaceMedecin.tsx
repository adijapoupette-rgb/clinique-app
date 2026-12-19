import { Bell, Play, Stethoscope, User } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeStatut, Carte, Chargement } from '../components/ui'
import { dateISO } from '../db/donneesTest'
import { useAnnuaire, useListe } from '../db/hooks'
import type { Acte, Passage } from '../db/types'
import { consultationPayee } from '../caisse'
import { fileDuJour } from '../passages'
import { useUtilisateur } from '../utilisateur'
import { calculerAge } from '../utils/texte'
import { appelerPatient, TableauFile } from './FileAttente'
import { EnvoyerMessage, ListeNotifications } from './NotificationsPage'
import { RendezVousDuJour } from './TableauDeBord'

/** Tâche 1.10 : espace du médecin — sa file d'attente, « Appeler », son agenda du jour. */
export function EspaceMedecin() {
  const { utilisateur } = useUtilisateur()
  const passages = useListe<Passage>('passage')
  const actes = useListe<Acte>('acte')
  const annuaire = useAnnuaire()
  const naviguer = useNavigate()
  if (passages === null || actes === null || !annuaire.pret) return <Chargement />

  const miens = fileDuJour(passages, { date: dateISO(new Date()), medecinId: utilisateur?.medecinId })
  const enCours = miens.find((p) => p.statut === 'en-consultation')
  const attente = miens.filter((p) => p.statut === 'en-attente')
  // Le patient suivant est le premier qui a payé sa consultation
  const suivant = attente.find((p) => consultationPayee(actes, p._id))
  const nonPayes = attente.filter((p) => !consultationPayee(actes, p._id)).length
  const termines = miens.filter((p) => p.statut === 'termine').length

  async function appeler(p: Passage) {
    await appelerPatient(p)
    naviguer(`/consultations/${encodeURIComponent(p._id)}`)
  }

  const carteQui = (p: Passage) => {
    const pat = annuaire.patient.get(p.patientId)
    return (
      <div className="patient-appel">
        {pat?.photo ? <img src={pat.photo} alt="" className="mini-photo grande" /> : <span className="mini-photo grande vide-photo"><User size={30} /></span>}
        <div>
          <strong>{pat?.nom} {pat?.prenoms}</strong>
          <small>{pat?.numeroDossier} · {calculerAge(pat?.dateNaissance ?? '')} ans · {p.avecRendezVous ? 'RDV' : 'Sans RDV'} · arrivé à {p.heureArrivee}</small>
          <span>Motif : {p.motif}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="pile">
      <section className="bandeau-bienvenue petit">
        <div>
          <h1>Bonjour {utilisateur?.nom}</h1>
          <p>{attente.length} patient(s) en attente · {termines} consultation(s) terminée(s) aujourd'hui</p>
        </div>
      </section>
      <div className="grille-tableau">
        <div className="pile">
          {enCours && (
            <Carte titre="En consultation" icone={Stethoscope} className="carte-appel en-cours">
              {carteQui(enCours)}
              <Link className="bouton bouton-primaire gros" to={`/consultations/${encodeURIComponent(enCours._id)}`}>Reprendre la consultation</Link>
            </Carte>
          )}
          {!enCours && (
            <Carte titre="Patient suivant" icone={Play} className="carte-appel">
              {suivant ? (
                <>
                  {carteQui(suivant)}
                  <button className="bouton bouton-vert gros" onClick={() => appeler(suivant)}>
                    <Play size={22} /> Appeler
                  </button>
                </>
              ) : (
                <p className="a-venir">Personne en attente pour vous.</p>
              )}
              {nonPayes > 0 && <p className="a-venir">{nonPayes} patient(s) attendent encore de payer la consultation à la caisse.</p>}
            </Carte>
          )}
          <TableauFile medecinId={utilisateur?.medecinId} />
        </div>
        <div className="pile">
          <RendezVousDuJour medecinId={utilisateur?.medecinId} titre="Agenda du jour" />
          <Carte titre="Mes notifications" icone={Bell} actions={<Link to="/notifications">Voir tout ›</Link>}>
            <ListeNotifications max={3} />
          </Carte>
          <EnvoyerMessage />
          <Carte titre="Aujourd'hui">
            <ul className="resume-jour">
              {miens.map((p) => (
                <li key={p._id}>
                  {p.heureArrivee} — {annuaire.patient.get(p.patientId)?.nom} <BadgeStatut statut={p.statut} />
                </li>
              ))}
            </ul>
          </Carte>
        </div>
      </div>
    </div>
  )
}
