import { CalendarDays, CalendarPlus, CreditCard, IdCard, Merge, Pencil, Phone, User, UserX } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { DossierOnglets } from '../../components/DossierOnglets'
import { BadgeStatut, Carte, Chargement } from '../../components/ui'
import { dateISO } from '../../db/donneesTest'
import { nomMedecin, useAnnuaire, useDocument, useListe } from '../../db/hooks'
import type { Passage, Patient, RendezVous } from '../../db/types'
import { dossierActuel } from '../../fusionDossiers'
import { rdvAVenirPatient } from '../../rendezvous'
import { dejaEnFile } from '../../passages'
import { peutFaire, voitMedical } from '../../roles'
import { useUtilisateur } from '../../utilisateur'
import { calculerAge, formaterTelephone, isoVersFr } from '../../utils/texte'

/** Le dossier d'un patient. L'accueil et l'administrateur voient l'administratif ; seul le médecin voit le médical. */
export function FichePatient() {
  const { numero } = useParams()
  const patient = useDocument<Patient>(`patient:${numero}`)
  const passages = useListe<Passage>('passage')
  const rdvs = useListe<RendezVous>('rdv')
  const annuaire = useAnnuaire()
  const { utilisateur } = useUtilisateur()
  const patients = useListe<Patient>('patient')

  if (patient === undefined || passages === null) return <Chargement />
  // Dossier réuni dans un autre : on ouvre celui qui a été gardé
  const reuniDans = !patient && numero ? dossierActuel(patients ?? [], numero) : undefined
  if (reuniDans) return <Navigate to={`/patients/${reuniDans.numeroDossier}`} replace />
  if (!patient) return <Carte titre="Patient introuvable"><Link to="/patients">Retour à la recherche</Link></Carte>

  const sesPassages = passages.filter((p) => p.patientId === patient._id).sort((a, b) => b._id.localeCompare(a._id))
  const enFile = dejaEnFile(passages, patient._id, dateISO(new Date()))
  const medical = voitMedical(utilisateur)
  const aVenir = rdvAVenirPatient(rdvs ?? [], patient._id, dateISO(new Date()))

  return (
    <div className="pile">
      <EnteteDossier patient={patient} />
      <div className="barre-boutons gauche">
        {peutFaire(utilisateur, 'enregistrerPassage') &&
          (enFile ? (
            <span className="info">Déjà dans la file d'attente aujourd'hui (<BadgeStatut statut={enFile.statut} />)</span>
          ) : (
            <Link className="bouton bouton-vert" to={`/patients/${patient.numeroDossier}/passage`}>
              <CalendarPlus size={20} /> Enregistrer l'arrivée (sans RDV)
            </Link>
          ))}
        {peutFaire(utilisateur, 'programmerRdv') && (
          <Link className="bouton bouton-orange" to={`/rendez-vous/nouveau?patient=${patient.numeroDossier}`}>
            <CalendarDays size={20} /> Programmer un RDV
          </Link>
        )}
        {peutFaire(utilisateur, 'modifierPatient') && (
          <Link className="bouton bouton-secondaire" to={`/patients/${patient.numeroDossier}/modifier`}>
            <Pencil size={18} /> Modifier
          </Link>
        )}
        {peutFaire(utilisateur, 'modifierPatient') && (
          <Link className="bouton bouton-secondaire" to={`/patients/${patient.numeroDossier}/fusionner`}>
            <Merge size={18} /> Réunir avec un autre dossier
          </Link>
        )}
      </div>

      {aVenir.length > 0 && (
        <Carte titre="Prochains rendez-vous" icone={CalendarDays}>
          <ul className="liste-simple">
            {aVenir.map((r) => (
              <li key={r._id}>
                <strong>{isoVersFr(r.date)} à {r.heure}</strong> — {r.motif} — {nomMedecin(annuaire.medecin.get(r.medecinId))}
              </li>
            ))}
          </ul>
        </Carte>
      )}

      {medical ? (
        <DossierOnglets patient={patient} passages={sesPassages} />
      ) : (
        <Carte titre="Visites">
          {sesPassages.length === 0 ? (
            <p className="a-venir">Aucune visite enregistrée.</p>
          ) : (
            <table className="tableau">
              <thead>
                <tr><th>Date</th><th>Motif</th><th>Service</th><th>Médecin</th><th>Statut</th></tr>
              </thead>
              <tbody>
                {sesPassages.map((p) => (
                  <tr key={p._id}>
                    <td>{isoVersFr(p.date)} {p.heureArrivee}</td>
                    <td>{p.motif}</td>
                    <td>{annuaire.service.get(p.serviceId)?.nom}</td>
                    <td>{nomMedecin(annuaire.medecin.get(p.medecinId))}</td>
                    <td><BadgeStatut statut={p.statut} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Carte>
      )}
    </div>
  )
}

/** Bandeau d'identité du patient (photo, n° de dossier, assurance…), comme la maquette du médecin. */
export function EnteteDossier({ patient: p, children }: { patient: Patient; children?: React.ReactNode }) {
  const age = calculerAge(p.dateNaissance)
  return (
    <section className="carte entete-dossier">
      {p.photo ? <img className="photo-patient" src={p.photo} alt={`Photo de ${p.nom}`} /> : <div className="photo-patient vide-photo"><User size={56} /></div>}
      <div className="ed-identite">
        <h1>
          {p.nom} {p.prenoms} <span className="badge badge-vert">Dossier actif</span>
        </h1>
        <p><strong>N° dossier : {p.numeroDossier}</strong></p>
        <p>
          {p.sexe === 'F' ? 'Femme' : 'Homme'} · {p.dateApproximative ? `environ ${age} ans` : `Né(e) le ${isoVersFr(p.dateNaissance)} (${age} ans)`}
        </p>
        <p>Profession : {p.profession || '—'}</p>
      </div>
      <div className="ed-contact">
        {p.modeAdmission === 'assurance' && p.assurance ? (
          <p><CreditCard size={18} /> <strong>{p.assurance.assureur}</strong> — carte {p.assurance.numeroCarte} — <strong>{p.assurance.taux} %</strong></p>
        ) : p.modeAdmission === 'piece' && p.pieceIdentite ? (
          <p><IdCard size={18} /> Sans assurance — {p.pieceIdentite.type} n° {p.pieceIdentite.numero}</p>
        ) : (
          <p><UserX size={18} /> Sans assurance — sans document</p>
        )}
        <p><Phone size={18} /> {formaterTelephone(p.telephone)}</p>
        <p>Adresse : {[p.commune, p.quartier].filter(Boolean).join(', ') || '—'}</p>
        {p.personneAPrevenir.nom && <p>À prévenir : {p.personneAPrevenir.nom} {p.personneAPrevenir.telephone && `(${formaterTelephone(p.personneAPrevenir.telephone)})`}</p>}
        {p.photoDocument && (
          <a href={p.photoDocument} target="_blank" rel="noreferrer" className="lien-document">
            <img src={p.photoDocument} alt="Document" /> Voir le document
          </a>
        )}
      </div>
      {children}
    </section>
  )
}
