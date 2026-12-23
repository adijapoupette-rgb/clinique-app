import { AlertTriangle, Banknote, Play, Thermometer, Users } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { BadgeStatut, Carte, Chargement } from '../components/ui'
import { alertesConstantes, constantesVides } from '../constantes'
import { enregistrer, preparerBase } from '../db/base'
import { dateISO } from '../db/donneesTest'
import { useAnnuaire, useListe } from '../db/hooks'
import type { Acte, Passage, StatutPassage } from '../db/types'
import { consultationPayee } from '../caisse'
import { fileDuJour, sansConsultation } from '../passages'
import { etapesPassage } from '../parcours'
import { aRole, peutFaire, peutVoir } from '../roles'
import { ordreFile, trier, type Tri } from '../triage'
import { useUtilisateur } from '../utilisateur'
import { calculerAge } from '../utils/texte'

/** Appeler un patient : il passe « en consultation » et le médecin ouvre la consultation. */
export async function appelerPatient(passage: Passage) {
  const db = await preparerBase()
  const actuel = (await db.get(passage._id)) as Passage
  if (actuel.statut === 'en-attente') await enregistrer(db, { ...actuel, statut: 'en-consultation' })
}

/** Tâche 1.9 (et page File d'attente) : la file du jour, filtrée par service et par statut. */
export function TableauFile({ compact = false, medecinId }: { compact?: boolean; medecinId?: string }) {
  const passages = useListe<Passage>('passage')
  const actes = useListe<Acte>('acte')
  const annuaire = useAnnuaire()
  const { utilisateur } = useUtilisateur()
  const naviguer = useNavigate()
  const [serviceId, setServiceId] = useState('')
  const [statut, setStatut] = useState<StatutPassage | ''>(compact ? '' : '')

  if (passages === null || actes === null || !annuaire.pret) return <Chargement />
  // Aide n° 3 : tri. Les cas urgents passent en tête de ceux qui attendent.
  const tris = new Map<string, Tri>()
  for (const p of passages) {
    const patient = annuaire.patient.get(p.patientId)
    tris.set(p._id, trier(p, patient ? calculerAge(patient.dateNaissance) : null))
  }
  const liste = ordreFile(
    fileDuJour(passages, { date: dateISO(new Date()), serviceId: serviceId || undefined, statut: statut || undefined, medecinId }),
    (p) => tris.get(p._id)!.niveau,
  )
  const estMedecin = aRole(utilisateur, 'medecin')
  const voitDossiers = peutVoir(utilisateur, '/patients')
  const voitCaisse = peutVoir(utilisateur, '/facturation')

  async function appeler(p: Passage) {
    await appelerPatient(p)
    naviguer(`/consultations/${encodeURIComponent(p._id)}`)
  }

  return (
    <Carte
      titre={medecinId ? 'Ma file d\'attente' : 'File d\'attente des patients'}
      icone={Users}
      className="carte-file"
      actions={
        <div className="filtres">
          {!medecinId && (
            <select value={serviceId} onChange={(e) => setServiceId(e.target.value)} aria-label="Filtrer par service">
              <option value="">Tous les services</option>
              {annuaire.services.map((s) => (
                <option key={s._id} value={s._id}>{s.nom}</option>
              ))}
            </select>
          )}
          <select value={statut} onChange={(e) => setStatut(e.target.value as StatutPassage | '')} aria-label="Filtrer par statut">
            <option value="">Tous les statuts</option>
            <option value="en-attente">En attente</option>
            <option value="en-consultation">En consultation</option>
            <option value="termine">Terminé</option>
          </select>
        </div>
      }
    >
      {liste.length === 0 ? (
        <p className="a-venir">Personne dans la file pour l'instant.</p>
      ) : (
        <div className="tableau-defilant">
          <table className="tableau">
            <thead>
              <tr>
                <th>N°</th><th>Patient</th><th>Type</th><th>Venu pour</th>{!medecinId && <th>Service</th>}<th>Arrivée</th><th>Statut</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {liste.map((p, i) => {
                const patient = annuaire.patient.get(p.patientId)
                const alertes = patient ? alertesConstantes(p.constantes, calculerAge(patient.dateNaissance)) : {}
                const aAlerte = Object.keys(alertes).length > 0
                const sonPatient = estMedecin && p.medecinId === utilisateur?.medecinId
                const paye = consultationPayee(actes, p._id)
                const direct = sansConsultation(p)
                const aEncaisser = !paye || (direct && actes.some((a) => a.passageId === p._id && a.statut === 'a-payer'))
                const tri = tris.get(p._id)!
                const montrerTri = p.statut === 'en-attente' && tri.niveau !== 'normal'
                return (
                  <tr key={p._id} className={montrerTri ? `ligne-${tri.niveau}` : undefined}>
                    <td>{i + 1}</td>
                    <td>
                      {voitDossiers ? (
                        <Link to={`/patients/${patient?.numeroDossier}`} className="lien-patient">
                          {patient?.nom} {patient?.prenoms}
                          <small>{patient?.numeroDossier}</small>
                        </Link>
                      ) : (
                        <span className="lien-patient">{patient?.nom} {patient?.prenoms}<small>{patient?.numeroDossier}</small></span>
                      )}
                      {montrerTri && (
                        <span className={`tri tri-${tri.niveau}`} title={tri.raisons.join(', ')}>
                          <AlertTriangle size={14} /> {tri.niveau === 'urgent' ? 'URGENT' : 'Prioritaire'}
                          <small>{tri.raisons.join(', ')}</small>
                        </span>
                      )}
                    </td>
                    <td>{p.avecRendezVous ? 'RDV' : 'Sans RDV'}</td>
                    <td>{p.motif}</td>
                    {!medecinId && <td>{annuaire.service.get(p.serviceId)?.nom ?? '—'}</td>}
                    <td>{p.heureArrivee}</td>
                    <td>
                      <BadgeStatut statut={p.statut} />
                      {etapesPassage(actes, p._id).map((e) => <span key={e.texte} className={`badge badge-etape-${e.genre}`}>{e.texte}</span>)}
                    </td>
                    <td className="actions">
                      {sonPatient && p.statut === 'en-attente' && (paye ? (
                        <button className="bouton bouton-primaire petit" onClick={() => appeler(p)}>
                          <Play size={16} /> Appeler
                        </button>
                      ) : (
                        <span className="badge badge-a-payer">Consultation non payée</span>
                      ))}
                      {voitCaisse && aEncaisser && p.statut !== 'termine' && (
                        <Link className="bouton bouton-vert petit" to={`/facturation/encaisser/${patient?.numeroDossier}`}>
                          <Banknote size={16} /> Encaisser
                        </Link>
                      )}
                      {sonPatient && p.statut !== 'en-attente' && (
                        <Link className="bouton bouton-secondaire petit" to={`/consultations/${encodeURIComponent(p._id)}`}>Ouvrir</Link>
                      )}
                      {!estMedecin && peutFaire(utilisateur, 'saisirConstantes') && !direct && p.statut !== 'termine' && (
                        <Link className={`bouton petit ${constantesVides(p.constantes) ? 'bouton-orange' : 'bouton-secondaire'}`} to={`/file-attente/${encodeURIComponent(p._id)}/constantes`}>
                          <Thermometer size={16} /> {constantesVides(p.constantes) ? 'Constantes' : 'Constantes ✓'}
                        </Link>
                      )}
                      {aAlerte && <AlertTriangle size={20} className="icone-alerte" aria-label="Constante anormale" />}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Carte>
  )
}

export function FileAttente() {
  const { utilisateur } = useUtilisateur()
  const [miens, setMiens] = useState(true)
  if (utilisateur?.role === 'medecin' && utilisateur.medecinId) {
    return (
      <div className="pile">
        <label className="case">
          <input type="checkbox" checked={miens} onChange={(e) => setMiens(e.target.checked)} /> Seulement mes patients
        </label>
        <TableauFile medecinId={miens ? utilisateur.medecinId : undefined} />
      </div>
    )
  }
  return <TableauFile />
}
