// Numéros uniques entre plusieurs postes (n° de dossier, n° de reçu).
//
// Problème : 5 postes d'accueil qui travaillent en même temps pourraient donner le même
// numéro (MED-000021) à deux patients différents.
// Solution : chaque appareil réserve à l'avance, sur le relais, des « carnets » de 20 numéros.
// Le relais refuse de donner le même carnet à deux appareils (c'est lui qui tranche).
// Ensuite, l'appareil pioche dans ses carnets, même sans réseau : deux postes ne peuvent
// jamais tirer le même numéro.
// Sans relais (un seul appareil), on compte simplement 1, 2, 3…
import type { Base } from './base'
import type { Carnet, Serie } from './types'

export type { Carnet, Serie }
export const TAILLE_CARNET = 20
/** En dessous de ce nombre de numéros en réserve, l'appareil demande un nouveau carnet. */
export const SEUIL_CARNET = 10

/** Numéros encore disponibles sur CET appareil (document local, jamais envoyé aux autres). */
type Reserve = { _id: '_local/carnets'; _rev?: string; numeros: Partial<Record<Serie, number[]>> }

export const idCarnet = (serie: Serie, bloc: number) => `carnet:${serie}:${String(bloc).padStart(6, '0')}`
/** Bloc 0 = numéros 1 à 20, bloc 1 = 21 à 40, … */
export const numerosDuBloc = (bloc: number) => Array.from({ length: TAILLE_CARNET }, (_, i) => bloc * TAILLE_CARNET + i + 1)

// ---------- Identifiant de cet appareil ----------

const CLE_APPAREIL = 'medigest-appareil'

/** Un identifiant au hasard, créé une fois pour toutes sur chaque appareil. */
export function idAppareil(): string {
  if (typeof localStorage === 'undefined') return 'inconnu'
  let id = localStorage.getItem(CLE_APPAREIL)
  if (!id) {
    id = Math.random().toString(36).slice(2, 10)
    localStorage.setItem(CLE_APPAREIL, id)
  }
  return id
}

// ---------- Réserve locale ----------

async function lireReserve(db: Base): Promise<Reserve> {
  try {
    return (await db.get('_local/carnets')) as unknown as Reserve
  } catch {
    return { _id: '_local/carnets', numeros: {} }
  }
}

/** Les numéros encore en réserve sur cet appareil pour une série. */
export async function numerosEnReserve(db: Base, serie: Serie): Promise<number[]> {
  return (await lireReserve(db)).numeros[serie] ?? []
}

async function modifierReserve(db: Base, f: (r: Reserve) => Reserve): Promise<void> {
  for (let essai = 0; essai < 5; essai++) {
    try {
      await db.put(f(await lireReserve(db)) as never)
      return
    } catch {
      // modifiée en même temps : on relit et on recommence
    }
  }
  throw new Error('Impossible de mettre à jour la réserve de numéros')
}

/** Prend le plus petit numéro en réserve (null s'il n'y en a plus). `libre` permet d'écarter un numéro déjà pris. */
export async function prendreEnReserve(db: Base, serie: Serie, libre: (n: number) => Promise<boolean> = async () => true): Promise<number | null> {
  for (;;) {
    let pris: number | null = null
    await modifierReserve(db, (r) => {
      const liste = [...(r.numeros[serie] ?? [])].sort((a, b) => a - b)
      pris = liste.shift() ?? null
      return { ...r, numeros: { ...r.numeros, [serie]: liste } }
    })
    if (pris === null) return null
    if (await libre(pris)) return pris
  }
}

/** Le plus grand numéro réservé par un carnet connu de cet appareil (le sien ou ceux reçus des autres). */
export async function finDesCarnets(db: Base, serie: Serie): Promise<number> {
  const res = await db.allDocs({ startkey: `carnet:${serie}:`, endkey: `carnet:${serie}:\uffff` })
  const blocs = res.rows.map((r) => Number(r.id.split(':')[2]))
  const reserve = await numerosEnReserve(db, serie)
  return Math.max(0, ...blocs.map((b) => (b + 1) * TAILLE_CARNET), ...reserve)
}

// ---------- Réservation sur le relais ----------

const enCours = new WeakMap<Base, Promise<number>>()

/**
 * Si cet appareil a moins de SEUIL_CARNET numéros d'une série, il réserve un nouveau carnet sur le relais.
 * `dejaUtilise(serie)` donne le plus grand numéro déjà utilisé, pour ne pas réserver en dessous.
 * Renvoie le nombre de carnets réservés. Sans réseau : ne fait rien (on réessaiera plus tard).
 */
export function remplirCarnets(
  locale: Base,
  relais: Base,
  dejaUtilise: (serie: Serie) => Promise<number>,
  appareil = idAppareil(),
): Promise<number> {
  const precedent = enCours.get(locale)
  if (precedent) return precedent
  const travail = (async () => {
    let reserves = 0
    for (const serie of ['dossier', 'recu'] as Serie[]) {
      if ((await numerosEnReserve(locale, serie)).length >= SEUIL_CARNET) continue
      const depart = Math.max(await dejaUtilise(serie), await finDesCarnets(locale, serie))
      let bloc = Math.ceil(depart / TAILLE_CARNET)
      for (let essai = 0; essai < 100; essai++, bloc++) {
        const carnet: Carnet = { _id: idCarnet(serie, bloc), type: 'carnet', serie, bloc, appareil, le: new Date().toISOString() }
        try {
          await relais.put(carnet as never) // le relais refuse (409) si un autre poste l'a déjà
        } catch (e) {
          if ((e as { status?: number }).status === 409) continue
          return reserves // relais injoignable : on réessaiera
        }
        await modifierReserve(locale, (r) => ({ ...r, numeros: { ...r.numeros, [serie]: [...(r.numeros[serie] ?? []), ...numerosDuBloc(bloc)] } }))
        reserves++
        break
      }
    }
    return reserves
  })().finally(() => enCours.delete(locale))
  enCours.set(locale, travail)
  return travail
}
