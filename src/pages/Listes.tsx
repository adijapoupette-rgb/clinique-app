// Pages de liste du jour : Consultations, Examens, Ordonnances, Rendez-vous.
import { CalendarDays, FileText, FlaskConical, Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { BadgeStatut, Carte, Chargement } from '../components/ui'
import { dateISO } from '../db/donneesTest'
import { nomMedecin, useAnnuaire, useListe } from '../db/hooks'
import type { Passage } from '../db/types'
import { useUtilisateur } from '../utilisateur'
import { RendezVousDuJour } from './TableauDeBord'

/** Les passages du jour du médecin connecté (ou de tous pour le propriétaire). */
function usePassagesDuJour() {
  const passages = useListe<Passage>('passage')
  const { utilisateur } = useUtilisateur()
  if (passages === null) return null
  const jour = dateISO(new Date())
  return passages
    .filter((p) => p.date === jour && (utilisateur?.role !== 'medecin' || p.medecinId === utilisateur.medecinId))
    .sort((a, b) => a.heureArrivee.localeCompare(b.heureArrivee))
}

export function ListeConsultations() {
  const passages = usePassagesDuJour()
  const annuaire = useAnnuaire()
  if (!passages || !annuaire.pret) return <Chargement />
  const liste = passages.filter((p) => p.statut !== 'en-attente')
  return (
    <Carte titre="Consultations du jour" icone={Stethoscope}>
      {liste.length === 0 ? <p className="a-venir">Aucune consultation commencée aujourd'hui. Appelle un patient depuis la file d'attente.</p> : (
        <table className="tableau">
          <thead><tr><th>Heure</th><th>Patient</th><th>Motif</th><th>Diagnostic</th><th>Médecin</th><th>Statut</th><th></th></tr></thead>
          <tbody>
            {liste.map((p) => {
              const pat = annuaire.patient.get(p.patientId)
              return (
                <tr key={p._id}>
                  <td>{p.heureArrivee}</td>
                  <td>{pat?.nom} {pat?.prenoms}</td>
                  <td>{p.motif}</td>
                  <td>{p.consultation?.diagnostic || '—'}</td>
                  <td>{nomMedecin(annuaire.medecin.get(p.medecinId))}</td>
                  <td><BadgeStatut statut={p.statut} /></td>
                  <td><Link to={`/consultations/${encodeURIComponent(p._id)}`}>Ouvrir</Link></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </Carte>
  )
}

export function ListeExamens() {
  const passages = usePassagesDuJour()
  const annuaire = useAnnuaire()
  if (!passages || !annuaire.pret) return <Chargement />
  const liste = passages.filter((p) => p.consultation?.examens.length)
  return (
    <Carte titre="Examens demandés aujourd'hui" icone={FlaskConical}>
      {liste.length === 0 ? <p className="a-venir">Aucun examen demandé aujourd'hui.</p> : (
        <table className="tableau">
          <thead><tr><th>Patient</th><th>Examens</th><th>Médecin</th></tr></thead>
          <tbody>
            {liste.map((p) => {
              const pat = annuaire.patient.get(p.patientId)
              return (
                <tr key={p._id}>
                  <td><Link to={`/patients/${pat?.numeroDossier}`}>{pat?.nom} {pat?.prenoms}</Link></td>
                  <td>{p.consultation!.examens.join(', ')}</td>
                  <td>{nomMedecin(annuaire.medecin.get(p.medecinId))}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      <p className="a-venir">Les résultats et le paiement avant examen viendront avec la caisse et le laboratoire.</p>
    </Carte>
  )
}

export function ListeOrdonnances() {
  const passages = usePassagesDuJour()
  const annuaire = useAnnuaire()
  if (!passages || !annuaire.pret) return <Chargement />
  const liste = passages.filter((p) => p.consultation?.traitement.length)
  return (
    <Carte titre="Ordonnances du jour" icone={FileText}>
      {liste.length === 0 ? <p className="a-venir">Aucune ordonnance aujourd'hui.</p> : (
        <table className="tableau">
          <thead><tr><th>Patient</th><th>Traitement</th><th></th></tr></thead>
          <tbody>
            {liste.map((p) => {
              const pat = annuaire.patient.get(p.patientId)
              return (
                <tr key={p._id}>
                  <td>{pat?.nom} {pat?.prenoms}</td>
                  <td>{p.consultation!.traitement.map((l) => l.medicament).join(', ')}</td>
                  <td><Link to={`/ordonnances/${encodeURIComponent(p._id)}`}>Imprimer / WhatsApp</Link></td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
    </Carte>
  )
}

export function PageRendezVous() {
  const { utilisateur } = useUtilisateur()
  return (
    <div className="pile">
      <RendezVousDuJour medecinId={utilisateur?.role === 'medecin' ? utilisateur.medecinId : undefined} titre="Rendez-vous du jour" />
      <Carte titre="Bientôt" icone={CalendarDays}>
        <p className="a-venir">Prise de rendez-vous et confirmation d'arrivée en un clic : étape 2. En attendant, un patient avec rendez-vous s'enregistre comme un patient sans rendez-vous (Patients → rechercher → Enregistrer l'arrivée).</p>
      </Carte>
    </div>
  )
}
