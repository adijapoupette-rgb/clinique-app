// Tâche 4.3 : comptes utilisateurs avec code PIN.
// Le code n'est jamais enregistré tel quel : on garde seulement son « empreinte » (SHA-256).
import type { Compte, Medecin } from './db/types'
import type { Role } from './roles'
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

/** Tous les rôles d'un compte (anciens comptes : seulement le rôle principal). */
export const rolesDuCompte = (c: Pick<Compte, 'role' | 'roles'>): Role[] => (c.roles?.length ? c.roles : [c.role])

/**
 * Nouveau compte créé par l'administrateur : le code qu'il donne est PROVISOIRE.
 * À sa première connexion, la personne choisit son propre code, que l'administrateur ne connaît pas.
 * (provisoire = false seulement pour le tout premier compte, créé par l'administrateur pour lui-même.)
 */
export async function creerCompte(d: {
  nom: string; roles: Role[]; medecinId?: string; code: string; provisoire?: boolean
  nomFamille?: string; prenoms?: string; telephone?: string
}): Promise<Compte> {
  if (!d.roles.length) throw new Error('Choisis au moins un rôle.')
  const _id = nouvelIdCompte(d.nom)
  return {
    _id, type: 'compte', nom: d.nom.trim(), nomFamille: d.nomFamille, prenoms: d.prenoms, telephone: d.telephone,
    role: d.roles[0], roles: d.roles, medecinId: d.medecinId,
    pin: await empreinteCode(_id, d.code), actif: true, codeProvisoire: d.provisoire ?? true,
  }
}

/** Code oublié : l'administrateur donne un nouveau code provisoire. L'ancien code n'est jamais visible. */
export async function reinitialiserCode(c: Compte, codeProvisoire: string): Promise<Compte> {
  const e = verifierCode(codeProvisoire)
  if (e) throw new Error(e)
  return { ...c, pin: await empreinteCode(c._id, codeProvisoire), codeProvisoire: true, essai: false }
}

/** La personne choisit son propre code (première connexion, ou « Changer mon code »). */
export async function choisirSonCode(c: Compte, ancien: string, nouveau: string, confirmation: string): Promise<Compte> {
  if (!(await codeCorrect(c, ancien))) throw new Error('Le code actuel est faux.')
  const e = verifierCode(nouveau)
  if (e) throw new Error(e)
  if (nouveau !== confirmation) throw new Error('Les deux codes ne sont pas pareils. Recommence.')
  if (nouveau === ancien) throw new Error('Choisis un code différent de l\'ancien.')
  return { ...c, pin: await empreinteCode(c._id, nouveau), codeProvisoire: false, essai: false }
}

/** Comptes des données d'essai (code 1234) : administrateur, accueil, laboratoire, infirmière, chaque médecin.
 *  Fatou montre un compte à deux rôles (accueil + infirmière), courant dans une petite clinique. */
export function comptesEssai(medecins: Medecin[]): Compte[] {
  const essai = (id: string, nom: string, roles: Role[], medecinId?: string): Compte =>
    ({ _id: `compte:${id}`, type: 'compte', nom, role: roles[0], roles, medecinId, pin: MARQUE_ESSAI, actif: true, essai: true })
  return [
    essai('proprietaire', 'Administrateur', ['proprietaire']),
    essai('aminata', 'Aminata', ['accueil']),
    essai('fatou', 'Fatou', ['accueil', 'infirmier']),
    essai('adjoua', 'Adjoua', ['laboratoire']),
    essai('rose', 'Rose', ['infirmier']),
    ...medecins.map((m) => essai(m._id.replace('medecin:', 'medecin-'), `${m.titre} ${m.nom} ${m.prenoms}`, ['medecin'], m._id)),
  ]
}

/** Connexion : le rôle choisi sur l'écran « Je suis » devient le rôle principal (sa page d'accueil). */
export function utilisateurDuCompte(c: Compte, roleChoisi?: Role): Utilisateur {
  const roles = rolesDuCompte(c)
  const role = roleChoisi && roles.includes(roleChoisi) ? roleChoisi : roles[0]
  return { role, roles, nom: c.nom, medecinId: c.medecinId, compteId: c._id }
}

/** On ne peut pas désactiver le dernier administrateur (sinon plus personne ne gère les comptes). */
export function peutDesactiver(c: Compte, tous: Compte[]): boolean {
  const proprio = (x: Compte) => rolesDuCompte(x).includes('proprietaire')
  if (!proprio(c)) return true
  return tous.filter((x) => proprio(x) && x.actif).length > 1
}
