// Étape 4 : comptes et codes PIN (4.3), synchronisation (4.1), sauvegarde (4.2).
import { CloudUpload, Download, KeyRound, Plus, QrCode, RefreshCw, Upload, Users, Wifi } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { creerCompte, peutDesactiver, reinitialiserCode, rolesDuCompte, verifierCode } from '../comptes'
import { enregistrer, preparerBase } from '../db/base'
import { nomAffiche, verifierIdentite } from '../equipe'
import { useListe } from '../db/hooks'
import type { Compte, Medecin } from '../db/types'
import { libelleRole, libelleRoles, ROLES, type Role } from '../roles'
import { creerSauvegarde, lireSauvegarde, restaurer, telecharger, type FichierSauvegarde } from '../sauvegarde'
import {
  demarrerSynchro, ecouterEtats, ecrireReglages, estAdresseLocale, lireEtats, lireReglages, NOMS_CIBLES, rejoindre, testerConnexion, verifierAdresse,
  type CibleSynchro, type ReglageCible,
} from '../synchro'
import { formaterTelephone, isoVersFr } from '../utils/texte'
import { Carte, Pastilles } from './ui'

// ---------- 4.3 Comptes ----------

const TOUS_ROLES: Role[] = ROLES.map((r) => r.role)
const versLibelles = (roles: Role[]) => roles.map(libelleRole)
const depuisLibelles = (l: string[]) => TOUS_ROLES.filter((r) => l.includes(libelleRole(r)))

export function ComptesCarte() {
  const comptes = useListe<Compte>('compte')
  const medecins = useListe<Medecin>('medecin')
  const [roles, setRoles] = useState<Role[]>(['accueil'])
  const [nom, setNom] = useState('')
  const [prenoms, setPrenoms] = useState('')
  const [telephone, setTelephone] = useState('')
  const [medecinId, setMedecinId] = useState('')
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const estMedecin = roles.includes('medecin')

  async function ajouter() {
    if (!roles.length) return setMessage('Choisis au moins un rôle.')
    const medecin = medecins?.find((m) => m._id === medecinId)
    if (estMedecin && !medecin) return setMessage('Choisis le médecin.')
    // Nom, prénoms et téléphone obligatoires. Pour un médecin, ils viennent de sa fiche (carte « Médecins »).
    let identite
    try {
      identite = verifierIdentite(medecin ? { nom: medecin.nom, prenoms: medecin.prenoms, telephone: medecin.telephone } : { nom, prenoms, telephone })
    } catch (err) {
      return setMessage(medecin ? `Fiche du médecin incomplète : ${(err as Error).message}` : (err as Error).message)
    }
    const nomFinal = medecin ? `${medecin.titre} ${medecin.nom} ${medecin.prenoms}` : nomAffiche(identite)
    const e = verifierCode(code)
    if (e) return setMessage(e)
    await enregistrer(await preparerBase(), await creerCompte({ nom: nomFinal, ...identite, roles, medecinId: estMedecin ? medecin?._id : undefined, code }))
    setNom('')
    setPrenoms('')
    setTelephone('')
    setCode('')
    setMessage(`Compte créé pour ${nomFinal}. Donne-lui ce code provisoire : à sa première connexion, l'app lui demandera de choisir son propre code.`)
  }

  const ordre = (c: Compte) => TOUS_ROLES.indexOf(rolesDuCompte(c)[0])
  const tries = (comptes ?? []).sort((a, b) => ordre(a) - ordre(b) || a.nom.localeCompare(b.nom, 'fr'))
  return (
    <Carte titre="Comptes et codes PIN" icone={Users}>
      <p className="a-venir">Chaque personne a son compte et son code personnel (4 à 6 chiffres). L'administrateur donne un code provisoire ; la personne choisit le sien à sa première connexion, et l'administrateur ne le connaît pas. Code oublié : « Réinitialiser le code » donne un nouveau code provisoire. Chacun ne voit que ce dont il a besoin pour son travail. Dans une petite clinique, une même personne peut avoir plusieurs rôles (ex. accueil + infirmière).</p>
      <div className="tableau-defilant">
        <table className="tableau">
          <thead><tr><th>Nom</th><th>Rôles</th><th>État</th><th></th></tr></thead>
          <tbody>{tries.map((c) => <LigneCompte key={c._id + c._rev} c={c} tous={tries} />)}</tbody>
        </table>
      </div>
      <h3 className="sous-titre">Nouveau compte</h3>
      <p className="petit-texte">Nom, prénoms et téléphone sont obligatoires. Pour un médecin, ils viennent de sa fiche (carte « Médecins »). Rôles (un ou plusieurs) :</p>
      <Pastilles options={versLibelles(TOUS_ROLES)} choisies={versLibelles(roles)} changer={(l) => { setRoles(depuisLibelles(l)); setMessage('') }} />
      <form className="ajout-ligne large" onSubmit={(e) => { e.preventDefault(); ajouter() }}>
        {estMedecin && (
          <select value={medecinId} onChange={(e) => setMedecinId(e.target.value)} aria-label="Médecin">
            <option value="">{medecins?.length ? 'Choisir le médecin…' : 'Aucun médecin : ajoute-le d’abord dans « Médecins »'}</option>
            {medecins?.map((m) => <option key={m._id} value={m._id}>{m.titre} {m.nom} {m.prenoms}</option>)}
          </select>
        )}
        {!estMedecin && (
          <>
            <input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom" aria-label="Nom du nouveau compte" />
            <input value={prenoms} onChange={(e) => setPrenoms(e.target.value)} placeholder="Prénoms" aria-label="Prénoms du nouveau compte" />
            <input inputMode="tel" value={telephone} onChange={(e) => setTelephone(e.target.value)} placeholder="Téléphone" aria-label="Téléphone du nouveau compte" />
          </>
        )}
        <input type="password" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="Code provisoire" aria-label="Code provisoire du nouveau compte" />
        <button className="bouton bouton-primaire" type="submit"><Plus size={18} /> Créer le compte</button>
      </form>
      {message && <p className={message.startsWith('Compte créé') ? 'message-ok' : 'champ-message-erreur'}>{message}</p>}
    </Carte>
  )
}

