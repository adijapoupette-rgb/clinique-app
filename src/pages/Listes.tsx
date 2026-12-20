// Pages de liste du jour : Consultations, Examens, Ordonnances, Rendez-vous.
import { FileText, FlaskConical, Stethoscope } from 'lucide-react'
import { Link } from 'react-router-dom'
import { estSoin } from '../parcours'
import { BadgeStatut, Carte, Chargement } from '../components/ui'
import { dateISO } from '../db/donneesTest'
import { nomMedecin, useAnnuaire, useListe } from '../db/hooks'
import type { Acte, Passage } from '../db/types'
import { useUtilisateur } from '../utilisateur'

/** Les passages du jour du médecin connecté (ou de tous pour l'administrateur). */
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

/** Page Examens du médecin : ce qu'il a demandé aujourd'hui et les résultats du laboratoire. */
export function ListeExamens() {
  const passages = usePassagesDuJour()
  const actes = useListe<Acte>('acte')
  const annuaire = useAnnuaire()
  if (!passages || !actes || !annuaire.pret) return <Chargement />
  const ids = new Set(passages.map((p) => p._id))
  const liste = actes.filter((a) => ids.has(a.passageId) && a.categorie !== 'consultation' && a.statut !== 'annule').sort((a, b) => a._id.localeCompare(b._id))

  return (
    <Carte titre="Examens et soins du jour" icone={FlaskConical}>
      <p className="petit-texte">Un examen ou un soin se fait seulement <strong>après paiement</strong>. Le laboratoire saisit les résultats ; tu reçois une notification.</p>
      {liste.length === 0 ? <p className="a-venir">Aucun examen ni soin demandé aujourd'hui.</p> : (
        <table className="tableau">
          <thead><tr><th>Patient</th><th>Examen / soin</th><th>Paiement</th><th>Résultat</th></tr></thead>
          <tbody>
            {liste.map((a) => {
              const pat = annuaire.patient.get(a.patientId)
              return (
                <tr key={a._id}>
                  <td><Link to={`/patients/${pat?.numeroDossier}`}>{pat?.nom} {pat?.prenoms}</Link></td>
                  <td>{a.nom}</td>
                  <td>
                    {a.statut === 'paye'
                      ? <span className="badge badge-paye">Payé</span>
                      : <span className="badge badge-a-payer">À payer à la caisse</span>}
                  </td>
                  <td>
                    {a.resultat ? (
                      <span className={a.resultat.anormal ? 'resultat-anormal' : ''}>{a.resultat.anormal && 'ANORMAL — '}{a.resultat.texte}</span>
                    ) : a.realise ? <span className="texte-ok">Fait ✓</span>
                      : a.statut === 'paye' ? <span className="petit-texte">{estSoin(a) ? 'Soin à faire' : 'En cours au laboratoire'}</span>
                      : <span className="petit-texte">En attente du paiement</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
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
