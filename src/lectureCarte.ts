// Lecture d'une carte (assurance ou pièce d'identité) à partir du texte lu sur la photo.
// La photo est transformée en texte par src/ocr.ts ; ici on retrouve les champs dans ce texte.
// Rien n'est enregistré tout seul : l'accueil vérifie toujours avant de créer le dossier.
import { normaliser } from './utils/texte'

/** Une ligne de texte lue sur la photo, avec la confiance de la lecture (0 à 100). */
export type LigneLue = { texte: string; confiance: number }

/** Un champ trouvé. « sur » = trouvé à côté de son intitulé (ex. « Nom : ») et bien lu. */
export type ChampLu = { valeur: string; sur: boolean }

export type ChampsCarte = 'nom' | 'prenoms' | 'sexe' | 'dateNaissance' | 'telephone' | 'assureur' | 'numeroCarte' | 'taux' | 'numeroPiece'
export type LectureCarte = Partial<Record<ChampsCarte, ChampLu>>

/** En dessous de cette confiance, une ligne est considérée comme mal lue. */
const CONFIANCE_MIN = 70

const MOIS: Record<string, string> = {
  janv: '01', janvier: '01', fev: '02', fevr: '02', fevrier: '02', mars: '03', avr: '04', avril: '04', mai: '05', juin: '06',
  juil: '07', juillet: '07', aout: '08', sept: '09', septembre: '09', oct: '10', octobre: '10', nov: '11', novembre: '11', dec: '12', decembre: '12',
}

// Intitulés reconnus (texte déjà normalisé : minuscules, sans accents)
const INTITULE_NOM_COMPLET = /^(nom\s*(et|&|\/)\s*prenoms?|nom\s+prenoms?|nom complet|assure(e|\(e\))?|beneficiaire|adherent|titulaire|patient)\b\s*[:.]?\s*/
const INTITULE_NOM = /^(nom( de famille)?|surname)\s*[:.]?\s*/
const INTITULE_PRENOMS = /^(prenoms?|given names?)\s*[:.]?\s*/
const INTITULE_NAISSANCE = /(date de naissance|date naissance|ne\(?e?\)? le|nee? le|date of birth|naissance)\s*[:.]?\s*/
const INTITULE_SEXE = /^(sexe|sex)\s*[:.]?\s*/
const INTITULE_NUMERO = /(n\s*[°o0º]\s*(de\s*)?(la\s*)?(carte|adherent|assure|police|matricule|beneficiaire|piece|cni|passeport|permis)?|numero( de)?( la)?( carte| piece| police| adherent| assure)?|matricule|police|code (assure|adherent)|carte n|id\b)\s*[:.]?\s*/
const INTITULE_TAUX = /(taux|couverture|prise en charge|pec|remboursement)/
const INTITULE_TICKET = /(ticket moderateur|part (de l'|a la charge de l'|)assure|reste a charge)/
/** Lignes de dates qui ne sont pas la naissance (validité, délivrance…) */
const PAS_NAISSANCE = /(expir|valid|delivr|emis|emission|effet|echeance|fin |debut|jusqu|du |au )/

/** Corrige les confusions habituelles de la lecture dans un nombre (O → 0, l → 1…). */
export function corrigerChiffres(texte: string): string {
  return texte.replace(/[OoDQ]/g, '0').replace(/[Il|!]/g, '1').replace(/S/g, '5').replace(/B/g, '8').replace(/Z/g, '2')
}

function valide(jour: number, mois: number, annee: number, aujourdhui: Date): boolean {
  if (mois < 1 || mois > 12 || jour < 1 || jour > 31) return false
  const d = new Date(Date.UTC(annee, mois - 1, jour))
  if (d.getUTCDate() !== jour) return false
  return annee >= 1900 && d.getTime() <= aujourdhui.getTime()
}

