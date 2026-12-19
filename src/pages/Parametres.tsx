import { Settings } from 'lucide-react'
import { useEffect, useState } from 'react'
import { compter, preparerBase, reinitialiserDonneesTest, type Comptes } from '../db/base'

export function Parametres() {
  const [comptes, setComptes] = useState<Comptes | null>(null)
  const [enCours, setEnCours] = useState(false)
  const [message, setMessage] = useState('')

  const rafraichir = () => preparerBase().then(compter).then(setComptes)
  useEffect(() => {
    rafraichir()
  }, [])

  async function reinitialiser() {
    if (!window.confirm('Effacer toutes les données et remettre les données de test de départ ?')) return
    setEnCours(true)
    await reinitialiserDonneesTest(await preparerBase())
    await rafraichir()
    setEnCours(false)
    setMessage('Les données de test ont été remises à zéro.')
  }

  return (
    <section className="carte page-vide">
      <h1>
        <Settings size={30} className="icone-bleue" /> Paramètres
      </h1>
      <p className="a-venir">Plus tard ici : services, médecins, assureurs, prestations et prix.</p>

      <h2>Données enregistrées sur cet appareil</h2>
      {comptes ? (
        <ul className="comptes">
          <li><strong>{comptes.patients}</strong> patients</li>
          <li><strong>{comptes.medecins}</strong> médecins</li>
          <li><strong>{comptes.services}</strong> services</li>
          <li><strong>{comptes.rendezVous}</strong> rendez-vous</li>
        </ul>
      ) : (
        <p>Chargement…</p>
      )}

      <details className="zone-test">
        <summary>Zone de test</summary>
        <p>Les données actuelles sont fictives. Ce bouton efface tout ce qui a été saisi sur cet appareil et remet les données de départ.</p>
        <button className="bouton-danger" onClick={reinitialiser} disabled={enCours}>
          {enCours ? 'Réinitialisation…' : 'Réinitialiser les données de test'}
        </button>
        {message && <p className="message-ok">{message}</p>}
      </details>
    </section>
  )
}
