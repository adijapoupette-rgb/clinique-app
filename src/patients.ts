// Recherche de patients et détection des doublons.
import type { ModeAdmission, Patient } from './db/types'
import { identitesProches } from './ressemblance'
import { calculerAge, chiffres, dateDepuisAge, normaliser, nettoyerTelephone, telephoneValide } from './utils/texte'

export const nomComplet = (p: Pick<Patient, 'nom' | 'prenoms'>) => `${p.nom} ${p.prenoms}`

/**
 * Recherche par téléphone, nom/prénoms ou n° de dossier.
 * - des chiffres → téléphone (début ou partie) ou n° de dossier
 * - du texte → tous les mots doivent se trouver dans « nom prénoms »
 */
export function rechercherPatients(patients: Patient[], requete: string): Patient[] {
  const q = normaliser(requete)
  if (!q) return []

  const qChiffres = chiffres(q)
  const queDesChiffres = /^[\d\s+]+$/.test(q)
  if (queDesChiffres && qChiffres.length >= 2) {
    const tel = nettoyerTelephone(q)
    const fin = qChiffres.padStart(6, '0')
    return patients.filter((p) => p.telephone.includes(tel) || p.numeroDossier.endsWith(fin) || !!p.anciensNumeros?.some((a) => a.endsWith(fin)))
  }

  if (/^med-?\d+$/.test(q)) {
    const n = chiffres(q)
    return patients.filter((p) => p.numeroDossier.endsWith(n.padStart(6, '0')) || !!p.anciensNumeros?.some((a) => a.endsWith(n.padStart(6, '0'))))
  }

  const mots = q.split(' ')
  return patients.filter((p) => {
    const texte = normaliser(`${p.nom} ${p.prenoms} ${p.numeroDossier}`)
    return mots.every((m) => texte.includes(m))
  })
}

/**
 * Patients qui ressemblent à celui qu'on va créer (anti-doublon) :
 * même téléphone, ou mêmes nom et prénoms (sans tenir compte des accents ni de l'ordre),
 * ou même nom et même date de naissance,
 * ou nom et prénom qui se prononcent pareil (« Kwasi Aïa » = « KOUASSI Aya »).
 */
export function doublonsPossibles(
  patients: Patient[],
  nouveau: { nom: string; prenoms: string; telephone: string; dateNaissance?: string },
): Patient[] {
  const tel = nettoyerTelephone(nouveau.telephone)
  const mots = (t: string) => normaliser(t).split(' ').filter(Boolean).sort().join(' ')
  const identite = mots(`${nouveau.nom} ${nouveau.prenoms}`)
  const nom = normaliser(nouveau.nom)

  return patients.filter((p) => {
    if (tel.length === 10 && p.telephone === tel) return true
    if (identite && mots(`${p.nom} ${p.prenoms}`) === identite) return true
    if (nom && nouveau.dateNaissance && normaliser(p.nom) === nom && p.dateNaissance === nouveau.dateNaissance) return true
    if (nouveau.prenoms.trim() && identitesProches(`${nouveau.nom} ${nouveau.prenoms}`, `${p.nom} ${p.prenoms}`)) return true
    return false
  })
}

/**
 * Doublons presque sûrs, signalés après la synchronisation entre postes : même identité
 * (même nom et prénoms, ou qui se prononcent pareil) ET même téléphone ou même date de naissance.
 * Plus strict que doublonsPossibles : une mère et son enfant partagent souvent le même téléphone.
 */
export function doublonsProbables(patients: Patient[], p: Patient): Patient[] {
  const mots = (t: string) => normaliser(t).split(' ').filter(Boolean).sort().join(' ')
  const identite = mots(`${p.nom} ${p.prenoms}`)
  return patients.filter((q) => {
    if (q._id === p._id || p.differentDe?.includes(q._id) || q.differentDe?.includes(p._id)) return false
    const memeNom = mots(`${q.nom} ${q.prenoms}`) === identite || identitesProches(`${p.nom} ${p.prenoms}`, `${q.nom} ${q.prenoms}`)
    const memeTel = p.telephone.length === 10 && q.telephone === p.telephone
    const memeNaissance = !!p.dateNaissance && !p.dateApproximative && !q.dateApproximative && q.dateNaissance === p.dateNaissance
    return memeNom && (memeTel || memeNaissance)
  })
}

// ---------- Formulaire patient (tâches 1.4 et 1.5) ----------

export const TYPES_PIECE = ['CNI', 'Passeport', 'Permis de conduire', 'Carte consulaire', 'Attestation d\'identité', 'Autre']

export type FormulairePatient = {
  nom: string
  prenoms: string
  sexe: 'F' | 'M' | ''
  connaitDate: boolean
  dateNaissance: string // "aaaa-mm-jj"
  age: string
  telephone: string
  profession: string
  commune: string
  quartier: string
  prevenirNom: string
  prevenirTelephone: string
  modeAdmission: ModeAdmission | ''
  assureur: string
  numeroCarte: string
  taux: string
  typePiece: string
  numeroPiece: string
  photo?: string
  photoDocument?: string
}

