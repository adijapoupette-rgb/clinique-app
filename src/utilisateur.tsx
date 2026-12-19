// L'utilisateur choisi au démarrage. Il est gardé sur l'appareil (même après fermeture).
// Depuis la tâche 4.3, on se connecte avec un compte et un code PIN (voir src/comptes.ts).
import { createContext, useContext, useState, type ReactNode } from 'react'
import type { Role } from './roles'

export type Utilisateur = {
  /** Le rôle principal (il décide de la page d'accueil) */
  role: Role
  /** Tous ses rôles, si le compte en a plusieurs */
  roles?: Role[]
  nom: string // "Agent d'accueil", "Dr KONÉ Awa", "Propriétaire"
  medecinId?: string
  compteId?: string
}

const CLE = 'medigest-utilisateur'

function lire(): Utilisateur | null {
  try {
    const texte = localStorage.getItem(CLE)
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
    localStorage.setItem(CLE, JSON.stringify(u))
    setUtilisateur(u)
  }
  const deconnecter = () => {
    localStorage.removeItem(CLE)
    setUtilisateur(null)
  }

  return <ContexteUtilisateur.Provider value={{ utilisateur, connecter, deconnecter }}>{children}</ContexteUtilisateur.Provider>
}

export function useUtilisateur(): Contexte {
  const c = useContext(ContexteUtilisateur)
  if (!c) throw new Error('useUtilisateur doit être utilisé dans FournisseurUtilisateur')
  return c
}
