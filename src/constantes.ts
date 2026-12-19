// Tâche 1.8 : constantes vitales, IMC et alertes.
// Seuils pour l'adulte (15 ans et plus). Chez l'enfant, seule la température est contrôlée.
import type { Constantes } from './db/types'

export type CleConstante = 'temperature' | 'tension' | 'frequenceCardiaque' | 'imc'

/** IMC = poids (kg) / taille (m)², arrondi à 1 décimale. */
export function calculerImc(poids?: number, taille?: number): number | null {
  if (!poids || !taille) return null
  const m = taille / 100
  return Math.round((poids / (m * m)) * 10) / 10
}

export function interpreterImc(imc: number): string {
  if (imc < 18.5) return 'Maigreur'
  if (imc < 25) return 'Normal'
  if (imc < 30) return 'Surpoids'
  return 'Obésité'
}

/** Les valeurs anormales, avec un message court. Clé = constante concernée. */
export function alertesConstantes(c: Constantes, age: number | null): Partial<Record<CleConstante, string>> {
  const a: Partial<Record<CleConstante, string>> = {}
  const adulte = age === null || age >= 15

  if (c.temperature !== undefined) {
    if (c.temperature >= 39.5) a.temperature = 'Forte fièvre'
    else if (c.temperature >= 38) a.temperature = 'Fièvre'
    else if (c.temperature < 35.5) a.temperature = 'Température basse'
  }

  if (adulte) {
    const s = c.tensionSystolique
    const d = c.tensionDiastolique
    if (s !== undefined || d !== undefined) {
      if ((s ?? 0) >= 180 || (d ?? 0) >= 110) a.tension = 'Tension très élevée'
      else if ((s ?? 0) >= 140 || (d ?? 0) >= 90) a.tension = 'Tension élevée'
      else if ((s !== undefined && s < 90) || (d !== undefined && d < 60)) a.tension = 'Tension basse'
    }

    const fc = c.frequenceCardiaque
    if (fc !== undefined) {
      if (fc > 100) a.frequenceCardiaque = 'Pouls rapide'
      else if (fc < 50) a.frequenceCardiaque = 'Pouls lent'
    }

    const imc = calculerImc(c.poids, c.taille)
    if (imc !== null && (imc < 18.5 || imc >= 30)) a.imc = interpreterImc(imc)
  }
  return a
}

/** Limites de saisie (au-delà, c'est sûrement une faute de frappe). */
export const LIMITES: Record<Exclude<keyof Constantes, 'prisesLe'>, [number, number]> = {
  temperature: [30, 45],
  tensionSystolique: [50, 260],
  tensionDiastolique: [30, 160],
  frequenceCardiaque: [20, 250],
  poids: [0.5, 300],
  taille: [30, 250],
}

/** Les valeurs hors limites (probables fautes de frappe). */
export function valeursImpossibles(c: Constantes): (keyof typeof LIMITES)[] {
  return (Object.keys(LIMITES) as (keyof typeof LIMITES)[]).filter((k) => {
    const v = c[k]
    return v !== undefined && (v < LIMITES[k][0] || v > LIMITES[k][1])
  })
}

export const constantesVides = (c: Constantes) => (Object.keys(LIMITES) as (keyof typeof LIMITES)[]).every((k) => c[k] === undefined)
