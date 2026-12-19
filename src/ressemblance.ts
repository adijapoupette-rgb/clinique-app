// Aide n° 1 : retrouver un patient même si son nom est écrit autrement
// (« Kwasi Aïa » = « KOUASSI Aya », « Watara » = « OUATTARA », « Nguessan » = « N'GUESSAN »).
// Tout se calcule sur l'appareil, sans internet.
import type { Patient } from './db/types'
import { normaliser } from './utils/texte'

/**
 * « Clé de son » d'un mot : deux orthographes qui se prononcent pareil donnent la même clé.
 * Règles simples adaptées aux noms ivoiriens et français.
 */
export function cleSon(mot: string): string {
  let m = normaliser(mot).replace(/[^a-z]/g, '')
  if (!m) return ''
  m = m
    .replace(/ph/g, 'f')
    .replace(/qu/g, 'k')
    .replace(/gu(?=[eiy])/g, 'g')
    .replace(/c(?=[eiy])/g, 's')
    .replace(/ck|c|q/g, 'k')
    .replace(/dj/g, 'j')
    .replace(/tch/g, 'ch')
    .replace(/ou|w/g, 'u')
    .replace(/y/g, 'i')
    .replace(/z/g, 's')
    .replace(/(?<!c)h/g, '') // h muet (Yaho = Yao), sauf « ch »
    .replace(/(.)\1+/g, '$1') // lettres doublées (Kouassi = Kouasi)
  // Fins muettes : Konet = Kone, Bamba = Bambah, Traore = Traoré
  m = m.replace(/(?<=..)(e|es|s|t|x|d)$/, '')
  return m
}

/** Nombre de lettres à changer pour passer d'un mot à l'autre. */
export function distance(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    let precedent = d[0]
    d[0] = i
    for (let j = 1; j <= b.length; j++) {
      const temp = d[j]
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, precedent + (a[i - 1] === b[j - 1] ? 0 : 1))
      precedent = temp
    }
  }
  return d[b.length]
}

/** Deux mots se ressemblent : même son, ou une seule faute de frappe sur un mot assez long. */
export function motsProches(a: string, b: string): boolean {
  const ca = cleSon(a)
  const cb = cleSon(b)
  if (!ca || !cb) return false
  if (ca === cb) return true
  return Math.min(ca.length, cb.length) >= 4 && distance(ca, cb) <= 1
}

const mots = (t: string) => normaliser(t).replace(/[^a-z' -]/g, ' ').split(/[\s'-]+/).filter((m) => m.length >= 2)

/**
 * Deux identités se ressemblent : au moins 2 mots proches (nom + un prénom),
 * dans n'importe quel ordre.
 */
export function identitesProches(a: string, b: string): boolean {
  const ma = mots(a)
  const mb = [...mots(b)]
  let communs = 0
  for (const x of ma) {
    const i = mb.findIndex((y) => motsProches(x, y))
    if (i >= 0) {
      communs++
      mb.splice(i, 1)
    }
  }
  return communs >= 2
}

/**
 * Recherche « orthographe proche » : chaque mot tapé ressemble à un mot du nom du patient
 * (ou en est le début, pour un nom pas fini de taper).
 */
export function rechercheProche(patients: Patient[], requete: string): Patient[] {
  const q = mots(requete)
  if (q.length === 0 || q.join('').length < 3) return []
  return patients.filter((p) => {
    const nomsPatient = mots(`${p.nom} ${p.prenoms}`)
    return q.every((x) => nomsPatient.some((y) => motsProches(x, y) || (cleSon(x).length >= 3 && cleSon(y).startsWith(cleSon(x)))))
  })
}