export const FORMULAIRE_VIDE: FormulairePatient = {
  nom: '', prenoms: '', sexe: '', connaitDate: true, dateNaissance: '', age: '', telephone: '', profession: '', commune: '', quartier: '',
  prevenirNom: '', prevenirTelephone: '', modeAdmission: '', assureur: '', numeroCarte: '', taux: '', typePiece: 'CNI', numeroPiece: '',
}

export function formulaireDepuisPatient(p: Patient): FormulairePatient {
  return {
    nom: p.nom, prenoms: p.prenoms, sexe: p.sexe,
    connaitDate: !p.dateApproximative, dateNaissance: p.dateNaissance, age: String(calculerAge(p.dateNaissance) ?? ''),
    telephone: p.telephone, profession: p.profession, commune: p.commune, quartier: p.quartier,
    prevenirNom: p.personneAPrevenir.nom, prevenirTelephone: p.personneAPrevenir.telephone,
    modeAdmission: p.modeAdmission,
    assureur: p.assurance?.assureur ?? '', numeroCarte: p.assurance?.numeroCarte ?? '', taux: p.assurance ? String(p.assurance.taux) : '',
    typePiece: p.pieceIdentite?.type ?? 'CNI', numeroPiece: p.pieceIdentite?.numero ?? '',
    photo: p.photo, photoDocument: p.photoDocument,
  }
}

/** Vérifie le formulaire. Renvoie les erreurs par champ (objet vide = tout est bon). */
export function verifierFormulaire(f: FormulairePatient, aujourdhui = new Date()): Partial<Record<keyof FormulairePatient, string>> {
  const e: Partial<Record<keyof FormulairePatient, string>> = {}
  if (!f.nom.trim()) e.nom = 'Le nom est obligatoire'
  if (!f.prenoms.trim()) e.prenoms = 'Les prénoms sont obligatoires'
  if (!f.sexe) e.sexe = 'Choisis le sexe'
  if (f.connaitDate) {
    const age = calculerAge(f.dateNaissance, aujourdhui)
    if (age === null) e.dateNaissance = 'Date de naissance obligatoire (ou choisis « Âge seulement »)'
    else if (age < 0 || age > 120) e.dateNaissance = 'Date de naissance impossible'
  } else {
    const age = Number(f.age)
    if (!f.age.trim() || !Number.isInteger(age) || age < 0 || age > 120) e.age = 'Âge entre 0 et 120 ans'
  }
  if (!telephoneValide(f.telephone)) e.telephone = 'Téléphone à 10 chiffres (ex. 07 07 12 34 56)'
  if (f.prevenirTelephone.trim() && !telephoneValide(f.prevenirTelephone)) e.prevenirTelephone = 'Téléphone à 10 chiffres'
  if (!f.modeAdmission) e.modeAdmission = 'Choisis le document présenté'
  if (f.modeAdmission === 'assurance') {
    if (!f.assureur.trim()) e.assureur = 'Choisis l\'assureur'
    if (!f.numeroCarte.trim()) e.numeroCarte = 'N° de carte obligatoire'
    const taux = Number(f.taux)
    if (!f.taux.trim() || !Number.isFinite(taux) || taux < 0 || taux > 100) e.taux = 'Taux entre 0 et 100 %'
  }
  if (f.modeAdmission === 'piece' && !f.numeroPiece.trim()) e.numeroPiece = 'N° de la pièce obligatoire'
  return e
}

/** Construit le patient à enregistrer à partir du formulaire (déjà vérifié). */
export function patientDepuisFormulaire(
  f: FormulairePatient,
  base: { _id: string; numeroDossier: string; creeLe: string; _rev?: string; antecedents?: string; appareil?: string },
  aujourdhui = new Date(),
): Patient {
  const mode = f.modeAdmission || 'aucun'
  return {
    ...base,
    type: 'patient',
    nom: f.nom.trim().toUpperCase(),
    prenoms: f.prenoms.trim().replace(/\s+/g, ' '),
    sexe: f.sexe as 'F' | 'M',
    dateNaissance: f.connaitDate ? f.dateNaissance : dateDepuisAge(Number(f.age), aujourdhui),
    dateApproximative: !f.connaitDate,
    telephone: nettoyerTelephone(f.telephone),
    profession: f.profession.trim(),
    commune: f.commune.trim(),
    quartier: f.quartier.trim(),
    personneAPrevenir: { nom: f.prevenirNom.trim(), telephone: nettoyerTelephone(f.prevenirTelephone) },
    modeAdmission: mode,
    assurance: mode === 'assurance' ? { assureur: f.assureur.trim(), numeroCarte: f.numeroCarte.trim(), taux: Number(f.taux) } : null,
    pieceIdentite: mode === 'piece' ? { type: f.typePiece, numero: f.numeroPiece.trim() } : null,
    photo: f.photo,
    photoDocument: mode === 'aucun' ? undefined : f.photoDocument,
  }
}
