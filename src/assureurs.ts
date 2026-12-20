// Assurances proposées à l'accueil.
import type { Base } from './db/base'
import { enregistrer, obtenir } from './db/base'
import type { ListeAssureurs } from './db/types'

/**
 * Assureurs et gestionnaires de cartes santé courants en Côte d'Ivoire (liste à faire vérifier par la clinique).
 * Allianz et Sanlam ont fusionné (SanlamAllianz), mais les anciennes cartes portent encore leur nom.
 * MCI Care, Ascoma, Gras Savoye et Olea gèrent les cartes santé pour le compte d'assureurs.
 */
export const ASSUREURS_COURANTS = [
  'MUGEFCI', 'NSIA Assurances', 'SanlamAllianz', 'Allianz', 'Sanlam', 'AXA',
  'Atlantique Assurances', 'SUNU Assurances', 'Activa Assurances', 'Saar Assurances', 'Leadway Assurance',
  'Wafa Assurance', 'AMSA Assurances', 'GNA Assurances', 'Coris Assurances',
  'MCI Care', 'Ascoma', 'Gras Savoye', 'Olea',
]

const cle = (n: string) => n.trim().toLowerCase()

/** Liste affichée : les assureurs courants + ceux ajoutés par la clinique, sans doublon, par ordre alphabétique. */
export function listeAssureurs(ajoutes: string[] = []): string[] {
  const vus = new Map<string, string>()
  for (const a of [...ASSUREURS_COURANTS, ...ajoutes]) if (a.trim() && !vus.has(cle(a))) vus.set(cle(a), a.trim())
  return [...vus.values()].sort((a, b) => a.localeCompare(b, 'fr'))
}

/** Une assurance tapée à la main (« Autre assurance ») est gardée pour les prochains patients. */
export async function memoriserAssureur(db: Base, nom: string): Promise<void> {
  if (!nom.trim() || ASSUREURS_COURANTS.some((a) => cle(a) === cle(nom))) return
  const doc = (await obtenir<ListeAssureurs>(db, 'parametre:assureurs')) ?? { _id: 'parametre:assureurs', type: 'parametre', liste: [] }
  if (doc.liste.some((a) => cle(a) === cle(nom))) return
  await enregistrer(db, { ...doc, liste: [...doc.liste, nom.trim()] })
}
