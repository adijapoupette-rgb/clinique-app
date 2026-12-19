// Outils pour comparer et afficher du texte, des téléphones et des âges.

/** Minuscules, sans accents, espaces simplifiés : « N'Guessan  Éloi » → "n'guessan eloi" */
export function normaliser(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

/** Garde seulement les chiffres : "07 07 12-34 56" → "0707123456" */
export function chiffres(texte: string): string {
  return texte.replace(/\D/g, '')
}

/** Téléphone ivoirien : 10 chiffres. Accepte aussi +225 / 00225 devant. */
export function nettoyerTelephone(texte: string): string {
  let t = chiffres(texte)
  if (t.length === 15 && t.startsWith('00225')) t = t.slice(5)
  if (t.length === 13 && t.startsWith('225')) t = t.slice(3)
  return t
}

export function telephoneValide(texte: string): boolean {
  return /^0\d{9}$/.test(nettoyerTelephone(texte))
}

/** "0707123456" → "07 07 12 34 56" */
export function formaterTelephone(texte: string): string {
  const t = nettoyerTelephone(texte)
  if (t.length !== 10) return texte
  return t.replace(/(\d{2})(?=\d)/g, '$1 ')
}

/** Numéro pour WhatsApp (format international sans +) : "0707123456" → "2250707123456" */
export function telephoneWhatsApp(texte: string): string {
  return `225${nettoyerTelephone(texte)}`
}

/** Âge en années révolues à une date donnée. dateNaissance au format "aaaa-mm-jj". */
export function calculerAge(dateNaissance: string, aujourdhui = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateNaissance)
  if (!m) return null
  const [a, mo, j] = [Number(m[1]), Number(m[2]), Number(m[3])]
  let age = aujourdhui.getFullYear() - a
  const avantAnniversaire = aujourdhui.getMonth() + 1 < mo || (aujourdhui.getMonth() + 1 === mo && aujourdhui.getDate() < j)
  if (avantAnniversaire) age--
  return age
}

/** Âge connu seulement : on enregistre le 1er janvier de l'année estimée. */
export function dateDepuisAge(age: number, aujourdhui = new Date()): string {
  return `${aujourdhui.getFullYear() - age}-01-01`
}

/** "aaaa-mm-jj" → "jj/mm/aaaa" */
export function isoVersFr(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso
}

/** « KONÉ Awa » → "kone-awa" (pour fabriquer des identifiants) */
export function slug(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}
