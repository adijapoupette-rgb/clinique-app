import { ArrowLeft, BriefcaseMedical, HeartPulse, LockKeyhole, Microscope, Stethoscope, Syringe, UserRound, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { codeCorrect, CODE_ESSAI, rolesDuCompte, utilisateurDuCompte } from '../comptes'
import { lister, preparerBase } from '../db/base'
import type { Compte, Medecin } from '../db/types'
import { ROLES, type Role } from '../roles'
import { useUtilisateur } from '../utilisateur'

const ICONES: Record<Role, LucideIcon> = { accueil: UserRound, medecin: Stethoscope, laboratoire: Microscope, infirmier: Syringe, proprietaire: BriefcaseMedical }
const COULEURS: Record<Role, string> = { accueil: 'carte-bleue', medecin: 'carte-verte', laboratoire: 'carte-violette', infirmier: 'carte-rose', proprietaire: 'carte-orange' }

/** Écran de démarrage : « Je suis : Accueil / Médecin / Propriétaire », puis le nom, puis le code PIN. */
export function ChoixUtilisateur() {
  const [role, setRole] = useState<Role | null>(null)
  const [comptes, setComptes] = useState<Compte[] | null>(null)
  const [medecins, setMedecins] = useState<Medecin[]>([])
  const [compte, setCompte] = useState<Compte | null>(null)

  useEffect(() => {
    preparerBase()
      .then(async (db) => {
        setMedecins(await lister<Medecin>(db, 'medecin'))
        setComptes((await lister<Compte>(db, 'compte')).filter((c) => c.actif))
      })
      .catch(() => setComptes([]))
  }, [])

  const retour = () => (compte ? setCompte(null) : setRole(null))

  return (
    <div className="ecran-choix">
      <div className="choix-logo">
        <HeartPulse size={56} strokeWidth={1.8} />
        <div className="logo-nom">MEDIGEST</div>
      </div>
      {!role ? (
        <>
          <h1>Je suis :</h1>
          <div className="choix-roles">
            {ROLES.map(({ role: r, libelle, description }) => {
              const Icone = ICONES[r]
              return (
                <button key={r} className={`carte-role ${COULEURS[r]}`} onClick={() => setRole(r)}>
                  <Icone size={44} />
                  <span className="carte-role-titre">{libelle}</span>
                  <span className="carte-role-texte">{description}</span>
                </button>
              )
            })}
          </div>
        </>
      ) : comptes === null ? (
        <p>Chargement…</p>
      ) : comptes.length === 0 ? (
        <SansComptes role={role} medecins={medecins} retour={retour} />
      ) : compte ? (
        <SaisieCode compte={compte} role={role} retour={retour} />
      ) : (
        <>
          <h1>Qui es-tu ?</h1>
          <div className="liste-medecins">
            {comptes.filter((c) => rolesDuCompte(c).includes(role)).map((c) => {
              const Icone = ICONES[role]
              return (
                <button key={c._id} className="bouton-medecin" onClick={() => setCompte(c)}>
                  <Icone size={24} /> {c.nom}
                </button>
              )
            })}
            {!comptes.some((c) => rolesDuCompte(c).includes(role)) && <p className="texte-blanc">Aucun compte pour ce rôle. Le propriétaire peut en créer dans Paramètres.</p>}
            <button className="bouton-retour" onClick={retour}><ArrowLeft size={20} /> Retour</button>
          </div>
        </>
      )}
    </div>
  )
}

function SaisieCode({ compte, role, retour }: { compte: Compte; role: Role; retour: () => void }) {
  const { connecter } = useUtilisateur()
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')

  async function valider(e: FormEvent) {
    e.preventDefault()
    if (await codeCorrect(compte, code)) connecter(utilisateurDuCompte(compte, role))
    else {
      setErreur('Code incorrect. Réessaie.')
      setCode('')
    }
  }

  return (
    <>
      <h1>{compte.nom}</h1>
      <form className="liste-medecins" onSubmit={valider}>
        <label className="texte-blanc" htmlFor="code-pin"><LockKeyhole size={18} /> Ton code PIN</label>
        <input id="code-pin" className="champ-prenom champ-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={6}
          value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '')); setErreur('') }} autoFocus />
        {erreur && <p className="erreur-pin" role="alert">{erreur}</p>}
        {compte.essai && <p className="texte-blanc petit">Données d'essai : le code est {CODE_ESSAI}.</p>}
        <button type="submit" className="bouton bouton-primaire gros" disabled={code.length < 4}>Entrer</button>
        <button type="button" className="bouton-retour" onClick={retour}><ArrowLeft size={20} /> Retour</button>
      </form>
    </>
  )
}

/** Appareil sans aucun compte (anciennes données) : on garde le choix simple d'avant. */
function SansComptes({ role, medecins, retour }: { role: Role; medecins: Medecin[]; retour: () => void }) {
  const { connecter } = useUtilisateur()
  const choix = role === 'medecin'
    ? medecins.map((m) => ({ nom: `${m.titre} ${m.nom} ${m.prenoms}`, medecinId: m._id }))
    : [{ nom: ROLES.find((r) => r.role === role)?.libelle ?? 'Agent', medecinId: undefined }]
  return (
    <>
      <h1>Qui es-tu ?</h1>
      <div className="liste-medecins">
        <p className="texte-blanc petit">Aucun compte avec code PIN sur cet appareil. Le propriétaire peut en créer dans Paramètres.</p>
        {choix.map((c) => (
          <button key={c.nom} className="bouton-medecin" onClick={() => connecter({ role, nom: c.nom, medecinId: c.medecinId })}>
            {c.nom}
          </button>
        ))}
        <button className="bouton-retour" onClick={retour}><ArrowLeft size={20} /> Retour</button>
      </div>
    </>
  )
}
