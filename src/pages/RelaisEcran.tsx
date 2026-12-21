// Écran ouvert sur le PC relais par le programme « MEDIGEST Relais » (et par son raccourci sur le Bureau).
// Il montre le QR code à scanner avec les tablettes et téléphones, et l'adresse + le code pour les PC sans caméra.
import { Eye, EyeOff, Wifi } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { formaterCode, lienAppairage, normaliserCode, normaliserIp } from '../relais'

export function RelaisEcran() {
  const [params] = useSearchParams()
  const naviguer = useNavigate()
  const ip = normaliserIp(params.get('r') ?? '')
  const code = normaliserCode(params.get('c') ?? '')
  const [svg, setSvg] = useState('')
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (!ip || !code) return
    import('qrcode')
      .then((QR) => QR.toString(lienAppairage(window.location.href, ip, code), { type: 'svg', margin: 2, errorCorrectionLevel: 'M' }))
      .then(setSvg)
      .catch(() => setSvg(''))
  }, [ip, code])

  if (!ip || !code) {
    return (
      <div className="ecran-relier">
        <section className="carte carte-relier">
          <h2>Relais MEDIGEST</h2>
          <p>Il manque l'adresse ou le code du relais. Sur le PC relais, double-clique sur l'icône « MEDIGEST Relais » du Bureau.</p>
        </section>
      </div>
    )
  }

  return (
    <div className="ecran-relier">
      <section className="carte carte-relier ecran-relais">
        <h2><Wifi size={28} className="icone-bleue" /> Le relais MEDIGEST est prêt</h2>
        <p>Laisse ce PC <strong>allumé</strong> pendant les heures d'ouverture. Tu peux fermer cette page : le relais continue de marcher.</p>

        <div className="relais-colonnes">
          <div className="relais-qr">
            {visible
              ? <div className="qr" aria-label="QR code du relais" dangerouslySetInnerHTML={{ __html: svg }} />
              : <div className="qr qr-cache">QR code masqué</div>}
            <button className="bouton bouton-secondaire petit" onClick={() => setVisible(!visible)}>
              {visible ? <><EyeOff size={16} /> Masquer</> : <><Eye size={16} /> Afficher</>}
            </button>
          </div>

          <div className="relais-explications">
            <h3 className="sous-titre">Tablette ou téléphone</h3>
            <ol>
              <li>Connecte-le au Wi-Fi de la clinique.</li>
              <li>Ouvre MEDIGEST dans Chrome et touche « Relier cet appareil au relais ».</li>
              <li>Touche « Scanner le QR code » et vise ce carré.</li>
            </ol>
            <p className="petit-texte">Tu peux aussi viser le QR code avec l'appareil photo du téléphone : le lien ouvre MEDIGEST.</p>

            <h3 className="sous-titre">PC sans caméra</h3>
            <p>Dans MEDIGEST, « Relier cet appareil au relais », puis tape :</p>
            <dl className="relais-valeurs">
              <dt>Adresse du relais</dt>
              <dd>{ip}</dd>
              <dt>Code du relais</dt>
              <dd>{visible ? formaterCode(code) : '••••-••••'}</dd>
            </dl>
          </div>
        </div>

        <div className="barre-boutons gauche">
          <button className="bouton bouton-primaire" onClick={() => naviguer(`/relier?r=127.0.0.1&c=${code}`)}>Utiliser aussi MEDIGEST sur ce PC</button>
        </div>
        <p className="petit-texte">Garde ce code pour le personnel : avec lui, un appareil reçoit les données de la clinique.</p>
      </section>
    </div>
  )
}
