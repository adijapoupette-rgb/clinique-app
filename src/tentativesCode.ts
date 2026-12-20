// Revue de sécurité du 20/12/2026 : on limite les essais de code PIN.
// Sans limite, quelqu'un pourrait essayer les 10 000 codes à 4 chiffres un par un.
// Après 5 codes faux de suite, le compte est bloqué 1 minute sur cet appareil,
// puis 2, 4, 8 minutes… (au plus 15 minutes) à chaque nouveau code faux.

export const ESSAIS_AUTORISES = 5
const ATTENTE_MS = 60 * 1000
const ATTENTE_MAX_MS = 15 * 60 * 1000
const CLE = 'medigest-essais-code'

type Etat = { echecs: number; bloqueJusqua?: number }
type Tous = Record<string, Etat>

function lireTous(): Tous {
  try {
    return JSON.parse(localStorage.getItem(CLE) ?? '{}') as Tous
  } catch {
    return {}
  }
}

function ecrireTous(t: Tous) {
  try {
    localStorage.setItem(CLE, JSON.stringify(t))
  } catch {
    /* stockage indisponible */
  }
}

/** Temps d'attente restant (en ms) avant de pouvoir retaper le code de ce compte. 0 = on peut essayer. */
export function attenteRestante(compteId: string, maintenant = Date.now()): number {
  const fin = lireTous()[compteId]?.bloqueJusqua ?? 0
  return Math.max(0, fin - maintenant)
}

/** À appeler après un code faux. Renvoie le temps d'attente imposé (0 si pas encore bloqué). */
export function noterEchec(compteId: string, maintenant = Date.now()): number {
  const tous = lireTous()
  const echecs = (tous[compteId]?.echecs ?? 0) + 1
  const etat: Etat = { echecs }
  let attente = 0
  if (echecs >= ESSAIS_AUTORISES) {
    attente = Math.min(ATTENTE_MS * 2 ** (echecs - ESSAIS_AUTORISES), ATTENTE_MAX_MS)
    etat.bloqueJusqua = maintenant + attente
  }
  ecrireTous({ ...tous, [compteId]: etat })
  return attente
}

/** À appeler après un bon code : on remet le compteur à zéro. */
export function noterReussite(compteId: string) {
  const tous = lireTous()
  delete tous[compteId]
  ecrireTous(tous)
}

/** « 1 minute », « 4 minutes », « 30 secondes » */
export function texteAttente(ms: number): string {
  const s = Math.ceil(ms / 1000)
  if (s < 60) return `${s} seconde${s > 1 ? 's' : ''}`
  const m = Math.ceil(s / 60)
  return `${m} minute${m > 1 ? 's' : ''}`
}
