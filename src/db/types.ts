import type { Role } from '../roles'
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
  /** L'appareil qui a créé le dossier (pour régler un éventuel numéro en double) */
  appareil?: string
  /** Dossiers que l'accueil a déclarés « pas la même personne » à l'enregistrement */
  differentDe?: string[]
  /** Numéros des dossiers réunis dans celui-ci (on les retrouve encore par la recherche) */
  anciensNumeros?: string[]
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
  soins?: string[] // soins demandés (pansement, injection…)
  traitement: LigneOrdonnance[]
  recommandations: string
  clotureeLe?: string // date ISO
}

/** Ce pour quoi le patient vient (liste « Venu pour » de l'accueil). */
export type VenuPour = 'analyse' | 'radio' | 'soins' | 'controle' | 'consultation'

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
  /** Absent sur les anciens passages et les arrivées confirmées depuis l'agenda (= consultation) */
  venuPour?: VenuPour
  motif: string
  symptomes: string[]
  serviceId: string // vide pour une analyse, une radio ou un soin sans consultation
  medecinId: string // vide pour une analyse, une radio ou un soin sans consultation
  /** Analyse ou radio sans consultation : médecin de la clinique à prévenir du résultat */
  medecinAPrevenirId?: string
  statut: StatutPassage
  constantes: Constantes
  consultation?: Consultation
}

/** Garde le dernier numéro de dossier utilisé. */
/** Une série de numéros partagée entre les appareils. */
export type Serie = 'dossier' | 'recu'

/** Un « carnet » de 20 numéros réservé sur le relais par un appareil (voir src/db/carnets.ts). */
export type Carnet = {
  _id: string // "carnet:dossier:000002" = numéros 41 à 60
  _rev?: string
  type: 'carnet'
  serie: Serie
  bloc: number
  appareil: string
  le: string // date ISO
}

export type Compteur = {
  _id: 'compteur:dossier' | 'compteur:recu'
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
export type Destinataire = 'accueil' | 'laboratoire' | 'infirmier' | `medecin:${string}`

/** Notification interne (tâche 2.6). */
export type Notification = {
  _id: string // "notif:2026-12-19T10:05:00.000Z:abc"
  _rev?: string
  type: 'notification'
  pour: Destinataire
  de: string // « Dr KONÉ Awa », « Accueil », « MEDIGEST »
  genre: 'rdv-annule' | 'rdv-nouveau' | 'agenda-modifie' | 'resultat' | 'message' | 'conflit'
  message: string
  lien?: string // page à ouvrir, ex. "/rendez-vous?date=2026-12-20"
  creeLe: string // date ISO
  lue: boolean
}

export type Document = Compte | Service | Notification | Prestation | Acte | Paiement | DroitsCaisse | Cloture | Medecin | Patient | RendezVous | Passage | Compteur | Carnet | ListeAssureurs

// ---------- Étape 3 : caisse ----------

export type CategoriePrestation = 'consultation' | 'analyse' | 'imagerie' | 'soin' | 'autre'

/** Tâche 3.1 : une prestation et son prix (FCFA, entier). */
export type Prestation = {
  _id: string // "prestation:nfs"
  _rev?: string
  type: 'prestation'
  nom: string
  categorie: CategoriePrestation
  prix: number
  /** false si les assureurs ne la prennent pas en charge */
  couverte: boolean
  actif: boolean
}

/** Un acte = une prestation demandée pour un patient (consultation, examen, soin). Payé AVANT d'être fait. */
export type Acte = {
  _id: string // "acte:2026-12-19T10:05:00.000Z:MED-000002:nfs"
  _rev?: string
  type: 'acte'
  passageId: string
  patientId: string
  prestationId: string
  nom: string
  categorie: CategoriePrestation
  prix: number
  assureur?: string
  taux: number // % pris en charge (0 sans assurance)
  partAssureur: number
  partPatient: number
  statut: 'a-payer' | 'paye' | 'annule'
  paiementId?: string
  realise?: boolean // examen / soin fait
  /** Tâche « rôles » : résultat saisi par le laboratoire (ou note de l'infirmier) */
  resultat?: { texte: string; anormal: boolean; le: string; par: string }
  date: string // "aaaa-mm-jj"
  demandePar: string
}

export type ModePaiement = 'especes' | 'orange-money' | 'mtn-momo' | 'wave' | 'moov-money' | 'carte'

/** Tâches 3.2 / 3.3 : un encaissement (un reçu). */
export type Paiement = {
  _id: string // "paiement:2026-12-19T10:06:00.000Z:REC-000001"
  _rev?: string
  type: 'paiement'
  numeroRecu: string // "REC-000001"
  patientId: string
  acteIds: string[]
  lignes: { nom: string; prix: number; partAssureur: number; partPatient: number }[]
  totalPrix: number
  totalAssureur: number
  remise: number
  montantPaye: number // ce que le patient a payé (part patient − remise)
  assureur?: string
  mode: ModePaiement
  reference?: string // n° de transaction mobile money / carte
  recu?: number // espèces données par le patient
  caissier: string
  date: string // "aaaa-mm-jj"
  heure: string
  creeLe: string
  annulation?: { par: string; motif: string; le: string }
}

/** Tâche 3.5 : ce que l'accueil a le droit de faire à la caisse. */
export type DroitsCaisse = {
  _id: 'parametre:droits-caisse'
  _rev?: string
  type: 'parametre'
  encaisser: boolean
  annuler: boolean
  remise: boolean
}

/** Tâche 3.6 : clôture de caisse d'un caissier pour une journée. */
export type Cloture = {
  _id: string // "cloture:2026-12-19:Aminata:2026-12-19T18:00:00.000Z"
  _rev?: string
  type: 'cloture'
  date: string
  caissier: string
  parMode: Record<ModePaiement, number>
  attenduEspeces: number
  compteEspeces: number
  ecart: number // compté − attendu
  commentaire: string
  creeLe: string
}

// ---------- Étape 4 : comptes ----------

/** Tâche 4.3 : un compte utilisateur avec code PIN (le code n'est jamais gardé en clair). */
export type Compte = {
  _id: string // "compte:aminata-x1y2"
  _rev?: string
  type: 'compte'
  nom: string // nom affiché : « Aminata KOUASSI », « Dr KONÉ Awa », « Administrateur »
  nomFamille?: string // obligatoires pour les nouveaux comptes (pas pour les comptes d'essai)
  prenoms?: string
  telephone?: string
  role: Role // rôle principal
  roles?: Role[] // tous ses rôles (au moins le principal)
  medecinId?: string
  pin: string // empreinte SHA-256 du code
  actif: boolean
  /** Comptes des données d'essai (code 1234, affiché à l'écran) */
  essai?: boolean
  /** Code donné par l'administrateur : la personne doit choisir son propre code à la prochaine connexion */
  codeProvisoire?: boolean
}
