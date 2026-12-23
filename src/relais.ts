// Relier un appareil au relais Wi-Fi sans rien taper de technique.
// Le programme « MEDIGEST Relais » (dossier relais-windows/) installe le relais sur un PC de la clinique,
// puis affiche un QR code. Ce QR code contient un lien vers l'app avec deux informations :
//   - r : l'adresse du PC relais sur le Wi-Fi (ex. 192.168.1.10)
//   - c : le code du relais, 8 caractères (ex. K7MP-Q4XZ), qui sert de mot de passe.
// Pour un PC sans caméra, on tape ces deux informations à la main.
import { demarrerSynchro, ecouterEtats, ecrireReglages, lireEtats, lireReglages, type ReglageCible } from './synchro'

export const PORT_RELAIS = 5984
export const BASE_RELAIS = 'medigest'
export const UTILISATEUR_RELAIS = 'medigest'

/** Lettres et chiffres du code, sans ceux qu'on confond (I, L, O, 0, 1). Doit rester identique à relais.ps1. */
export const ALPHABET_CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const LONGUEUR_CODE = 8

/** Majuscules, sans espaces ni tirets. Renvoie null si ce n'est pas un code valide. */
export function normaliserCode(saisie: string): string | null {
  const c = saisie.toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (c.length !== LONGUEUR_CODE) return null
  return [...c].every((l) => ALPHABET_CODE.includes(l)) ? c : null
}

/** K7MPQ4XZ → K7MP-Q4XZ (plus facile à lire et à recopier). */
export function formaterCode(code: string): string {
  return code.length === LONGUEUR_CODE ? `${code.slice(0, 4)}-${code.slice(4)}` : code
}

/** Adresse IPv4 du réseau local, ex. 192.168.1.10. Renvoie l'adresse nettoyée ou null. */
export function normaliserIp(saisie: string): string | null {
  const ip = saisie.trim().replace(/,/g, '.').replace(/\s+/g, '')
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip)
  if (!m) return null
  const n = m.slice(1).map(Number)
  if (n.some((x) => x > 255)) return null
  return n.join('.')
}

/** Les réglages de synchro qui correspondent à un relais installé par le programme MEDIGEST Relais. */
export function reglageRelais(ip: string, code: string): ReglageCible {
  return { adresse: `http://${ip}:${PORT_RELAIS}/${BASE_RELAIS}`, utilisateur: UTILISATEUR_RELAIS, motDePasse: code, actif: false }
}

/** Le lien mis dans le QR code : il ouvre l'app sur la page « Relier cet appareil ». */
export function lienAppairage(adresseApp: string, ip: string, code: string): string {
  const base = adresseApp.split('#')[0]
  return `${base}#/relier?r=${encodeURIComponent(ip)}&c=${encodeURIComponent(code)}`
}

/** Lit le texte d'un QR code scanné. Renvoie l'adresse et le code, ou null si ce n'est pas un QR MEDIGEST. */
export function lireQrRelais(texte: string): { ip: string; code: string } | null {
  const i = texte.indexOf('#/relier?')
  if (i < 0) return null
  const params = new URLSearchParams(texte.slice(i + '#/relier?'.length))
  const ip = normaliserIp(params.get('r') ?? '')
  const code = normaliserCode(params.get('c') ?? '')
  return ip && code ? { ip, code } : null
}

/** L'adresse IP contenue dans une adresse de relais (http://192.168.1.10:5984/medigest → 192.168.1.10). */
export function ipDeAdresse(adresse: string): string | null {
  try {
    return normaliserIp(new URL(adresse).hostname)
  } catch {
    return null
  }
}

/**
 * Si l'adresse du PC relais a changé (box redémarrée…), il a presque toujours gardé le même début
 * (192.168.1.x). On essaie donc les autres adresses du même réseau, en commençant par les plus proches.
 */
export function adressesVoisines(ip: string): string[] {
  const n = ip.split('.').map(Number)
  const debut = n.slice(0, 3).join('.')
  const fin = n[3]
  const voisines: string[] = []
  for (let d = 1; d < 255; d++) {
    for (const x of [fin + d, fin - d]) if (x >= 1 && x <= 254) voisines.push(`${debut}.${x}`)
  }
  return voisines
}

/** Essaie les adresses par petits groupes et renvoie la première qui répond « oui ». */
export async function chercherParmi(ips: string[], essayer: (ip: string) => Promise<boolean>, enParallele = 24): Promise<string | null> {
  for (let i = 0; i < ips.length; i += enParallele) {
    const groupe = ips.slice(i, i + enParallele)
    const reponses = await Promise.all(groupe.map((ip) => essayer(ip).catch(() => false)))
    const trouve = groupe.find((_, j) => reponses[j])
    if (trouve) return trouve
  }
  return null
}

/** Le relais répond-il à cette adresse, avec ce mot de passe ? (réponse en 2 secondes au plus) */
async function relaisRepond(ip: string, r: ReglageCible): Promise<boolean> {
  const controle = new AbortController()
  const minuterie = setTimeout(() => controle.abort(), 2000)
  try {
    const url = new URL(r.adresse)
    url.hostname = ip
    const rep = await fetch(url.toString(), {
      headers: { Authorization: `Basic ${btoa(`${r.utilisateur}:${r.motDePasse}`)}` },
      signal: controle.signal,
      targetAddressSpace: 'local',
    } as RequestInit)
    return rep.ok
  } catch {
    return false
  } finally {
    clearTimeout(minuterie)
  }
}

let rechercheEnCours = false
let derniereRecherche = 0

/** Cherche le relais sur le Wi-Fi. S'il a changé d'adresse, met à jour les réglages et relance la synchro. */
export async function retrouverRelais(): Promise<string | null> {
  const r = lireReglages().relais
  const ip = r && ipDeAdresse(r.adresse)
  if (!r?.actif || !ip || ip.startsWith('127.') || rechercheEnCours) return null
  rechercheEnCours = true
  derniereRecherche = Date.now()
  try {
    const trouve = await chercherParmi(adressesVoisines(ip), (x) => relaisRepond(x, r))
    if (!trouve) return null
    const url = new URL(r.adresse)
    url.hostname = trouve
    const tous = lireReglages()
    ecrireReglages({ ...tous, relais: { ...r, adresse: url.toString().replace(/\/$/, '') } })
    demarrerSynchro()
    return trouve
  } finally {
    rechercheEnCours = false
  }
}

/** Quand le relais ne répond plus depuis 1 minute, on le cherche sur le Wi-Fi (au plus une fois toutes les 5 minutes). */
export function surveillerRelais() {
  let injoignableDepuis = 0
  const verifier = () => {
    const e = lireEtats().relais
    const injoignable = (e.etat === 'hors-ligne' || e.etat === 'erreur') && !/incorrect|refusé|n'existe pas/.test(e.erreur ?? '')
    if (!injoignable) { injoignableDepuis = 0; return }
    if (!injoignableDepuis) injoignableDepuis = Date.now()
    if (Date.now() - injoignableDepuis > 60_000 && Date.now() - derniereRecherche > 5 * 60_000) retrouverRelais().catch(() => undefined)
  }
  const arreter = ecouterEtats(verifier)
  const minuterie = setInterval(verifier, 30_000)
  return () => {
    arreter()
    clearInterval(minuterie)
  }
}
