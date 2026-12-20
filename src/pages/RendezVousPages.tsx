import { CalendarCheck, CalendarDays, CalendarPlus, ChevronLeft, ChevronRight, LogIn, Search, X } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { annulerRdv, confirmerArrivee, programmerRdv } from '../actionsRdv'
import { ChoixCreneau } from '../components/ChoixCreneau'
import { Carte, Chargement, Champ, ChoixBoutons } from '../components/ui'
import { dateISO } from '../db/donneesTest'
import { nomMedecin, useAnnuaire, useListe } from '../db/hooks'
import type { Patient, RendezVous } from '../db/types'
import { nomComplet, rechercherPatients } from '../patients'
import { ajouterJours, dateDepuisIso, NOMS_JOURS, nouveauRendezVous, rdvDuJour } from '../rendezvous'
import { peutFaire } from '../roles'
import { useUtilisateur } from '../utilisateur'
import { formaterTelephone, isoVersFr } from '../utils/texte'

const LIBELLE_RDV: Record<RendezVous['statut'], string> = { confirme: 'Confirmé', 'a-venir': 'À venir', annule: 'Annulé' }
const dateLisible = (iso: string) => `${NOMS_JOURS[dateDepuisIso(iso).getDay()]} ${isoVersFr(iso)}`