/** Cherche une date dans une ligne : « 12/03/1985 », « 12.03.1985 », « 12 MARS 1985 ». Renvoie « aaaa-mm-jj ». */
export function trouverDate(ligne: string, aujourdhui = new Date()): string | null {
  const n = normaliser(ligne)
  // Chiffres (avec corrections O → 0, etc. seulement dans les groupes qui ressemblent à une date)
  for (const m of ligne.matchAll(/([0-9OoIl]{1,2})\s?[/.\-]\s?([0-9OoIl]{1,2})\s?[/.\-]\s?([0-9OoIl]{4})/g)) {
    const [j, mo, a] = [m[1], m[2], m[3]].map((x) => Number(corrigerChiffres(x)))
    if (valide(j, mo, a, aujourdhui)) return `${a}-${String(mo).padStart(2, '0')}-${String(j).padStart(2, '0')}`
  }
  for (const m of n.matchAll(/(\d{1,2})\s+([a-z]{3,9})\.?\s+(\d{4})/g)) {
    const mois = MOIS[m[2]] ?? MOIS[m[2].slice(0, 4)] ?? MOIS[m[2].slice(0, 3)]
    if (mois && valide(Number(m[1]), Number(mois), Number(m[3]), aujourdhui)) return `${m[3]}-${mois}-${m[1].padStart(2, '0')}`
  }
  return null
}

