// Rôles et droits, selon le principe « need to know » : chacun ne voit que ce dont il a besoin.
// Un compte peut avoir plusieurs rôles (petite clinique) : il voit alors l'ensemble de leurs pages.
// Pour changer un droit, il suffit de modifier la liste ci-dessous.
import type { Utilisateur } from './utilisateur'

export type Role = 'accueil' | 'medecin' | 'laboratoire' | 'infirmier' | 'proprietaire'

export const ROLES: { role: Role; libelle: string; description: string }[] = [
  { role: 'accueil', libelle: 'Accueil', description: 'Admission, caisse, rendez-vous, suivi des patients' },
  { role: 'medecin', libelle: 'Médecin', description: 'File d\'attente, consultations, ordonnances' },
  { role: 'laboratoire', libelle: 'Laboratoire', description: 'Examens à faire, saisie des résultats' },
  { role: 'infirmier', libelle: 'Infirmier', description: 'Constantes, soins à faire' },
  { role: 'proprietaire', libelle: 'Propriétaire', description: 'Recettes, prix, comptes, réglages' },
]

const DROITS: Record<Role, string[]> = {
  // Coordination : tous les patients, la file, les RDV, la caisse. Pas de contenu médical, ni rapports, ni réglages.
  accueil: ['/', '/patients', '/rendez-vous', '/file-attente', '/dossiers', '/facturation', '/notifications'],
  // Le médecin : ses patients et le médical. Pas de caisse, ni rapports, ni réglages.
  medecin: ['/', '/patients', '/rendez-vous', '/file-attente', '/consultations', '/examens', '/ordonnances', '/hospitalisations', '/dossiers', '/notifications'],
  // Le laboratoire : seulement les examens payés à faire et leurs résultats.
  laboratoire: ['/', '/laboratoire', '/notifications'],
  // L'infirmier / aide-soignant : constantes de la file du jour et soins payés à faire.
  infirmier: ['/', '/file-attente', '/soins', '/notifications'],
  // Le propriétaire / admin : la gestion (recettes, prix, comptes, réglages), sans le contenu médical.
  proprietaire: ['/', '/patients', '/rendez-vous', '/file-attente', '/dossiers', '/facturation', '/rapports', '/parametres', '/notifications'],
}

/** Tous les rôles d'un utilisateur. */
export function rolesDe(u: Pick<Utilisateur, 'role' | 'roles'> | null | undefined): Role[] {
  if (!u) return []
  return u.roles?.length ? u.roles : [u.role]
}

/** L'utilisateur a-t-il ce rôle (parmi les siens) ? */
export const aRole = (u: Pick<Utilisateur, 'role' | 'roles'> | null | undefined, r: Role) => rolesDe(u).includes(r)

/** Ce rôle a-t-il le droit d'ouvrir cette page ? */
export function roleVoit(role: Role, chemin: string): boolean {
  // "/patients/MED-000001" suit les droits de "/patients"
  const rubrique = '/' + (chemin.split('/')[1] ?? '')
  return DROITS[role].includes(rubrique)
}

/** Un de ses rôles permet-il d'ouvrir cette page ? */
export function peutVoir(u: Pick<Utilisateur, 'role' | 'roles'> | null | undefined, chemin: string): boolean {
  return rolesDe(u).some((r) => roleVoit(r, chemin))
}

/** Voit le contenu médical (diagnostic, résultats, ordonnances) : seulement le médecin. */
export const voitMedical = (u: Pick<Utilisateur, 'role' | 'roles'> | null | undefined) => aRole(u, 'medecin')

export function libelleRole(role: Role): string {
  return ROLES.find((r) => r.role === role)?.libelle ?? role
}

export const libelleRoles = (roles: Role[]) => roles.map(libelleRole).join(' + ')
