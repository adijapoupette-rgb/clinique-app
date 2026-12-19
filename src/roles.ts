// Rôles et droits : chaque rôle ne voit que les pages qui le concernent.
// Pour changer un droit, il suffit de modifier la liste ci-dessous.

export type Role = 'accueil' | 'medecin' | 'proprietaire'

export const ROLES: { role: Role; libelle: string; description: string }[] = [
  { role: 'accueil', libelle: 'Accueil', description: 'Admission, caisse, constantes, rendez-vous' },
  { role: 'medecin', libelle: 'Médecin', description: 'File d\'attente, consultations, ordonnances' },
  { role: 'proprietaire', libelle: 'Propriétaire', description: 'Recettes, rapports, paramètres' },
]

const DROITS: Record<Role, string[] | 'tout'> = {
  // L'accueil ne voit pas les consultations (diagnostic), ni les rapports, ni les paramètres.
  accueil: ['/', '/patients', '/rendez-vous', '/file-attente', '/dossiers', '/facturation', '/notifications'],
  // Le médecin ne voit pas la caisse, les rapports ni les paramètres.
  medecin: ['/', '/patients', '/rendez-vous', '/file-attente', '/consultations', '/examens', '/ordonnances', '/hospitalisations', '/dossiers', '/notifications'],
  proprietaire: 'tout',
}

/** Ce rôle a-t-il le droit d'ouvrir cette page ? */
export function peutVoir(role: Role, chemin: string): boolean {
  const droits = DROITS[role]
  // "/patients/MED-000001" suit les droits de "/patients"
  const rubrique = '/' + (chemin.split('/')[1] ?? '')
  return droits === 'tout' || droits.includes(rubrique)
}

export function libelleRole(role: Role): string {
  return ROLES.find((r) => r.role === role)?.libelle ?? role
}
