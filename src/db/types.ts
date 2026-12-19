// Les documents rangés dans la base locale (PouchDB).
// Chaque document a un _id qui commence par son type : "patient:", "medecin:", …

export type Service = {
  _id: string // "service:medecine-generale"
  type: 'service'
  nom: string
}

export type Medecin = {
  _id: string // "medecin:kone-awa"
  type: 'medecin'
  titre: string // "Dr"
  nom: string
  prenoms: string
  serviceId: string
  telephone: string
}

export type Assurance = {
  assureur: string
  numeroCarte: string
  /** Taux de prise en charge par l'assureur, en % (0 à 100). */
  taux: number
}

export type Patient = {
  _id: string // "patient:MED-000001"
  type: 'patient'
  numeroDossier: string // "MED-000001"
  nom: string
  prenoms: string
  sexe: 'F' | 'M'
  dateNaissance: string // "aaaa-mm-jj"
  telephone: string // 10 chiffres, sans espaces
  profession: string
  commune: string
  quartier: string
  personneAPrevenir: { nom: string; telephone: string }
  assurance: Assurance | null
}

export type StatutRendezVous = 'a-venir' | 'confirme' | 'annule'

export type RendezVous = {
  _id: string // "rdv:2026-12-19T09:00:medecin:kone-awa"
  type: 'rendez-vous'
  patientId: string
  medecinId: string
  serviceId: string
  date: string // "aaaa-mm-jj"
  heure: string // "09:00"
  motif: string
  statut: StatutRendezVous
}

/** Garde le dernier numéro de dossier utilisé. */
export type Compteur = {
  _id: 'compteur:dossier'
  type: 'compteur'
  dernier: number
}

export type Document = Service | Medecin | Patient | RendezVous | Compteur
