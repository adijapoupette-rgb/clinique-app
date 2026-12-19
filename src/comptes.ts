// Tâche 4.3 : comptes utilisateurs avec code PIN.
// Le code n'est jamais enregistré tel quel : on garde seulement son « empreinte » (SHA-256).
import type { Compte, Medecin } from './db/types'
import type { Utilisateur } from './utilisateur'
import { slug } from './utils/texte'

/** Les comptes des données d'essai ont tous ce code, affiché sur l'écran de connexion. */
export const CODE_ESSAI = '1234'
const MARQUE_ESSAI = 'essai'

/** Un code PIN : 4 à 6 chiffres. Renvoie un message d'erreur ou null. */
export function verifierCode(code: string): string | null {
  if (!/^\d{4,6}$/.test(code)) return 'Le code doit avoir 4 à 6 chiffres.'
  if (/^(\d)\1+$/.test(code)) return 'Choisis un code moins simple (pas 4 fois le même chiffre).'
  return null
}

async function sha256(texte: string): Promise<string> {
  const octets = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte))
  return [...new Uint8Array(octets)].map((o) => o.toString(16).padStart(2, '0')).join('')
}

/** Empreinte du code, liée au compte (deux comptes avec le même code n'ont pas la même empreinte). */
export const empreinteCode = (compteId: string, code: string) => sha256(`medigest:${compteId}:${code}`)

export async function codeCorrect(compte: Pick<Compte, '_id' | 'pin'>, code: string): Promise<boolean> {
  if (compte.pin === MARQUE_ESSAI) return code === CODE_ESSAI
  return (await empreinteCode(compte._id, code)) === compte.pin
}

export function nouvelIdCompte(nom: string): string {
  return `compte:${slug(nom) || 'agent'}-${Math.random().toString(36).slice(2, 6)}`
}

export async function creerCompte(d: { nom: string; role: Compte['role']; medecinId?: string; code: string }): Promise<Compte> {
  const _id = nouvelIdCompte(d.nom)
  return { _id, type: 'compte', nom: d.nom.trim(), role: d.role, medecinId: d.medecinId, pin: await empreinteCode(_id, d.code), actif: true }
}

/** Comptes des données d'essai (code 1234) : propriétaire, deux agents d'accueil, chaque médecin. */
export function comptesEssai(medecins: Medecin[]): Compte[] {
  const essai = (id: string, nom: string, role: Compte['role'], medecinId?: string): Compte =>
    ({ _id: `compte:${id}`, type: 'compte', nom, role, medecinId, pin: MARQUE_ESSAI, actif: true, essai: true })
  return [
    essai('proprietaire', 'Propriétaire', 'proprietaire'),
    essai('aminata', 'Aminata', 'accueil'),
    essai('fatou', 'Fatou', 'accueil'),
    ...medecins.map((m) => essai(m._id.replace('medecin:', 'medecin-'), `${m.titre} ${m.nom} ${m.prenoms}`, 'medecin', m._id)),
  ]
}

export function utilisateurDuCompte(c: Compte): Utilisateur {
  return { role: c.role, nom: c.nom, medecinId: c.medecinId, compteId: c._id }
}

/** On ne peut pas désactiver le dernier propriétaire (sinon plus personne ne gère les comptes). */
export function peutDesactiver(c: Compte, tous: Compte[]): boolean {
  if (c.role !== 'proprietaire') return true
  return tous.filter((x) => x.role === 'proprietaire' && x.actif).length > 1
}
