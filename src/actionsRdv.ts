// Actions sur les rendez-vous qui préviennent aussi les autres (notifications).
import { enregistrerPassage } from './actionsCaisse'
import { enregistrer, obtenir, preparerBase } from './db/base'
import type { Horaires, Medecin, Passage, Patient, RendezVous } from './db/types'
import { envoyerNotification } from './notifications'
import { nouveauPassage } from './passages'
import type { Utilisateur } from './utilisateur'
import { isoVersFr } from './utils/texte'

const nomPatient = (p: Patient | null) => (p ? `${p.nom} ${p.prenoms} (${p.numeroDossier})` : 'patient')

/** Tâche 2.2 / 2.5 : enregistre un nouveau RDV. Erreur claire si le créneau vient d'être pris. */
export async function programmerRdv(rdv: RendezVous, u: Utilisateur) {
  const db = await preparerBase()
  const existant = await obtenir<RendezVous>(db, rdv._id)
  if (existant && existant.statut !== 'annule') throw new Error('Ce créneau vient d\'être pris. Choisis-en un autre.')
  await enregistrer(db, existant ? { ...rdv, _rev: existant._rev } : rdv)
  const patient = await obtenir<Patient>(db, rdv.patientId)
  const texte = `Nouveau RDV : ${nomPatient(patient)} le ${isoVersFr(rdv.date)} à ${rdv.heure}`
  if (u.role === 'medecin') {
    await envoyerNotification({ pour: 'accueil', de: u.nom, genre: 'rdv-nouveau', message: `${texte} (programmé par le médecin)`, lien: `/rendez-vous?date=${rdv.date}` })
  } else {
    await envoyerNotification({ pour: rdv.medecinId as `medecin:${string}`, de: u.nom, genre: 'rdv-nouveau', message: texte, lien: `/rendez-vous?date=${rdv.date}` })
  }
}

/** Annule un RDV et prévient l'autre côté (accueil ou médecin). */
export async function annulerRdv(rdv: RendezVous, u: Utilisateur) {
  const db = await preparerBase()
  const actuel = (await obtenir<RendezVous>(db, rdv._id)) ?? rdv
  await enregistrer(db, { ...actuel, statut: 'annule' })
  const patient = await obtenir<Patient>(db, rdv.patientId)
  const texte = `Rendez-vous annulé : ${nomPatient(patient)} le ${isoVersFr(rdv.date)} à ${rdv.heure}`
  if (u.role === 'medecin') {
    await envoyerNotification({ pour: 'accueil', de: u.nom, genre: 'rdv-annule', message: `${texte}. Merci de prévenir le patient.`, lien: `/rendez-vous?date=${rdv.date}` })
  } else {
    await envoyerNotification({ pour: rdv.medecinId as `medecin:${string}`, de: u.nom, genre: 'rdv-annule', message: texte, lien: `/rendez-vous?date=${rdv.date}` })
  }
}

/** Tâche 2.4 : le patient avec RDV est arrivé → il entre en file d'attente en un clic. */
export async function confirmerArrivee(rdv: RendezVous, maintenant = new Date()): Promise<Passage> {
  const db = await preparerBase()
  const actuel = (await obtenir<RendezVous>(db, rdv._id)) ?? rdv
  if (actuel.passageId) {
    const p = await obtenir<Passage>(db, actuel.passageId)
    if (p) return p
  }
  const passage = nouveauPassage(
    { patientId: rdv.patientId, motif: rdv.motif, symptomes: [], serviceId: rdv.serviceId, medecinId: rdv.medecinId, constantes: {}, avecRendezVous: true, rendezVousId: rdv._id },
    maintenant,
  )
  await enregistrerPassage(passage, 'Accueil')
  await enregistrer(db, { ...actuel, statut: 'confirme', passageId: passage._id })
  return passage
}

/** Tâche 2.1 : nouveaux horaires d'un médecin ; l'accueil est prévenu. */
export async function sauverHoraires(m: Medecin, h: Horaires, u: Utilisateur) {
  const db = await preparerBase()
  const actuel = (await obtenir<Medecin>(db, m._id)) ?? m
  await enregistrer(db, { ...actuel, horaires: h })
  await envoyerNotification({ pour: 'accueil', de: u.nom, genre: 'agenda-modifie', message: `Agenda modifié : ${m.titre} ${m.nom} ${m.prenoms}`, lien: '/rendez-vous' })
}
