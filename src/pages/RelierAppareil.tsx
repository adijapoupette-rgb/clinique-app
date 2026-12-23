// « Relier cet appareil au relais » : on scanne le QR code du PC relais (ou on tape son adresse et son code),
// puis l'appareil se synchronise avec les autres. Accessible sans se connecter : sur un appareil neuf,
// les comptes n'existent pas encore, ils arrivent justement par le relais.
import { ArrowLeft, CheckCircle2, Download, QrCode, RefreshCw, Wifi } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ScannerQr } from '../components/ScannerQr'
import { formaterCode, lireQrRelais, normaliserCode, normaliserIp, reglageRelais } from '../relais'
import { demarrerSynchro, ecrireReglages, estAdresseLocale, lireReglages, rejoindre, testerConnexion, type ReglageCible } from '../synchro'

type Etape =
  | { nom: 'saisie' }
  | { nom: 'scanner' }
  | { nom: 'connexion' }
  | { nom: 'choix'; reglage: ReglageCible; fiches: number }
  | { nom: 'copie' }
  | { nom: 'fini'; texte: string }

export function RelierAppareil() {
  const [params] = useSearchParams()
  const naviguer = useNavigate()
  const [ip, setIp] = useState(params.get('r') ?? '')
  const [code, setCode] = useState(params.get('c') ? formaterCode(params.get('c')!) : '')
  const [etape, setEtape] = useState<Etape>({ nom: 'saisie' })
  const [message, setMessage] = useState('')
  const [rejoindreOuvert, setRejoindreOuvert] = useState(false)
  const depuisQr = !!(params.get('r') && params.get('c'))

  async function connecter(ipSaisie: string, codeSaisi: string) {
    const ipOk = normaliserIp(ipSaisie)
    const codeOk = normaliserCode(codeSaisi)
    if (!ipOk) return setMessage('Adresse du relais incorrecte. Elle ressemble à 192.168.1.10 (4 nombres séparés par des points).')
    if (!codeOk) return setMessage('Code incorrect. Il a 8 caractères, par exemple K7MP-Q4XZ.')
    setMessage('')
    setEtape({ nom: 'connexion' })
    const reglage = reglageRelais(ipOk, codeOk)
    const res = await testerConnexion(reglage)
    if (!res.ok) {
      setEtape({ nom: 'saisie' })
      return setMessage(res.erreur)
    }
    // Appareil déjà relié à ce relais (le relais a seulement changé d'adresse) : on garde ses données.
    const actuel = lireReglages().relais
    if (actuel?.actif && actuel.motDePasse === reglage.motDePasse) {
      activer(reglage, 'Nouvelle adresse du relais enregistrée. La synchronisation reprend.')
      return
    }
    setEtape({ nom: 'choix', reglage, fiches: res.fiches })
  }

  function activer(reglage: ReglageCible, texte: string) {
    ecrireReglages({ ...lireReglages(), relais: { ...reglage, actif: true } })
    demarrerSynchro()
    setEtape({ nom: 'fini', texte })
  }

  async function copierDuRelais(reglage: ReglageCible) {
    setEtape({ nom: 'copie' })
    try {
      await rejoindre(reglage)
      activer(reglage, 'Cet appareil a maintenant les mêmes données que les autres. Il reste relié au relais.')
    } catch {
      setEtape({ nom: 'choix', reglage, fiches: 0 })
      setMessage('La copie a échoué. Vérifie le Wi-Fi et réessaie.')
    }
  }

  function lu(texte: string) {
    const r = lireQrRelais(texte)
    if (!r) {
      setEtape({ nom: 'saisie' })
      return setMessage('Ce QR code n\'est pas celui du relais MEDIGEST. Réessaie en visant le QR code du PC relais.')
    }
    setIp(r.ip)
    setCode(formaterCode(r.code))
    connecter(r.ip, r.code)
  }

  return (
    <div className="ecran-relier">
      <section className="carte carte-relier">
        <div className="carte-entete">
          <h2><Wifi size={24} className="icone-bleue" /> Relier cet appareil au relais</h2>
        </div>

        {etape.nom === 'saisie' && (
          <>
            <p>Le relais est le PC de la clinique qui partage les données entre tous les appareils. Son écran affiche un QR code.</p>
            {!depuisQr && (
              <button className="bouton bouton-primaire bouton-large" onClick={() => { setMessage(''); setEtape({ nom: 'scanner' }) }}>
                <QrCode size={22} /> Scanner le QR code du relais
              </button>
            )}
            <p className="petit-texte">{depuisQr ? 'Vérifie puis appuie sur « Relier ».' : 'Pas de caméra ? Tape les deux informations affichées sous le QR code :'}</p>
            <form className="grille-2" onSubmit={(e) => { e.preventDefault(); connecter(ip, code) }}>
              <label className="champ"><span className="champ-libelle">Adresse du relais</span>
                <input value={ip} onChange={(e) => setIp(e.target.value)} placeholder="192.168.1.10" inputMode="decimal" autoComplete="off" aria-label="Adresse du relais" />
              </label>
              <label className="champ"><span className="champ-libelle">Code du relais</span>
                <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="K7MP-Q4XZ" autoComplete="off" autoCapitalize="characters" aria-label="Code du relais" />
              </label>
              <div className="barre-boutons gauche">
                <button className="bouton bouton-vert" type="submit"><Wifi size={18} /> Relier</button>
              </div>
            </form>
            {estAdresseLocale(`http://${ip || '192.168.0.1'}`) && (
              <p className="petit-texte">Utilise Chrome. La première fois, Chrome demande l'autorisation d'accéder au réseau local : réponds « Autoriser ».</p>
            )}
          </>
        )}

        {etape.nom === 'scanner' && (
          <>
            <ScannerQr surLecture={lu} surErreur={(m) => { setEtape({ nom: 'saisie' }); setMessage(m) }} />
            <button className="bouton bouton-secondaire" onClick={() => setEtape({ nom: 'saisie' })}>Taper l'adresse et le code à la place</button>
          </>
        )}

        {etape.nom === 'connexion' && <p><RefreshCw size={18} className="tourne" /> Connexion au relais… (si Chrome demande l'accès au réseau local, réponds « Autoriser »)</p>}

        {etape.nom === 'choix' && (
          <>
            <p className="succes"><CheckCircle2 size={20} /> Relais trouvé{etape.fiches ? ` : ${etape.fiches} fiche(s) dedans` : ', il est encore vide'}.</p>
            {etape.fiches === 0 ? (
              <>
                <p>C'est le <strong>premier appareil</strong> relié : ses données sont envoyées au relais, puis partagées avec les appareils suivants.</p>
                <div className="barre-boutons gauche">
                  <button className="bouton bouton-vert" onClick={() => activer(etape.reglage, 'Cet appareil est relié. Ses données sont envoyées au relais.')}><RefreshCw size={18} /> Envoyer les données de cet appareil</button>
                </div>
              </>
            ) : (
              <>
                <p>Les autres appareils de la clinique sont déjà reliés. Cet appareil va <strong>recevoir leurs données</strong>. Ce qui était sur cet appareil (par exemple les données d'essai) sera <strong>effacé</strong>.</p>
                {!rejoindreOuvert ? (
                  <div className="barre-boutons gauche">
                    <button className="bouton bouton-vert" onClick={() => setRejoindreOuvert(true)}><Download size={18} /> Recevoir les données de la clinique</button>
                  </div>
                ) : (
                  <div className="info encadre">
                    <span>Les données de <strong>cet appareil</strong> seront effacées et remplacées par celles du relais.</span>
                    <button className="bouton-danger" onClick={() => copierDuRelais(etape.reglage)}>Confirmer</button>
                    <button className="bouton bouton-secondaire petit" onClick={() => setRejoindreOuvert(false)}>Annuler</button>
                  </div>
                )}
                <details className="zone-test">
                  <summary>Cet appareil a des données à garder ?</summary>
                  <p className="petit-texte">Si cet appareil a servi seul jusqu'ici avec de vrais patients, ses données peuvent être ajoutées à celles du relais au lieu d'être effacées.</p>
                  <button className="bouton bouton-secondaire" onClick={() => activer(etape.reglage, 'Cet appareil est relié. Ses données sont ajoutées à celles du relais.')}>Garder mes données et les ajouter au relais</button>
                </details>
              </>
            )}
          </>
        )}

        {etape.nom === 'copie' && <p><RefreshCw size={18} className="tourne" /> Copie des données du relais… Ne ferme pas l'app.</p>}

        {etape.nom === 'fini' && (
          <>
            <p className="succes"><CheckCircle2 size={20} /> {etape.texte}</p>
            <p className="petit-texte">En haut de l'écran, le voyant « À jour » passe au vert quand tout est synchronisé.</p>
            <button className="bouton bouton-primaire" onClick={() => naviguer('/')}>Continuer</button>
          </>
        )}

        {message && <p className="champ-message-erreur" role="alert">{message}</p>}

        {etape.nom !== 'fini' && etape.nom !== 'copie' && (
          <button className="bouton-retour bouton-retour-sombre" onClick={() => naviguer('/')}><ArrowLeft size={18} /> Retour</button>
        )}
      </section>
    </div>
  )
}