/** Tâches 2.3 et 2.4 : agenda d'un jour, confirmer l'arrivée en un clic, annuler. */
export function PageRendezVous() {
  const [params, setParams] = useSearchParams()
  const aujourdhui = dateISO(new Date())
  const date = params.get('date') ?? aujourdhui
  const { utilisateur } = useUtilisateur()
  const estMedecin = utilisateur?.role === 'medecin'
  const [medecinFiltre, setMedecinFiltre] = useState('')
  const rdvs = useListe<RendezVous>('rdv')
  const annuaire = useAnnuaire()
  const naviguer = useNavigate()
  const [occupe, setOccupe] = useState('')

  if (rdvs === null || !annuaire.pret) return <Chargement />
  const medecinId = estMedecin ? utilisateur!.medecinId : medecinFiltre || undefined
  const liste = rdvDuJour(rdvs, date, medecinId)
  const changerDate = (d: string) => setParams(d === aujourdhui ? {} : { date: d })

  async function arrive(r: RendezVous) {
    setOccupe(r._id)
    const passage = await confirmerArrivee(r)
    setOccupe('')
    // L'accueil prend tout de suite les constantes
    naviguer(`/file-attente/${encodeURIComponent(passage._id)}/constantes`)
  }

  async function annuler(r: RendezVous) {
    const p = annuaire.patient.get(r.patientId)
    if (!window.confirm(`Annuler le rendez-vous de ${p ? nomComplet(p) : 'ce patient'} à ${r.heure} ?`)) return
    await annulerRdv(r, utilisateur!)
  }

  return (
    <Carte
      titre={estMedecin ? 'Mon agenda' : 'Rendez-vous'}
      icone={CalendarDays}
      actions={
        peutFaire(utilisateur, 'programmerRdv') && (
          <Link className="bouton bouton-orange" to="/rendez-vous/nouveau">
            <CalendarPlus size={20} /> Programmer un RDV
          </Link>
        )
      }
    >
      <div className="barre-date">
        <button className="bouton bouton-secondaire petit" onClick={() => changerDate(ajouterJours(date, -1))} aria-label="Jour précédent"><ChevronLeft size={20} /></button>
        <strong>{date === aujourdhui ? `Aujourd'hui — ${dateLisible(date)}` : dateLisible(date)}</strong>
        <button className="bouton bouton-secondaire petit" onClick={() => changerDate(ajouterJours(date, 1))} aria-label="Jour suivant"><ChevronRight size={20} /></button>
        {date !== aujourdhui && <button className="bouton bouton-secondaire petit" onClick={() => changerDate(aujourdhui)}>Aujourd'hui</button>}
        <input type="date" value={date} onChange={(e) => e.target.value && changerDate(e.target.value)} aria-label="Choisir une date" />
        {!estMedecin && (
          <select value={medecinFiltre} onChange={(e) => setMedecinFiltre(e.target.value)} aria-label="Filtrer par médecin">
            <option value="">Tous les médecins</option>
            {annuaire.medecins.map((m) => <option key={m._id} value={m._id}>{nomMedecin(m)}</option>)}
          </select>
        )}
      </div>

      {liste.length === 0 ? (
        <p className="a-venir">Aucun rendez-vous ce jour-là.</p>
      ) : (
        <ul className="liste-rdv agenda">
          {liste.map((r) => {
            const p = annuaire.patient.get(r.patientId)
            const peutArriver = peutFaire(utilisateur, 'confirmerArrivee') && date === aujourdhui && r.statut !== 'annule' && !r.passageId
            return (
              <li key={r._id} className={r.statut === 'annule' ? 'rdv-annule' : ''}>
                <span className="rdv-heure">{r.heure}</span>
                <span className="rdv-qui">
                  <Link to={`/patients/${p?.numeroDossier}`}><strong>{p?.nom} {p?.prenoms}</strong></Link>
                  <small>
                    {r.motif} — {annuaire.service.get(r.serviceId)?.nom}{!estMedecin && ` — ${nomMedecin(annuaire.medecin.get(r.medecinId))}`}
                    {p && ` — ${formaterTelephone(p.telephone)}`}
                  </small>
                </span>
                <span className="rdv-actions">
                  <span className={`badge badge-rdv-${r.statut}`}>{r.passageId ? 'Arrivé' : LIBELLE_RDV[r.statut]}</span>
                  {peutArriver && (
                    <button className="bouton bouton-vert petit" onClick={() => arrive(r)} disabled={occupe === r._id}>
                      <LogIn size={16} /> Arrivé
                    </button>
                  )}
                  {peutFaire(utilisateur, 'annulerRdv') && r.statut !== 'annule' && !r.passageId && (
                    <button className="bouton bouton-secondaire petit" onClick={() => annuler(r)} aria-label={`Annuler le RDV de ${r.heure}`}>
                      <X size={16} /> Annuler
                    </button>
                  )}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </Carte>
  )
}

/** Tâche 2.2 : programmer un RDV — service, médecin, créneau libre, patient, motif. */
export function NouveauRendezVous() {
  const [params] = useSearchParams()
  const annuaire = useAnnuaire()
  const rdvs = useListe<RendezVous>('rdv')
  const { utilisateur } = useUtilisateur()
  const naviguer = useNavigate()

  const [serviceId, setServiceId] = useState('')
  const [medecinId, setMedecinId] = useState('')
  const [date, setDate] = useState('')
  const [heure, setHeure] = useState('')
  const [patientId, setPatientId] = useState(params.get('patient') ? `patient:${params.get('patient')}` : '')
  const [requete, setRequete] = useState('')
  const [motif, setMotif] = useState('')
  const [erreur, setErreur] = useState('')

  if (!annuaire.pret || rdvs === null) return <Chargement />

  // Un médecin programme dans son propre agenda
  const estMedecin = utilisateur?.role === 'medecin'
  const idMedecin = estMedecin ? utilisateur!.medecinId! : medecinId
  const medecin = annuaire.medecin.get(idMedecin)
  const patient = annuaire.patient.get(patientId)
  const resultats = requete.trim() ? rechercherPatients(annuaire.patients, requete).slice(0, 6) : []

  async function valider() {
    if (!medecin) return setErreur('Choisis le médecin.')
    if (!date || !heure) return setErreur('Choisis un créneau.')
    if (!patient) return setErreur('Choisis le patient.')
    try {
      await programmerRdv(nouveauRendezVous({ patientId: patient._id, medecin, date, heure, motif, creePar: utilisateur!.nom }), utilisateur!)
      naviguer(`/rendez-vous?date=${date}`)
    } catch (e) {
      setErreur((e as Error).message)
    }
  }

  return (
    <Carte titre="Programmer un rendez-vous" icone={CalendarPlus}>
      {!estMedecin && (
        <>
          <h3 className="sous-titre">1. Service</h3>
          <ChoixBoutons
            libelle="Service"
            valeur={serviceId}
            changer={(v) => {
              setServiceId(v)
              const ms = annuaire.medecins.filter((m) => m.serviceId === v)
              setMedecinId(ms.length === 1 ? ms[0]._id : '')
              setDate('')
              setHeure('')
            }}
            options={annuaire.services.map((s) => ({ valeur: s._id, libelle: s.nom }))}
          />
          {serviceId && (
            <>
              <h3 className="sous-titre">2. Médecin</h3>
              <ChoixBoutons
                libelle="Médecin"
                valeur={medecinId}
                changer={(v) => { setMedecinId(v); setDate(''); setHeure('') }}
                options={annuaire.medecins.filter((m) => m.serviceId === serviceId).map((m) => ({ valeur: m._id, libelle: nomMedecin(m) }))}
              />
            </>
          )}
        </>
      )}

      {medecin && (
        <>
          <h3 className="sous-titre">{estMedecin ? '1.' : '3.'} Date et heure</h3>
          <ChoixCreneau medecin={medecin} rdvs={rdvs} date={date} heure={heure} changerDate={setDate} changerHeure={setHeure} />
        </>
      )}

      {heure && (
        <>
          <h3 className="sous-titre">{estMedecin ? '2.' : '4.'} Patient</h3>
          {patient ? (
            <div className="patient-choisi">
              <strong>{nomComplet(patient)}</strong> — {patient.numeroDossier} — {formaterTelephone(patient.telephone)}
              <button className="bouton bouton-secondaire petit" onClick={() => setPatientId('')}>Changer</button>
            </div>
          ) : (
            <>
              <div className="barre-recherche">
                <Search size={22} />
                <input type="search" value={requete} onChange={(e) => setRequete(e.target.value)} placeholder="Téléphone, nom ou n° de dossier…" aria-label="Rechercher le patient" />
              </div>
              <ul className="resultats-courts">
                {resultats.map((p: Patient) => (
                  <li key={p._id}>
                    <button className="bouton bouton-secondaire" onClick={() => setPatientId(p._id)}>
                      {nomComplet(p)} — {p.numeroDossier} — {formaterTelephone(p.telephone)}
                    </button>
                  </li>
                ))}
              </ul>
              {requete.trim() && resultats.length === 0 && (
                <p className="a-venir">
                  Aucun patient trouvé.{peutFaire(utilisateur, 'creerPatient') && <> <Link to={`/patients/nouveau?q=${encodeURIComponent(requete)}`}>Créer le dossier</Link>, puis programme le RDV depuis sa fiche.</>}
                </p>
              )}
            </>
          )}

          <Champ libelle="Motif">
            <input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Ex. : Contrôle, Suivi grossesse…" />
          </Champ>
        </>
      )}

      {erreur && <p className="champ-message-erreur gros" role="alert">{erreur}</p>}
      <div className="barre-boutons">
        <button className="bouton bouton-secondaire" onClick={() => naviguer(-1)}>Annuler</button>
        <button className="bouton bouton-orange" onClick={valider} disabled={!heure || !patient}>
          <CalendarCheck size={20} /> Confirmer le RDV{date && heure ? ` du ${isoVersFr(date)} à ${heure}` : ''}
        </button>
      </div>
    </Carte>
  )
}
