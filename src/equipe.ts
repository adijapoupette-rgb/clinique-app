// Services et médecins créés par l'administrateur (installation vide).
import type { Horaires, Medecin, Service } from './db/types'
import { nettoyerTelephone, slug, telephoneValide } from './utils/texte'

/** Horaires donnés à un nouveau médecin : du lundi au vendredi, 8 h – 16 h. Modifiables dans « Horaires des médecins ». */
export const HORAIRES_NOUVEAU_MEDECIN: Horaires = { jours: [1, 2, 3, 4, 5], debut: '08:00', fin: '16:00', pauseDebut: '12:00', pauseFin: '13:00', dureeRdv: 30 }

/** Services qu'on trouve dans la plupart des cliniques privées : l'administrateur coche ceux de sa clinique. */
export const SERVICES_COURANTS = [
  'Médecine générale', 'Pédiatrie', 'Gynécologie', 'Cardiologie', 'Pneumologie', 'Chirurgie générale',
  'Traumatologie', 'ORL', 'Ophtalmologie', 'Dermatologie', 'Gastro-entérologie', 'Urologie',
  'Neurologie', 'Diabétologie', 'Rhumatologie', 'Néphrologie', 'Dentaire', 'Kinésithérapie',
  'Imagerie médicale', 'Urgences',
]

/** Prépare un nouveau service. Lance une erreur en français si ce n'est pas possible. */
export function nouveauService(nom: string, existants: Service[]): Service {
  const propre = nom.trim().replace(/\s+/g, ' ')
  if (!propre) throw new Error('Écris le nom du service.')
  const id = `service:${slug(propre)}`
  if (existants.some((s) => s._id === id)) throw new Error('Ce service existe déjà.')
  return { _id: id, type: 'service', nom: propre }
}

export type SaisieMedecin = { titre: string; nom: string; prenoms: string; serviceId: string; telephone: string }

/** Prépare un nouveau médecin. Le nom est mis en majuscules. */
export function nouveauMedecin(s: SaisieMedecin, existants: Medecin[], services: Service[]): Medecin {
  const nom = s.nom.trim().replace(/\s+/g, ' ').toUpperCase()
  const prenoms = s.prenoms.trim().replace(/\s+/g, ' ')
  if (!nom) throw new Error('Écris le nom du médecin.')
  if (!prenoms) throw new Error('Écris les prénoms du médecin.')
  if (!services.some((x) => x._id === s.serviceId)) throw new Error('Choisis le service du médecin.')
  const telephone = nettoyerTelephone(s.telephone)
  if (!telephone) throw new Error('Écris le téléphone du médecin.')
  if (!telephoneValide(telephone)) throw new Error('Le téléphone doit avoir 10 chiffres.')
  const id = `medecin:${slug(`${nom} ${prenoms}`)}`
  if (existants.some((m) => m._id === id)) throw new Error('Ce médecin existe déjà.')
  return { _id: id, type: 'medecin', titre: s.titre.trim() || 'Dr', nom, prenoms, serviceId: s.serviceId, telephone, horaires: HORAIRES_NOUVEAU_MEDECIN }
}

/** Identité obligatoire d'un compte : nom, prénoms et téléphone. */
export type IdentiteCompte = { nomFamille: string; prenoms: string; telephone: string }

export function verifierIdentite(d: { nom: string; prenoms: string; telephone: string }): IdentiteCompte {
  const nomFamille = d.nom.trim().replace(/\s+/g, ' ').toUpperCase()
  const prenoms = d.prenoms.trim().replace(/\s+/g, ' ')
  if (!nomFamille) throw new Error('Écris le nom.')
  if (!prenoms) throw new Error('Écris les prénoms.')
  const telephone = nettoyerTelephone(d.telephone)
  if (!telephone) throw new Error('Écris le numéro de téléphone.')
  if (!telephoneValide(telephone)) throw new Error('Le téléphone doit avoir 10 chiffres.')
  return { nomFamille, prenoms, telephone }
}

/** Nom affiché d'un compte : « Aminata KOUASSI ». */
export const nomAffiche = (i: Pick<IdentiteCompte, 'nomFamille' | 'prenoms'>) => `${i.prenoms} ${i.nomFamille}`
