// Aide n° 2 : contrôle de l'ordonnance pendant que le médecin l'écrit.
// Signale : allergie connue, médicament en double, association à risque, dose trop forte
// (enfant : selon le poids), âge ou grossesse. C'est une AIDE : le médecin décide toujours.
import type { LigneOrdonnance } from './db/types'
import { ALLERGIES, INTERACTIONS, MEDICAMENTS, type Classe, type Gravite, type Medicament } from './medicaments'
import { normaliser } from './utils/texte'

export type AlerteOrdonnance = { gravite: Gravite | 'info'; message: string; lignes: number[] }

export type ContexteOrdonnance = {
  age: number | null
  poids?: number
  enceinte: boolean
  /** Antécédents du patient (texte libre, où le médecin note les allergies) */
  antecedents: string
}

const texteSimple = (t: string) => ` ${normaliser(t).replace(/[^a-z0-9]+/g, ' ').trim()} `

/** Reconnaît le médicament d'une ligne (« Doliprane 500 mg » → paracétamol). */
export function reconnaitre(texte: string): Medicament | null {
  const t = texteSimple(texte)
  let meilleur: { m: Medicament; longueur: number } | null = null
  for (const m of MEDICAMENTS) {
    for (const nom of m.noms) {
      const n = texteSimple(nom)
      if (t.includes(n) && (!meilleur || n.length > meilleur.longueur)) meilleur = { m, longueur: n.length }
    }
  }
  return meilleur?.m ?? null
}

const nombre = (s: string) => {
  const t = s.trim()
  if (t === '1/2' || t === '½') return 0.5
  if (t === '1/4' || t === '¼') return 0.25
  const mots: Record<string, number> = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4 }
  return mots[t] ?? Number(t.replace(',', '.'))
}

/** Dosage écrit sur la ligne : « 500 mg » → 500 mg par unité ; « 250 mg/5 ml » → 50 mg par ml. */
export function dosage(medicament: string): { mgParUnite?: number; mgParMl?: number } {
  const m = normaliser(medicament).match(/(\d+(?:[.,]\d+)?)\s*(mg|g|mcg|µg)\b(?:\s*\/\s*(\d+(?:[.,]\d+)?)?\s*ml)?/)
  if (!m) return {}
  const facteur = m[2] === 'g' ? 1000 : m[2] === 'mg' ? 1 : 0.001
  const mg = nombre(m[1]) * facteur
  if (m[0].includes('ml')) return { mgParMl: mg / (m[3] ? nombre(m[3]) : 1) }
  return { mgParUnite: mg }
}

/** Nombre de prises par jour : « 3 fois par jour », « 2x/j », « matin et soir », « toutes les 8 h ». */
export function prisesParJour(posologie: string): number | null {
  const p = normaliser(posologie)
  let m = p.match(/(\d+)\s*(fois|x)\s*(par|\/)?\s*(jour|j)\b/) ?? p.match(/x\s*(\d+)\s*(par|\/)\s*(jour|j)\b/) ?? p.match(/(?<![\d,.])(\d+)\s*\/\s*(jour|j)\b/)
  if (m) return Number(m[1])
  m = p.match(/toutes les (\d+)\s*h/)
  if (m) return Math.floor(24 / Number(m[1]))
  const moments = ['matin', 'midi', 'soir', 'coucher'].filter((x) => p.includes(x)).length
  if (moments) return moments
  if (/(par jour|\/\s*j\b|\/\s*jour)/.test(p)) return 1
  return null
}

/** Dose par jour en mg, si la ligne permet de la calculer. */
export function doseParJourMg(ligne: LigneOrdonnance): number | null {
  const prises = prisesParJour(ligne.posologie)
  if (!prises) return null
  const p = normaliser(ligne.posologie)
  // Dose écrite directement : « 500 mg 3 fois par jour »
  const direct = p.match(/(\d+(?:[.,]\d+)?)\s*(mg|g)\b/)
  if (direct) return nombre(direct[1]) * (direct[2] === 'g' ? 1000 : 1) * prises
  const { mgParUnite, mgParMl } = dosage(ligne.medicament)
  const q = p.match(/(\d+(?:[.,]\d+)?|1\/2|½|1\/4|¼|une?|deux|trois|quatre)\s*(ml|cuillere|c\.?\s?a\s?c|cac|cp|comprime|gelule|sachet|ampoule|amp|suppo|suppositoire|dose|flacon)/)
  if (!q) return null
  const quantite = nombre(q[1])
  if (q[2] === 'ml') return mgParMl ? quantite * mgParMl * prises : null
  if (/^(cuillere|c\.?\s?a\s?c|cac)$/.test(q[2])) return mgParMl ? quantite * 5 * mgParMl * prises : null
  return mgParUnite ? quantite * mgParUnite * prises : null
}

/** Grossesse notée dans le motif, le diagnostic ou les observations. */
export function estEnceinte(sexe: 'F' | 'M', textes: string[]): boolean {
  if (sexe !== 'F') return false
  const t = normaliser(textes.join(' '))
  if (/(pas|non) enceinte|grossesse negative|test de grossesse negatif/.test(t)) return false
  return /grossesse|enceinte|semaines? d'amenorrhee|\d+\s*sa\b|prenatal|\bcpn\b/.test(t)
}

