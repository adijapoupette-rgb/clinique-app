// L'utilisateur connecté. Sur un appareil partagé, on redemande le code PIN :
// - à chaque ouverture de l'app (la connexion n'est gardée que tant que l'onglet reste ouvert),
// - après 15 minutes sans utilisation.
// Depuis la tâche 4.3, on se connecte avec un compte et un code PIN (voir src/comptes.ts).
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Role } from './roles'

export type Utilisateur = {
  /** Le rôle principal (il décide de la page d'accueil) */
  role: Role
  /** Tous ses rôles, si le compte en a plusieurs */
  roles?: Role[]
  nom: string // "Agent d'accueil", "Dr KONÉ Awa", "Administrateur"
  medecinId?: string
  compteId?: string
}

const CLE = 'medigest-utilisateur'
/** Déconnexion automatique après ce temps sans toucher l'écran ni le clavier. */
export const DELAI_INACTIVITE_MS = 15 * 60 * 1000

// Avant, la connexion restait sur l'appareil après fermeture : on efface cette ancienne connexion.
try {
  localStorage.removeItem(CLE)
} catch {
  /* stockage indisponible */
}

function lire(): Utilisateur | null {
  try {
    const texte = sessionStorage.getItem(CLE)
    return texte ? (JSON.parse(texte) as Utilisateur) : null
  } catch {
    return null
  }
}

type Contexte = {
  utilisateur: Utilisateur | null
  connecter: (u: Utilisateur) => void
  deconnecter: () => void
}

const ContexteUtilisateur = createContext<Contexte | null>(null)

export function FournisseurUtilisateur({ children }: { children: ReactNode }) {
  const [utilisateur, setUtilisateur] = useState<Utilisateur | null>(lire)

  const connecter = (u: Utilisateur) => {
    sessionStorage.setItem(CLE, JSON.stringify(u))
    // Après la connexion, on arrive toujours sur la page d'accueil de son rôle
    // (et pas sur la page laissée par l'utilisateur précédent).
    if (typeof window !== 'undefined' && window.location.hash !== '#/') window.location.hash = '#/'
    setUtilisateur(u)
  }
  const deconnecter = () => {
    sessionStorage.removeItem(CLE)
    setUtilisateur(null)
  }

  // Déconnexion après 15 minutes d'inactivité (le prochain utilisateur devra taper son code).
  useEffect(() => {
    if (!utilisateur) return
    let derniereActivite = Date.now()
    let minuterie = setTimeout(deconnecter, DELAI_INACTIVITE_MS)
    const relancer = () => {
      derniereActivite = Date.now()
      clearTimeout(minuterie)
      minuterie = setTimeout(deconnecter, DELAI_INACTIVITE_MS)
    }
    // Téléphone ou tablette mis en veille : la minuterie peut être en pause.
    // Au retour, on regarde l'heure : plus de 15 minutes sans activité = on demande le code.
    const auRetour = () => {
      if (document.visibilityState === 'visible' && Date.now() - derniereActivite >= DELAI_INACTIVITE_MS) deconnecter()
    }
    const evenements = ['pointerdown', 'keydown', 'scroll'] as const
    evenements.forEach((e) => window.addEventListener(e, relancer, { passive: true }))
    document.addEventListener('visibilitychange', auRetour)
    return () => {
      clearTimeout(minuterie)
      evenements.forEach((e) => window.removeEventListener(e, relancer))
      document.removeEventListener('visibilitychange', auRetour)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [utilisateur])

  return <ContexteUtilisateur.Provider value={{ utilisateur, connecter, deconnecter }}>{children}</ContexteUtilisateur.Provider>
}

export function useUtilisateur(): Contexte {
  const c = useContext(ContexteUtilisateur)
  if (!c) throw new Error('useUtilisateur doit être utilisé dans FournisseurUtilisateur')
  return c
}
