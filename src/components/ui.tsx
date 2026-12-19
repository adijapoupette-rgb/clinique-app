// Petits éléments d'écran réutilisés partout.
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { StatutPassage } from '../db/types'

export function Carte({ titre, icone: Icone, actions, children, className = '' }: { titre?: string; icone?: LucideIcon; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`carte ${className}`}>
      {titre && (
        <div className="carte-entete">
          <h2>
            {Icone && <Icone size={24} className="icone-bleue" />} {titre}
          </h2>
          {actions}
        </div>
      )}
      {children}
    </section>
  )
}

/** marque : champ rempli par la lecture de la carte ('sur' = jaune, 'incertain' = orange). */
export function Champ({ libelle, children, erreur, aide, marque }: { libelle: string; children: ReactNode; erreur?: string; aide?: string; marque?: 'sur' | 'incertain' }) {
  return (
    <label className={`champ ${erreur ? 'champ-erreur' : ''} ${marque ? `champ-lu champ-lu-${marque}` : ''}`}>
      <span className="champ-libelle">{libelle}</span>
      {children}
      {marque && !erreur && <span className="champ-lu-message">{marque === 'sur' ? 'Lu sur la carte : vérifie' : 'Pas sûr : vérifie bien'}</span>}
      {aide && !erreur && !marque && <span className="champ-aide">{aide}</span>}
      {erreur && <span className="champ-message-erreur">{erreur}</span>}
    </label>
  )
}

/** Groupe de gros boutons dont un seul est choisi (ex. sexe, service). */
export function ChoixBoutons<T extends string>({ options, valeur, changer, libelle }: { options: { valeur: T; libelle: string; icone?: LucideIcon }[]; valeur: T | '' | undefined; changer: (v: T) => void; libelle?: string }) {
  return (
    <div className="choix-boutons" role="group" aria-label={libelle}>
      {options.map(({ valeur: v, libelle: l, icone: Icone }) => (
        <button type="button" key={v} className={v === valeur ? 'choisi' : ''} aria-pressed={v === valeur} onClick={() => changer(v)}>
          {Icone && <Icone size={22} />} {l}
        </button>
      ))}
    </div>
  )
}

/** Cases à cocher en forme de pastilles (symptômes, examens). */
export function Pastilles({ options, choisies, changer }: { options: string[]; choisies: string[]; changer: (l: string[]) => void }) {
  return (
    <div className="pastilles">
      {options.map((o) => {
        const actif = choisies.includes(o)
        return (
          <button type="button" key={o} className={actif ? 'actif' : ''} aria-pressed={actif} onClick={() => changer(actif ? choisies.filter((x) => x !== o) : [...choisies, o])}>
            {actif ? '✓ ' : ''}
            {o}
          </button>
        )
      })}
    </div>
  )
}

const LIBELLES_STATUT: Record<StatutPassage, string> = {
  'en-attente': 'En attente',
  'en-consultation': 'En consultation',
  termine: 'Terminé',
}

export function BadgeStatut({ statut }: { statut: StatutPassage }) {
  return <span className={`badge badge-${statut}`}>{LIBELLES_STATUT[statut]}</span>
}

export function Chargement() {
  return <p className="a-venir">Chargement…</p>
}