function LigneCompte({ c, tous }: { c: Compte; tous: Compte[] }) {
  const [ouvert, setOuvert] = useState<'' | 'code' | 'roles'>('')
  const [code, setCode] = useState('')
  const [roles, setRoles] = useState<Role[]>(rolesDuCompte(c))
  const [message, setMessage] = useState('')

  async function changerCode() {
    try {
      await enregistrer(await preparerBase(), await reinitialiserCode(c, code))
    } catch (e) {
      setMessage((e as Error).message)
    }
  }
  async function changerRoles() {
    if (!roles.length) return setMessage('Il faut au moins un rôle.')
    if (roles.includes('medecin') && !c.medecinId) return setMessage('Pour un médecin, crée un nouveau compte en choisissant le médecin.')
    const sansProprio = rolesDuCompte(c).includes('proprietaire') && !roles.includes('proprietaire')
    if (sansProprio && !peutDesactiver(c, tous)) return setMessage('Il faut garder au moins un administrateur actif.')
    await enregistrer(await preparerBase(), { ...c, role: roles[0], roles })
  }
  async function basculer() {
    if (c.actif && !peutDesactiver(c, tous)) return setMessage('Il faut garder au moins un administrateur actif.')
    await enregistrer(await preparerBase(), { ...c, actif: !c.actif })
  }

  return (
    <tr className={c.actif ? '' : 'ligne-annulee'}>
      <td>{c.nom}{c.telephone && <small className="a-venir"><br />{formaterTelephone(c.telephone)}</small>}{c.essai && <small className="a-venir"> (code d'essai 1234)</small>}</td>
      <td>{libelleRoles(rolesDuCompte(c))}</td>
      <td>{c.actif ? 'Actif' : 'Désactivé'}{c.actif && c.codeProvisoire && <small className="a-venir"><br />Code provisoire : pas encore changé</small>}</td>
      <td>
        {ouvert === 'code' ? (
          <form className="ajout-ligne" onSubmit={(e) => { e.preventDefault(); changerCode() }}>
            <input type="password" inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="Code provisoire" aria-label={`Code provisoire pour ${c.nom}`} autoFocus />
            <button className="bouton bouton-vert petit" type="submit">Enregistrer</button>
          </form>
        ) : ouvert === 'roles' ? (
          <div>
            <Pastilles options={versLibelles(TOUS_ROLES)} choisies={versLibelles(roles)} changer={(l) => { setRoles(depuisLibelles(l)); setMessage('') }} />
            <button className="bouton bouton-vert petit" onClick={changerRoles}>Enregistrer les rôles</button>
          </div>
        ) : (
          <div className="barre-boutons gauche">
            <button className="bouton bouton-secondaire petit" onClick={() => setOuvert('code')}><KeyRound size={16} /> Réinitialiser le code</button>
            <button className="bouton bouton-secondaire petit" onClick={() => setOuvert('roles')}>Rôles</button>
            <button className="bouton bouton-secondaire petit" onClick={basculer}>{c.actif ? 'Désactiver' : 'Réactiver'}</button>
          </div>
        )}
        {message && <p className="champ-message-erreur">{message}</p>}
      </td>
    </tr>
  )
}

// ---------- 4.1 Synchronisation ----------

export function useEtatsSynchro() {
  const [, forcer] = useState(0)
  useEffect(() => ecouterEtats(() => forcer((n) => n + 1)), [])
  return lireEtats()
}

const VIDE: ReglageCible = { adresse: '', utilisateur: '', motDePasse: '', actif: false }

export function SynchroCarte() {
  const naviguer = useNavigate()
  return (
    <Carte titre="Synchronisation entre appareils" icone={Wifi}>
      <p className="a-venir">
        Pour que l'accueil et les médecins voient les mêmes patients, tous les appareils se relient à un <strong>relais</strong> :
        un PC Windows de la clinique, allumé pendant les heures d'ouverture. Sans relais, chaque appareil garde ses propres données.
      </p>
      <ol className="etapes-relais">
        <li>
          Sur le PC relais : télécharge le programme, double-clique dessus et suis les étapes (Suivant, Installer, Terminer).
          À la fin, son écran affiche un QR code.
          <div className="barre-boutons gauche">
            <a className="bouton bouton-secondaire" href={`${import.meta.env.BASE_URL}relais/MEDIGEST-Relais-Installation.exe`} download>
              <Download size={18} /> Programme « MEDIGEST Relais » (Windows)
            </a>
          </div>
        </li>
        <li>
          Sur chaque appareil : relie-le en scannant ce QR code.
          <div className="barre-boutons gauche">
            <button className="bouton bouton-primaire" onClick={() => naviguer('/relier')}><QrCode size={18} /> Relier cet appareil au relais</button>
          </div>
        </li>
      </ol>
      <details className="zone-test">
        <summary>Réglage manuel (avancé)</summary>
        <ReglageSynchro cible="relais" exemple="http://192.168.1.10:5984/medigest" />
      </details>
      <details className="zone-test">
        <summary>{NOMS_CIBLES.enLigne} (plus tard)</summary>
        <p className="a-venir">Même principe avec une adresse en https (service en ligne). Utile pour garder une copie hors de la clinique et pour l'administrateur à distance.</p>
        <ReglageSynchro cible="enLigne" exemple="https://exemple.cloudant.com/medigest" />
      </details>
    </Carte>
  )
}

function ReglageSynchro({ cible, exemple }: { cible: CibleSynchro; exemple: string }) {
  const [r, setR] = useState<ReglageCible>(() => lireReglages()[cible] ?? VIDE)
  const [message, setMessage] = useState('')
  const [enCours, setEnCours] = useState(false)
  const [rejoindreOuvert, setRejoindreOuvert] = useState(false)
  const etat = useEtatsSynchro()[cible]

  const changer = (champ: keyof ReglageCible, v: string) => { setR({ ...r, [champ]: v }); setMessage('') }

  function sauver(actif: boolean) {
    const tous = lireReglages()
    ecrireReglages({ ...tous, [cible]: { ...r, adresse: r.adresse.trim(), actif } })
    setR({ ...r, actif })
    demarrerSynchro()
  }

  async function tester(): Promise<boolean> {
    const e = verifierAdresse(r.adresse)
    if (e) { setMessage(e); return false }
    setEnCours(true)
    setMessage('Connexion…')
    const res = await testerConnexion(r)
    setEnCours(false)
    if (!res.ok) { setMessage(res.erreur); return false }
    setMessage(`Relais trouvé : ${res.fiches} fiche(s) dedans.`)
    return true
  }

  async function activer() {
    if (await tester()) {
      sauver(true)
      setMessage('Synchronisation activée. Les données de cet appareil sont envoyées au relais et celles des autres arrivent ici.')
    }
  }

  async function remplacer() {
    if (!(await tester())) return
    setEnCours(true)
    setMessage('Copie des données du relais…')
    try {
      await rejoindre(r)
      sauver(true)
      setMessage('Cet appareil a maintenant les mêmes données que le relais. La synchronisation est activée.')
    } catch {
      setMessage('La copie a échoué. Vérifie le réseau et réessaie.')
    }
    setEnCours(false)
    setRejoindreOuvert(false)
  }

  return (
    <div className="reglage-synchro">
      <h3 className="sous-titre">{NOMS_CIBLES[cible]} <VoyantCible etat={etat.etat} /></h3>
      <div className="grille-2">
        <label className="champ"><span className="champ-libelle">Adresse</span>
          <input value={r.adresse} onChange={(e) => changer('adresse', e.target.value)} placeholder={exemple} aria-label={`Adresse ${NOMS_CIBLES[cible]}`} />
        </label>
        <label className="champ"><span className="champ-libelle">Utilisateur</span>
          <input value={r.utilisateur} onChange={(e) => changer('utilisateur', e.target.value)} autoComplete="off" />
        </label>
        <label className="champ"><span className="champ-libelle">Mot de passe</span>
          <input type="password" value={r.motDePasse} onChange={(e) => changer('motDePasse', e.target.value)} autoComplete="off" />
        </label>
      </div>
      {estAdresseLocale(r.adresse) && <p className="petit-texte">Sur le Wi-Fi, utilise Chrome. La première fois, Chrome demande l'autorisation d'accéder au réseau local : réponds « Autoriser ».</p>}
      {etat.erreur && <p className="champ-message-erreur">{etat.erreur}</p>}
      {etat.derniere && <p className="petit-texte">Dernière synchro : {isoVersFr(etat.derniere.slice(0, 10))} à {new Date(etat.derniere).toTimeString().slice(0, 5)}</p>}
      <div className="barre-boutons gauche">
        {r.actif ? (
          <button className="bouton bouton-secondaire" onClick={() => { sauver(false); setMessage('Synchronisation arrêtée sur cet appareil.') }}>Arrêter la synchronisation</button>
        ) : (
          <>
            <button className="bouton bouton-vert" onClick={activer} disabled={enCours}><RefreshCw size={18} /> Premier appareil : envoyer mes données</button>
            <button className="bouton bouton-secondaire" onClick={() => setRejoindreOuvert(true)} disabled={enCours}><Download size={18} /> Autre appareil : rejoindre</button>
          </>
        )}
        <button className="bouton bouton-secondaire" onClick={tester} disabled={enCours}>Tester</button>
      </div>
      {rejoindreOuvert && (
        <div className="info encadre">
          <span>Les données de <strong>cet appareil</strong> seront effacées et remplacées par celles du relais.</span>
          <button className="bouton-danger" onClick={remplacer} disabled={enCours}>Confirmer : rejoindre</button>
          <button className="bouton bouton-secondaire petit" onClick={() => setRejoindreOuvert(false)}>Annuler</button>
        </div>
      )}
      {message && <p className="message-info">{message}</p>}
    </div>
  )
}

export function VoyantCible({ etat }: { etat: string }) {
  if (etat === 'arrete') return null
  const [classe, texte] =
    etat === 'a-jour' ? ['voyant-ok', 'À jour'] :
    etat === 'envoi' || etat === 'connexion' ? ['voyant-attente', 'Synchronisation…'] :
    etat === 'hors-ligne' ? ['voyant-ko', 'Relais injoignable'] : ['voyant-ko', 'Erreur']
  return <span className={`voyant ${classe}`}>{texte}</span>
}

// ---------- 4.2 Sauvegarde ----------

export function SauvegardeCarte() {
  const [message, setMessage] = useState('')
  const [fichier, setFichier] = useState<FichierSauvegarde | null>(null)
  const entree = useRef<HTMLInputElement>(null)
  const derniere = localStorage.getItem('medigest-derniere-sauvegarde')

  async function sauvegarder() {
    const f = await creerSauvegarde(await preparerBase())
    telecharger(f)
    setMessage(`Sauvegarde téléchargée (${f.fiches} fiches). Range le fichier sur une clé USB, un autre PC ou Google Drive.`)
  }

  async function choisirFichier(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      setFichier(lireSauvegarde(await f.text()))
      setMessage('')
    } catch (err) {
      setMessage((err as Error).message)
    }
    e.target.value = ''
  }

  async function confirmer() {
    if (!fichier) return
    const synchroActive = Object.values(lireReglages()).some((r) => r?.actif)
    await restaurer(fichier)
    setMessage(`Données restaurées : ${fichier.fiches} fiches du ${isoVersFr(fichier.creeLe.slice(0, 10))}.${synchroActive ? ' Attention : la synchronisation est active, les autres appareils peuvent renvoyer leurs données.' : ''}`)
    setFichier(null)
  }

  return (
    <Carte titre="Sauvegarde" icone={CloudUpload}>
      <p className="a-venir">Télécharge chaque soir un fichier avec toutes les données. En cas de panne ou de vol d'un appareil, on les remet avec « Restaurer ».</p>
      <p className="petit-texte">Dernière sauvegarde depuis cet appareil : {derniere ? `${isoVersFr(derniere.slice(0, 10))} à ${new Date(derniere).toTimeString().slice(0, 5)}` : 'jamais'}</p>
      <div className="barre-boutons gauche">
        <button className="bouton bouton-primaire" onClick={sauvegarder}><Download size={18} /> Télécharger une sauvegarde</button>
        <button className="bouton bouton-secondaire" onClick={() => entree.current?.click()}><Upload size={18} /> Restaurer…</button>
        <input ref={entree} type="file" accept=".json,application/json" hidden onChange={choisirFichier} aria-label="Fichier de sauvegarde" />
      </div>
      {fichier && (
        <div className="info encadre">
          <span>Sauvegarde du {isoVersFr(fichier.creeLe.slice(0, 10))} ({fichier.fiches} fiches). Toutes les données de cet appareil seront remplacées.</span>
          <button className="bouton-danger" onClick={confirmer}>Confirmer la restauration</button>
          <button className="bouton bouton-secondaire petit" onClick={() => setFichier(null)}>Annuler</button>
        </div>
      )}
      {message && <p className="message-info">{message}</p>}
    </Carte>
  )
}
