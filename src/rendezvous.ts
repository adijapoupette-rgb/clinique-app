// Étape 2 : horaires des médecins, créneaux libres, rendez-vous.
import { dateISO } from './db/donneesTest'
import type { Horaires, Medecin, RendezVous } from './db/types'

export const NOMS_JOURS = ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']

const enMinutes = (h: string) => {
  const [hh, mm] = h.split(':').map(Number)
  return hh * 60 + mm
}
const enHeure = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** "aaaa-mm-jj" → Date (minuit, heure locale) */
export function dateDepuisIso(iso: string): Date {
  const [a, m, j] = iso.split('-').map(Number)
  return new Date(a, m - 1, j)
}

export function ajouterJours(iso: string, n: number): string {
  const d = dateDepuisIso(iso)
  d.setDate(d.getDate() + n)
  return dateISO(d)
}

/** Les horaires sont-ils cohérents ? Renvoie un message d'erreur ou null. */
export function verifierHoraires(h: Horaires): string | null {
  const ok = (x?: string) => !x || /^\d{2}:\d{2}$/.test(x)
  if (!ok(h.debut) || !ok(h.fin) || !ok(h.pauseDebut) || !ok(h.pauseFin)) return 'Heure au format 08:00'
  if (h.jours.length === 0) return 'Choisis au moins un jour'
  if (enMinutes(h.fin) <= enMinutes(h.debut)) return 'La fin doit être après le début'
  if (!Number.isInteger(h.dureeRdv) || h.dureeRdv < 5 || h.dureeRdv > 240) return 'Durée d\'un RDV entre 5 et 240 minutes'
  if (!!h.pauseDebut !== !!h.pauseFin) return 'Indique le début et la fin de la pause'
  if (h.pauseDebut && h.pauseFin && enMinutes(h.pauseFin) <= enMinutes(h.pauseDebut)) return 'La fin de la pause doit être après son début'
  return null
}

/** Le médecin travaille-t-il ce jour-là ? */
export function travaille(m: Medecin, date: string): boolean {
  return !!m.horaires && m.horaires.jours.includes(dateDepuisIso(date).getDay())
}

/** Tous les créneaux de la journée selon les horaires (sans tenir compte des RDV pris). */
export function creneauxDuJour(h: Horaires): string[] {
  const res: string[] = []
  const pauseD = h.pauseDebut ? enMinutes(h.pauseDebut) : null
  const pauseF = h.pauseFin ? enMinutes(h.pauseFin) : null
  for (let t = enMinutes(h.debut); t + h.dureeRdv <= enMinutes(h.fin); t += h.dureeRdv) {
    const chevauchePause = pauseD !== null && pauseF !== null && t < pauseF && t + h.dureeRdv > pauseD
    if (!chevauchePause) res.push(enHeure(t))
  }
  return res
}

export type Creneau = { heure: string; libre: boolean }

/**
 * Tâche 2.2 : les créneaux d'un médecin pour une date, avec ceux déjà pris.
 * Un RDV annulé libère son créneau. Aujourd'hui, les heures passées ne sont pas proposées.
 */
export function creneaux(m: Medecin, date: string, rdvs: RendezVous[], maintenant = new Date()): Creneau[] {
  if (!m.horaires || !travaille(m, date)) return []
  const pris = new Set(rdvs.filter((r) => r.medecinId === m._id && r.date === date && r.statut !== 'annule').map((r) => r.heure))
  const aujourdhui = dateISO(maintenant)
  if (date < aujourdhui) return []
  const minutesMaintenant = maintenant.getHours() * 60 + maintenant.getMinutes()
  return creneauxDuJour(m.horaires)
    .filter((h) => date > aujourdhui || enMinutes(h) > minutesMaintenant)
    .map((heure) => ({ heure, libre: !pris.has(heure) }))
}

/** Prochains jours travaillés par le médecin (pour les boutons de date). */
export function prochainsJours(m: Medecin, depuis: string, combien = 6): string[] {
  const res: string[] = []
  for (let i = 0; i < 60 && res.length < combien; i++) {
    const d = ajouterJours(depuis, i)
    if (travaille(m, d)) res.push(d)
  }
  return res
}

export function nouveauRendezVous(d: { patientId: string; medecin: Medecin; date: string; heure: string; motif: string; creePar: string }): RendezVous {
  return {
    _id: `rdv:${d.date}T${d.heure}:${d.medecin._id}`,
    type: 'rendez-vous',
    patientId: d.patientId,
    medecinId: d.medecin._id,
    serviceId: d.medecin.serviceId,
    date: d.date,
    heure: d.heure,
    motif: d.motif.trim() || 'Consultation',
    statut: 'a-venir',
    creePar: d.creePar,
  }
}

/** Rendez-vous d'un jour (option : d'un médecin), triés par heure. */
export function rdvDuJour(rdvs: RendezVous[], date: string, medecinId?: string): RendezVous[] {
  return rdvs.filter((r) => r.date === date && (!medecinId || r.medecinId === medecinId)).sort((a, b) => a.heure.localeCompare(b.heure))
}

/** Prochains RDV d'un patient (aujourd'hui compris, non annulés). */
export function rdvAVenirPatient(rdvs: RendezVous[], patientId: string, aujourdhui: string): RendezVous[] {
  return rdvs
    .filter((r) => r.patientId === patientId && r.date >= aujourdhui && r.statut !== 'annule')
    .sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure))
}
