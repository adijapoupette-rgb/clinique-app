import { ArrowLeft, BriefcaseMedical, HeartPulse, LockKeyhole, Microscope, Stethoscope, Syringe, UserRound, Wifi, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FormulaireNouveauCode } from '../components/ChangerCode'
import { codeCorrect, CODE_ESSAI, comptesEssai, creerCompte, rolesDuCompte, utilisateurDuCompte, verifierCode } from '../comptes'
import { enregistrer, lister, preparerBase, reinitialiserDonneesTest } from '../db/base'
import type { Compte, Medecin } from '../db/types'
import { libelleRole, ROLES, type Role } from '../roles'
import { nomAffiche, verifierIdentite } from '../equipe'
import { attenteRestante, noterEchec, noterReussite, texteAttente } from '../tentativesCode'
import { useUtilisateur } from '../utilisateur'

const ICONES: Record<Role, LucideIcon> = { accueil: UserRound, medecin: Stethoscope, laboratoire: Microscope, infirmier: Syringe, proprietaire: BriefcaseMedical }
const COULEURS: Record<Role, string> = { accueil: 'carte-bleue', medecin: 'carte-verte', laboratoire: 'carte-violette', infirmier: 'carte-rose', proprietaire: 'carte-orange' }

/** Écran de démarrage : « Je suis : Accueil / Médecin / Administrateur », puis le nom, puis le code PIN. */
export function ChoixUtilisateur() {
  const [role, setRole] = useState<Role | null>(null)
  const [comptes, setComptes] = useState<Compte[] | null>(null)
  const [medecins, setMedecins] = useState<Medecin[]>([])
  const [compte, setCompte] = useState<Compte | null>(null)
  const [erreurBase, setErreurBase] = useState(false)

  function charger() {
    setErreurBase(false)
    preparerBase()
      .then(async (db) => {
        setMedecins(await lister<Medecin>(db, 'medecin'))
        setComptes((await lister<Compte>(db, 'compte')).filter((c) => c.actif))
      })
      .catch(() => setErreurBase(true))
  }
  useEffect(charger, [])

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
          <LienRelier />
        </>
      ) : erreurBase ? (
        <div className="liste-medecins">
          <p className="texte-blanc">Impossible de lire les données de cet appareil. Ferme l'app et rouvre-la.</p>
          <button className="bouton bouton-primaire" onClick={charger}>Réessayer</button>
        </div>
      ) : comptes === null ? (
        <p>Chargement…</p>
      ) : comptes.length === 0 && role === 'proprietaire' ? (
        <PremierDemarrage medecins={medecins} recharger={charger} retour={retour} />
      ) : comptes.length === 0 ? (
        <>
          <h1>Aucun compte sur cet appareil</h1>
          <div className="liste-medecins">
            <p className="texte-blanc">Aucun compte {libelleRole(role)} n'a encore été créé. L'administrateur doit d'abord créer son compte, puis il pourra créer les comptes des autres.</p>
            <button className="bouton-retour" onClick={retour}><ArrowLeft size={20} /> Retour</button>
          </div>
        </>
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
            {!comptes.some((c) => rolesDuCompte(c).includes(role)) && <p className="texte-blanc">Aucun compte {libelleRole(role)} n'a encore été créé. L'administrateur peut le créer dans Paramètres → Comptes.</p>}
            <button className="bouton-retour" onClick={retour}><ArrowLeft size={20} /> Retour</button>
          </div>
        </>
      )}
    </div>
  )
}

/** Appareil neuf : on le relie au relais Wi-Fi de la clinique (QR code) pour recevoir les comptes et les patients. */
function LienRelier() {
  const naviguer = useNavigate()
  return (
    <button className="lien-relier" onClick={() => naviguer('/relier')}>
      <Wifi size={18} /> Relier cet appareil au relais de la clinique
    </button>
  )
}