/** Allergies lues dans les antécédents (« Allergie à la pénicilline »). */
export function allergiesConnues(antecedents: string): { classes: Classe[]; libelle: string }[] {
  const phrases = normaliser(antecedents).split(/[.;\n]/).filter((ph) => /allerg/.test(ph))
  return ALLERGIES.filter((a) => phrases.some((ph) => a.mots.test(ph)))
}

const FAMILLES: Partial<Record<Classe, string>> = {
  ains: 'anti-inflammatoires', opioide: 'opioïdes (antidouleurs forts)', avk: 'anticoagulants', 'antipaludique-act': 'antipaludiques',
  corticoide: 'corticoïdes', penicilline: 'pénicillines', benzodiazepine: 'calmants', iec: 'IEC (tension)',
}

const ages = (a: number) => (a < 1 ? `${Math.round(a * 12)} mois` : `${a} ans`)

export function controlerOrdonnance(lignes: LigneOrdonnance[], ctx: ContexteOrdonnance): AlerteOrdonnance[] {
  const alertes: AlerteOrdonnance[] = []
  const reconnues = lignes
    .map((l, i) => ({ l, i, m: l.medicament.trim() ? reconnaitre(l.medicament) : null }))
    .filter((x) => x.l.medicament.trim())
  const avecMed = reconnues.filter((x): x is typeof x & { m: Medicament } => !!x.m)
  const allergies = allergiesConnues(ctx.antecedents)
  const enfant = ctx.age !== null && ctx.age < 15
  let enfantNonPese = false

  for (const { l, i, m } of avecMed) {
    const n = i + 1
    // Allergies
    for (const a of allergies) {
      if (m.classes.some((c) => a.classes.includes(c))) alertes.push({ gravite: 'danger', lignes: [n], message: `${m.nom} : allergie connue aux ${a.libelle} (voir antécédents)` })
      else if (a.classes.includes('penicilline') && m.classes.includes('cephalosporine')) alertes.push({ gravite: 'attention', lignes: [n], message: `${m.nom} : allergie connue aux pénicillines, allergie croisée possible` })
    }
    // Âge
    if (m.ageMin && ctx.age !== null && ctx.age < m.ageMin.ans) alertes.push({ gravite: 'danger', lignes: [n], message: `${m.nom} : ${m.ageMin.raison} (patient de ${ages(ctx.age)})` })
    // Grossesse
    if (m.grossesse && ctx.enceinte) alertes.push({ gravite: 'danger', lignes: [n], message: `${m.nom} chez une femme enceinte : ${m.grossesse}` })
    // Dose
    const dose = doseParJourMg(l)
    if (dose !== null) {
      if (enfant && m.maxEnfantMgKgJour) {
        if (ctx.poids) {
          const parKg = Math.round((dose / ctx.poids) * 10) / 10
          if (parKg > m.maxEnfantMgKgJour) alertes.push({ gravite: 'danger', lignes: [n], message: `${m.nom} : dose trop forte pour ${ctx.poids} kg. ${Math.round(dose)} mg par jour, soit ${parKg} mg/kg/jour (maximum habituel : ${m.maxEnfantMgKgJour} mg/kg/jour)` })
        } else enfantNonPese = true
      }
      if (m.maxAdulteMgJour && dose > m.maxAdulteMgJour) alertes.push({ gravite: 'danger', lignes: [n], message: `${m.nom} : ${Math.round(dose)} mg par jour, au-dessus du maximum habituel (${m.maxAdulteMgJour} mg par jour)` })
    }
  }
  if (enfantNonPese) alertes.push({ gravite: 'attention', lignes: [], message: 'Enfant sans poids noté : la dose ne peut pas être vérifiée. Pèse l\'enfant (constantes).' })

  // Deux lignes ensemble
  for (let x = 0; x < avecMed.length; x++) {
    for (let y = x + 1; y < avecMed.length; y++) {
      const A = avecMed[x]
      const B = avecMed[y]
      const lg = [A.i + 1, B.i + 1]
      if (A.m.id === B.m.id) {
        alertes.push({ gravite: 'danger', lignes: lg, message: `${A.m.nom} prescrit deux fois (lignes ${lg.join(' et ')}) : risque de surdosage` })
        continue
      }
      const famille = A.m.classes.find((c) => B.m.classes.includes(c) && FAMILLES[c])
      if (famille) alertes.push({ gravite: 'attention', lignes: lg, message: `Deux ${FAMILLES[famille]} ensemble (lignes ${lg.join(' et ')}) : ${A.m.nom} et ${B.m.nom}` })
      for (const r of INTERACTIONS) {
        const ab = A.m.classes.some((c) => r.a.includes(c)) && B.m.classes.some((c) => r.b.includes(c))
        const ba = B.m.classes.some((c) => r.a.includes(c)) && A.m.classes.some((c) => r.b.includes(c))
        if (ab || ba) alertes.push({ gravite: r.gravite, lignes: lg, message: `${A.m.nom} + ${B.m.nom} : ${r.message}` })
      }
    }
  }

  const inconnus = reconnues.filter((x) => !x.m).map((x) => x.i + 1)
  if (inconnus.length) alertes.push({ gravite: 'info', lignes: inconnus, message: `Ligne${inconnus.length > 1 ? 's' : ''} ${inconnus.join(', ')} : médicament pas dans la liste, non contrôlé` })

  const ordre = { danger: 0, attention: 1, info: 2 }
  return alertes.sort((a, b) => ordre[a.gravite] - ordre[b.gravite])
}
