import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { preparerBase } from './db/base'
import { surveillerRelais } from './relais'
import { demarrerSynchro } from './synchro'
import './styles.css'

// Au premier lancement sur un appareil, on remplit la base avec les données d'essai.
// Puis on relance la synchronisation si elle a été activée sur cet appareil (tâche 4.1).
preparerBase()
  .then(() => {
    demarrerSynchro()
    surveillerRelais() // si le PC relais change d'adresse sur le Wi-Fi, on le retrouve
  })
  .catch((e) => console.error('Base locale :', e))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
