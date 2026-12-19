import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { preparerBase } from './db/base'
import './styles.css'

// Au premier lancement sur un appareil, on remplit la base avec les données d'essai.
preparerBase().catch((e) => console.error('Base locale :', e))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