/** Nom propre : garde lettres, espaces, tirets et apostrophes. */
function nettoyerNom(texte: string): string {
  return texte
    .replace(/[^A-Za-zÀ-ÖØ-öø-ÿ' -]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function majuscules(texte: string): string {
  return nettoyerNom(texte).toUpperCase()
}

/** « jean-marc ERIC » → « Jean-Marc Eric » */
function prenomsPropres(texte: string): string {
  return nettoyerNom(texte)
    .toLowerCase()
    .replace(/(^|[\s'-])(\p{L})/gu, (_, sep: string, l: string) => sep + l.toUpperCase())
}

/** Ce qui suit l'intitulé sur la ligne, ou la ligne suivante si l'intitulé est seul. */
function valeurApres(lignes: LigneLue[], i: number, intitule: RegExp, min = 2): { texte: string; confiance: number } | null {
  const brut = lignes[i].texte
  const n = normaliser(brut)
  const m = n.match(intitule)
  if (!m || m.index === undefined) return null
  // On découpe le texte d'origine à la même position (normaliser garde la longueur, sauf espaces doublés)
  const debut = m.index + m[0].length
  const reste = brut.replace(/\s+/g, ' ').trim().slice(debut).replace(/^[\s:.\-]+/, '').trim()
  if (reste.length >= min) return { texte: reste, confiance: lignes[i].confiance }
  const suivante = lignes[i + 1]
  if (suivante && suivante.texte.trim().length >= min) return { texte: suivante.texte.trim(), confiance: Math.min(lignes[i].confiance, suivante.confiance) }
  return null
}

function champ(valeur: string, surIntitule: boolean, confiance: number): ChampLu {
  return { valeur, sur: surIntitule && confiance >= CONFIANCE_MIN }
}

/** Numéro de carte ou de pièce : au moins 4 caractères dont un chiffre. */
function nettoyerNumero(texte: string): string | null {
  const t = texte.replace(/[^A-Za-z0-9/ -]/g, '').trim()
  const premier = t.split(/\s{2,}/)[0].trim()
  const compact = premier.replace(/\s/g, '')
  if (compact.length < 4 || !/\d/.test(compact)) return null
  return premier.toUpperCase()
}

/** Cherche l'assureur dans tout le texte (liste des assureurs de la clinique). */
export function trouverAssureur(texte: string, assureurs: string[]): string | null {
  const n = ` ${normaliser(texte).replace(/[^a-z0-9]+/g, ' ')} `
  for (const a of assureurs) {
    const mot = normaliser(a).replace(/[^a-z0-9 ]+/g, ' ').split(' ').filter((x) => x.length >= 3 && x !== 'assurances' && x !== 'assurance')[0]
    if (mot && n.includes(` ${mot} `)) return a
  }
  return null
}

/**
 * Retrouve les champs d'une carte dans le texte lu.
 * Les champs trouvés sans intitulé (ex. une date seule) sont marqués « pas sûrs ».
 */
export function analyserCarte(lignes: LigneLue[], assureurs: string[], aujourdhui = new Date()): LectureCarte {
  const r: LectureCarte = {}
  const propres = lignes.filter((l) => l.texte.trim().length > 0)

  propres.forEach((l, i) => {
    const n = normaliser(l.texte)

    if (!r.nom && !r.prenoms && INTITULE_NOM_COMPLET.test(n) && !INTITULE_NUMERO.test(n.replace(INTITULE_NOM_COMPLET, ''))) {
      const v = valeurApres(propres, i, INTITULE_NOM_COMPLET)
      const mots = v ? nettoyerNom(v.texte).split(' ').filter(Boolean) : []
      if (v && mots.length >= 2) {
        r.nom = champ(mots[0].toUpperCase(), true, v.confiance)
        r.prenoms = champ(prenomsPropres(mots.slice(1).join(' ')), true, v.confiance)
      }
    } else if (!r.nom && INTITULE_NOM.test(n) && !INTITULE_PRENOMS.test(n)) {
      const v = valeurApres(propres, i, INTITULE_NOM)
      if (v && majuscules(v.texte).length >= 2) r.nom = champ(majuscules(v.texte), true, v.confiance)
    } else if (!r.prenoms && INTITULE_PRENOMS.test(n)) {
      const v = valeurApres(propres, i, INTITULE_PRENOMS)
      if (v && nettoyerNom(v.texte).length >= 2) r.prenoms = champ(prenomsPropres(v.texte), true, v.confiance)
    }

    if (!r.dateNaissance && INTITULE_NAISSANCE.test(n)) {
      const v = valeurApres(propres, i, INTITULE_NAISSANCE)
      const d = v && trouverDate(v.texte, aujourdhui)
      if (d) r.dateNaissance = champ(d, true, v.confiance)
    }

    if (!r.sexe) {
      const v = INTITULE_SEXE.test(n) ? valeurApres(propres, i, INTITULE_SEXE, 1) : null
      const s = normaliser(v?.texte ?? (/\b(masculin|feminin)\b/.test(n) ? n : ''))
      if (/^(f|feminin)\b/.test(s) || /\bfeminin\b/.test(s)) r.sexe = champ('F', true, l.confiance)
      else if (/^(m|masculin)\b/.test(s) || /\bmasculin\b/.test(s)) r.sexe = champ('M', true, l.confiance)
    }

    if (!r.numeroCarte && INTITULE_NUMERO.test(n) && !INTITULE_NAISSANCE.test(n) && !/(tel|telephone|portable|contact)/.test(n)) {
      const v = valeurApres(propres, i, INTITULE_NUMERO)
      const num = v && nettoyerNumero(v.texte)
      if (num && !trouverDate(num, aujourdhui)) r.numeroCarte = champ(num, true, v.confiance)
    }

    if (!r.taux) {
      const m = l.texte.match(/(\d{1,3}|[0-9OoIl]{2,3})\s?%/)
      if (m) {
        const pct = Number(corrigerChiffres(m[1]))
        if (pct > 0 && pct <= 100) {
          // « Ticket modérateur 20 % » = ce que paie le patient → l'assurance prend 80 %
          if (INTITULE_TICKET.test(n)) r.taux = champ(String(100 - pct), true, l.confiance)
          else r.taux = champ(String(pct), INTITULE_TAUX.test(n), l.confiance)
        }
      }
    }

    if (!r.telephone) {
      const m = l.texte.match(/(?:\+?\s?225[\s.-]?)?\b((?:0[157]|2[157])(?:[\s.-]?\d{2}){4})\b/)
      if (m) r.telephone = champ(m[1].replace(/\D/g, ''), /(tel|cel|portable|contact|mobile)/.test(n), l.confiance)
    }
  })

  // Date de naissance sans intitulé : la plus ancienne date qui n'est pas une date de validité
  if (!r.dateNaissance) {
    const dates = propres
      .filter((l) => !PAS_NAISSANCE.test(normaliser(l.texte)))
      .map((l) => trouverDate(l.texte, aujourdhui))
      .filter((d): d is string => !!d)
      .sort()
    if (dates[0]) r.dateNaissance = { valeur: dates[0], sur: false }
  }

  const assureur = trouverAssureur(propres.map((l) => l.texte).join('\n'), assureurs)
  if (assureur) r.assureur = { valeur: assureur, sur: true }

  // Pièce d'identité ivoirienne : « C 0012 3456 78 », « CI001234567 »… même sans intitulé
  const cni = propres.map((l) => l.texte.match(/\b(C\s?I?\s?\d{3,4}[\s-]?\d{3,4}[\s-]?\d{2,4})\b/)).find(Boolean)
  if (r.numeroCarte) r.numeroPiece = r.numeroCarte
  else if (cni) r.numeroPiece = { valeur: cni[1].replace(/\s+/g, ' ').toUpperCase(), sur: false }

  return r
}

/** Nombre de champs trouvés (pour le message « 6 champs remplis »). */
export function nombreChamps(l: LectureCarte): number {
  return Object.keys(l).filter((k) => k !== 'numeroPiece' || !l.numeroCarte).length
}
