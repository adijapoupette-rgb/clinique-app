// Tâches 1.11 et 1.12 : consultation et ordonnance.
import type { Consultation, Medecin, Passage, Patient } from './db/types'
import { calculerAge, isoVersFr } from './utils/texte'

export const EXAMENS = [
  'NFS', 'CRP', 'Goutte épaisse / TDR paludisme', 'Glycémie', 'Sérologie de Widal', 'Analyse d\'urine (ECBU)',
  'Créatinine', 'Transaminases', 'Radiographie thoracique', 'Échographie', 'Test COVID-19', 'ECG',
]

export const DIAGNOSTICS_FREQUENTS = [
  'Paludisme simple', 'Paludisme grave', 'Infection virale probable', 'Fièvre typhoïde', 'Gastro-entérite', 'Infection urinaire',
  'Angine', 'Bronchite', 'Pneumopathie', 'Hypertension artérielle', 'Diabète de type 2', 'Grossesse évolutive normale',
]

export const CONSULTATION_VIDE: Consultation = { observations: '', diagnostic: '', examens: [], traitement: [], recommandations: '' }

/** Nettoie la consultation avant d'enregistrer (lignes d'ordonnance vides retirées). */
export function nettoyerConsultation(c: Consultation): Consultation {
  return {
    ...c,
    observations: c.observations.trim(),
    diagnostic: c.diagnostic.trim(),
    recommandations: c.recommandations.trim(),
    traitement: c.traitement.map((l) => ({ medicament: l.medicament.trim(), posologie: l.posologie.trim() })).filter((l) => l.medicament),
  }
}

/** Clôturer : le passage passe à « Terminé ». Il faut au moins un diagnostic. */
export function cloturer(p: Passage, c: Consultation, maintenant = new Date()): Passage {
  const propre = nettoyerConsultation(c)
  if (!propre.diagnostic) throw new Error('Le diagnostic est obligatoire pour clôturer.')
  return { ...p, statut: 'termine', consultation: { ...propre, clotureeLe: maintenant.toISOString() } }
}

/** Texte de l'ordonnance pour WhatsApp. */
export function texteOrdonnance(p: Passage, patient: Patient, medecin: Medecin | undefined, nomClinique: string): string {
  const c = p.consultation ?? CONSULTATION_VIDE
  const lignes = [
    `*${nomClinique} — Ordonnance*`,
    `Date : ${isoVersFr(p.date)}`,
    `Patient : ${patient.nom} ${patient.prenoms} (${calculerAge(patient.dateNaissance)} ans) — ${patient.numeroDossier}`,
    medecin ? `Médecin : ${medecin.titre} ${medecin.nom} ${medecin.prenoms}` : '',
    '',
    ...c.traitement.map((l, i) => `${i + 1}. ${l.medicament}${l.posologie ? ` — ${l.posologie}` : ''}`),
  ]
  if (c.recommandations) lignes.push('', `Recommandations : ${c.recommandations}`)
  return lignes.filter((l, i) => l !== '' || i > 0).join('\n').replace(/\n{3,}/g, '\n\n')
}

/** Lien WhatsApp qui ouvre la conversation avec le patient, message déjà écrit. */
export function lienWhatsApp(telephoneInternational: string, texte: string): string {
  return `https://wa.me/${telephoneInternational}?text=${encodeURIComponent(texte)}`
}
