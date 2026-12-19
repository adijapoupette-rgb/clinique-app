import { ArrowLeft, BriefcaseMedical, HeartPulse, Stethoscope, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { lister, preparerBase } from '../db/base'
import type { Medecin } from '../db/types'
import { ROLES, type Role } from '../roles'
import { useUtilisateur } from '../utilisateur'

const ICONES: Record<Role, LucideIcon> = { accueil: UserRound, medecin: Stethoscope, proprietaire: BriefcaseMedical }
const COULEURS: Record<Role, string> = { accueil: 'carte-bleue', medecin: 'carte-verte', proprietaire: 'carte-orange' }

/** Écran de démarrage : « Je suis : Accueil / Médecin / Propriétaire ». */
export function ChoixUtilisateur() {
  const { connecter } = useUtilisateur()
  const [choixMedecin, setChoixMedecin] = useState(false)

  function choisir(role: Role) {
    if (role === 'medecin') setChoixMedecin(true)
    else connecter({ role, nom: role === 'accueil' ? 'Agent d\'accueil' : 'Propriétaire' })
  }

  return (
    <div className="ecran-choix">
      <div className="choix-logo">
        <HeartPulse size={56} strokeWidth={1.8} />
        <div className="logo-nom">MEDIGEST</div>
      </div>
      {choixMedecin ? (
        <ListeMedecins retour={() => setChoixMedecin(false)} />
      ) : (
        <>
          <h1>Je suis :</h1>
          <div className="choix-roles">
            {ROLES.map(({ role, libelle, description }) => {
              const Icone = ICONES[role]
              return (
                <button key={role} className={`carte-role ${COULEURS[role]}`} onClick={() => choisir(role)}>
                  <Icone size={44} />
                  <span className="carte-role-titre">{libelle}</span>
                  <span className="carte-role-texte">{description}</span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

function ListeMedecins({ retour }: { retour: () => void }) {
  const { connecter } = useUtilisateur()
  const [medecins, setMedecins] = useState<Medecin[] | null>(null)

  useEffect(() => {
    preparerBase()
      .then((db) => lister<Medecin>(db, 'medecin'))
      .then(setMedecins)
      .catch(() => setMedecins([]))
  }, [])

  return (
    <>
      <h1>Quel médecin ?</h1>
      <div className="liste-medecins">
        {medecins === null && <p>Chargement…</p>}
        {medecins?.map((m) => {
          const nom = `${m.titre} ${m.nom} ${m.prenoms}`
          return (
            <button key={m._id} className="bouton-medecin" onClick={() => connecter({ role: 'medecin', nom, medecinId: m._id })}>
              <Stethoscope size={24} /> {nom}
            </button>
          )
        })}
        <button className="bouton-retour" onClick={retour}>
          <ArrowLeft size={20} /> Retour
        </button>
      </div>
    </>
  )
}
