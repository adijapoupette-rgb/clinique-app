// Les documents rangés dans la base locale (PouchDB).
// Chaque document a un _id qui commence par son type : "patient:", "medecin:", …

export type Service = {
  _id: string // "service:medecine-generale"
  type: 'service'
  nom: string
}

/** Horaires de travail d'un médecin (tâche 2.1). Les mêmes heures chaque jour travaillé. */
export type Horaires = {
  jours: number[] // 1 = lundi … 6 = samedi, 0 = dimanche
  debut: string // "08:00"
  fin: string // "16:00"
  pauseDebut?: string // "12:00"
  pauseFin?: string // "13:00"
  dureeRdv: number // minutes
}

export type Medecin = {
  _id: string // "medecin:kone-awa"
  _rev?: string
  type: 'medecin'
  horaires?: Horaires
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

export type PieceIdentite = {
  type: string // "CNI", "Passeport", …
  numero: string
}

/** Les 3 cas d'admission. */
export type ModeAdmission = 'assurance' | 'piece' | 'aucun'

export type Patient = {
  _id: string // "patient:MED-000001"
  _rev?: string
  type: 'patient'
  numeroDossier: string // "MED-000001"
  nom: string
  prenoms: string
  sexe: 'F' | 'M'
  dateNaissance: string // "aaaa-mm-jj"
  /** true si on ne connaissait que l'âge (date = 1er janvier de l'année estimée) */
  dateApproximative?: boolean
  telephone: string // 10 chiffres, sans espaces
  profession: string
  commune: string
  quartier: string
  personneAPrevenir: { nom: string; telephone: string }
  modeAdmission: ModeAdmission
  assurance: Assurance | null
  pieceIdentite: PieceIdentite | null
  /** Photos (image JPEG en texte « data: ») */
  photo?: string
  photoDocument?: string
  /** Antécédents médicaux, chirurgicaux, allergies (rempli par le médecin) */
  antecedents?: string
  creeLe: string // date ISO
}

export type StatutRendezVous = 'a-venir' | 'confirme' | 'annule'

export type RendezVous = {
  _id: string // "rdv:2026-12-19T09:00:medecin:kone-awa"
  _rev?: string
  type: 'rendez-vous'
  patientId: string
  medecinId: string
  serviceId: string
  date: string // "aaaa-mm-jj"
  heure: string // "09:00"
  motif: string
  statut: StatutRendezVous
  /** Qui l'a programmé (« Accueil », « Dr KONÉ Awa ») */
  creePar?: string
  /** Rempli quand le patient est arrivé (tâche 2.4) */
  passageId?: string
}

export type Constantes = {
  temperature?: number // °C
  tensionSystolique?: number // mmHg (le 120 de 120/80)
  tensionDiastolique?: number // mmHg (le 80 de 120/80)
  frequenceCardiaque?: number // battements / min
  poids?: number // kg
  taille?: number // cm
  prisesLe?: string // date ISO
}

export type LigneOrdonnance = {
  medicament: string // "Paracétamol 1 g"
  posologie: string // "1 comprimé 3 fois par jour pendant 3 jours"
}

export type Consultation = {
  observations: string
  diagnostic: string
  examens: string[] // examens demandés
  traitement: LigneOrdonnance[]
  recommandations: string
  clotureeLe?: string // date ISO
}

export type StatutPassage = 'en-attente' | 'en-consultation' | 'termine'

/** Un passage = une venue du patient à la clinique (une ligne de la file d'attente). */
export type Passage = {
  _id: string // "passage:2026-12-19T10:05:00.000Z:MED-000002"
  _rev?: string
  type: 'passage'
  patientId: string
  date: string // "aaaa-mm-jj"
  heureArrivee: string // "10:05"
  avecRendezVous: boolean
  rendezVousId?: string
  motif: string
  symptomes: string[]
  serviceId: string
  medecinId: string
  statut: StatutPassage
  constantes: Constantes
  consultation?: Consultation
}

/** Garde le dernier numéro de dossier utilisé. */
export type Compteur = {
  _id: 'compteur:dossier'
  _rev?: string
  type: 'compteur'
  dernier: number
}

/** Liste d'assureurs modifiable dans Paramètres. */
export type ListeAssureurs = {
  _id: 'parametre:assureurs'
  _rev?: string
  type: 'parametre'
  liste: string[]
}

/** Destinataire d'une notification : l'accueil ou un médecin précis. */
export type Destinataire = 'accueil' | `medecin:${string}`

/** Notification interne (tâche 2.6). */
export type Notification = {
  _id: string // "notif:2026-12-19T10:05:00.000Z:abc"
  _rev?: string
  type: 'notification'
  pour: Destinataire
  de: string // « Dr KONÉ Awa », « Accueil », « MEDIGEST »
  genre: 'rdv-annule' | 'rdv-nouveau' | 'agenda-modifie' | 'resultat' | 'message'
  message: string
  lien?: string // page à ouvrir, ex. "/rendez-vous?date=2026-12-20"
  creeLe: string // date ISO
  lue: boolean
}

export type Document = Service | Notification | Medecin | Patient | RendezVous | Passage | Compteur | ListeAssureurs