function SaisieCode({ compte, role, retour }: { compte: Compte; role: Role; retour: () => void }) {
  const { connecter } = useUtilisateur()
  const [code, setCode] = useState('')
  const [erreur, setErreur] = useState('')
  const [provisoire, setProvisoire] = useState<string | null>(null)

  async function valider(e: FormEvent) {
    e.preventDefault()
    // Trop de codes faux : on fait attendre (sinon on pourrait essayer tous les codes un par un).
    const attente = attenteRestante(compte._id)
    if (attente > 0) {
      setErreur(`Trop de codes faux. Attends ${texteAttente(attente)} avant de réessayer.`)
      setCode('')
      return
    }
    if (!(await codeCorrect(compte, code))) {
      const bloque = noterEchec(compte._id)
      setErreur(bloque > 0
        ? `Trop de codes faux. Attends ${texteAttente(bloque)} avant de réessayer, ou demande à l'administrateur de te donner un nouveau code.`
        : 'Code incorrect. Réessaie.')
      setCode('')
      return
    }
    noterReussite(compte._id)
    if (compte.codeProvisoire) setProvisoire(code) // première connexion : choisir son propre code
    else connecter(utilisateurDuCompte(compte, role))
  }

  if (provisoire !== null) {
    return (
      <>
        <h1>Bienvenue {compte.nom}</h1>
        <div className="liste-medecins">
          <p className="texte-blanc">Ton code est provisoire. Choisis maintenant ton code personnel. Personne d'autre ne le connaîtra, même pas l'administrateur.</p>
          <FormulaireNouveauCode compteId={compte._id} ancien={provisoire} clair fini={(c) => connecter(utilisateurDuCompte(c, role))} />
          <button type="button" className="bouton-retour" onClick={retour}><ArrowLeft size={20} /> Retour</button>
        </div>
      </>
    )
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

/**
 * Appareil sans aucun compte (premier démarrage, ou anciennes données d'avant les codes PIN).
 * On crée le compte de l'administrateur (il choisit son code), ou on ajoute les comptes d'essai.
 */
function PremierDemarrage({ medecins, recharger, retour }: { medecins: Medecin[]; recharger: () => void; retour: () => void }) {
  const { connecter } = useUtilisateur()
  const [nom, setNom] = useState('')
  const [prenoms, setPrenoms] = useState('')
  const [telephone, setTelephone] = useState('')
  const [code, setCode] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [erreur, setErreur] = useState('')

  async function creerProprietaire(e: FormEvent) {
    e.preventDefault()
    let identite
    try {
      identite = verifierIdentite({ nom, prenoms, telephone })
    } catch (er) {
      return setErreur((er as Error).message)
    }
    const err = verifierCode(code) ?? (code !== confirmation ? 'Les deux codes ne sont pas pareils.' : null)
    if (err) return setErreur(err)
    const c = await creerCompte({ nom: nomAffiche(identite), ...identite, roles: ['proprietaire'], code, provisoire: false })
    await enregistrer(await preparerBase(), c)
    connecter(utilisateurDuCompte(c, 'proprietaire'))
  }

  async function chargerEssai() {
    const db = await preparerBase()
    // Anciennes données (patients sans comptes) : on ajoute seulement les comptes ; appareil vide : toutes les données d'essai
    if (medecins.length) await db.bulkDocs(comptesEssai(medecins))
    else await reinitialiserDonneesTest(db)
    recharger()
  }

  return (
    <>
      <h1>Aucun compte sur cet appareil</h1>
      <div className="liste-medecins">
        <p className="texte-blanc">Pour commencer, l'administrateur crée son compte. Ensuite, il crée ceux du personnel dans Paramètres.</p>
        <form className="formulaire-code" onSubmit={creerProprietaire}>
          <label className="texte-blanc">Nom de l'administrateur
            <input className="champ-prenom" value={nom} onChange={(e) => { setNom(e.target.value); setErreur('') }} aria-label="Nom de l'administrateur" />
          </label>
          <label className="texte-blanc">Prénoms
            <input className="champ-prenom" value={prenoms} onChange={(e) => { setPrenoms(e.target.value); setErreur('') }} aria-label="Prénoms de l'administrateur" />
          </label>
          <label className="texte-blanc">Téléphone
            <input className="champ-prenom" inputMode="tel" value={telephone} onChange={(e) => { setTelephone(e.target.value); setErreur('') }} aria-label="Téléphone de l'administrateur" />
          </label>
          <label className="texte-blanc">Son code (4 à 6 chiffres)
            <input className="champ-pin" type="password" inputMode="numeric" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setErreur('') }} aria-label="Code de l'administrateur" />
          </label>
          <label className="texte-blanc">Le même code une deuxième fois
            <input className="champ-pin" type="password" inputMode="numeric" value={confirmation} onChange={(e) => { setConfirmation(e.target.value.replace(/\D/g, '').slice(0, 6)); setErreur('') }} aria-label="Confirmer le code de l'administrateur" />
          </label>
          {erreur && <p className="erreur-pin" role="alert">{erreur}</p>}
          <button type="submit" className="bouton bouton-primaire gros">Créer le compte de l'administrateur</button>
        </form>
        <p className="texte-blanc petit">Pour un essai seulement : charger les données fictives (patients, médecins, comptes Aminata, Fatou…, code {CODE_ESSAI}).</p>
        <button className="bouton bouton-secondaire" onClick={chargerEssai}>Charger les données d'essai</button>
        <button className="bouton-retour" onClick={retour}><ArrowLeft size={20} /> Retour</button>
      </div>
    </>
  )
}
