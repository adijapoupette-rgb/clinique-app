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
  { role: 'proprietaire', libelle: 'Administrateur', description: 'Recettes, prix, comptes, réglages' },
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
  // L'administrateur : la gestion (caisse, recettes, prix, comptes, réglages). Ni patients, ni file, ni contenu médical.
  proprietaire: ['/', '/facturation', '/rapports', '/parametres', '/notifications'],
}

/** Ce qu'on peut FAIRE (et pas seulement voir). Un seul endroit pour décider qui fait quoi. */
export type Action =
  | 'creerPatient' | 'modifierPatient' | 'enregistrerPassage'
  | 'programmerRdv' | 'confirmerArrivee' | 'annulerRdv' | 'saisirConstantes'

const ACTIONS: Record<Action, Role[]> = {
  // Créer ou modifier un patient, l'admettre (nouveau passage) : uniquement l'accueil.
  creerPatient: ['accueil'],
  modifierPatient: ['accueil'],
  enregistrerPassage: ['accueil'],
  // Prendre un RDV et confirmer l'arrivée : l'accueil. (Le médecin fixe le prochain RDV pendant la consultation.)
  programmerRdv: ['accueil'],
  confirmerArrivee: ['accueil'],
  // Annuler un RDV : l'accueil, ou le médecin pour son agenda (l'accueil est prévenue).
  annulerRdv: ['accueil', 'medecin'],
  // Constantes : l'accueil (petite clinique), l'infirmier, et le médecin peut les corriger.
  saisirConstantes: ['accueil', 'infirmier', 'medecin'],
}

/** Un de ses rôles permet-il cette action ? */
export function peutFaire(u: Pick<Utilisateur, 'role' | 'roles'> | null | undefined, action: Action): boolean {
  return rolesDe(u).some((r) => ACTIONS[action].includes(r))
}

/** Pages qui servent à une action précise : seul celui qui a le droit de l'action peut les ouvrir. */
const PAGES_ACTION: [RegExp, Action][] = [
  [/^\/patients\/nouveau$/, 'creerPatient'],
  [/^\/patients\/[^/]+\/modifier$/, 'modifierPatient'],
  [/^\/patients\/[^/]+\/fusionner$/, 'modifierPatient'],
  [/^\/patients\/[^/]+\/passage(\/[^/]+)?$/, 'enregistrerPassage'],
  [/^\/rendez-vous\/nouveau$/, 'programmerRdv'],
  [/^\/file-attente\/[^/]+\/constantes$/, 'saisirConstantes'],
]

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
  const action = PAGES_ACTION.find(([motif]) => motif.test(chemin))?.[1]
  if (action) return peutFaire(u, action)
  return rolesDe(u).some((r) => roleVoit(r, chemin))
}

/** Voit le contenu médical (diagnostic, résultats, ordonnances) : seulement le médecin. */
export const voitMedical = (u: Pick<Utilisateur, 'role' | 'roles'> | null | undefined) => aRole(u, 'medecin')

export function libelleRole(role: Role): string {
  return ROLES.find((r) => r.role === role)?.libelle ?? role
}

export const libelleRoles = (roles: Role[]) => roles.map(libelleRole).join(' + ')
