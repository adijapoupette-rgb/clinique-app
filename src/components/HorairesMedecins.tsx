import { Clock, Save } from 'lucide-react'
import { useState } from 'react'
import { sauverHoraires } from '../actionsRdv'
import { nomMedecin, useListe } from '../db/hooks'
import type { Horaires, Medecin } from '../db/types'
import { verifierHoraires } from '../rendezvous'
import { useUtilisateur } from '../utilisateur'
import { Carte } from './ui'

const JOURS: [number, string][] = [[1, 'Lun'], [2, 'Mar'], [3, 'Mer'], [4, 'Jeu'], [5, 'Ven'], [6, 'Sam'], [0, 'Dim']]
// Heures proposées (format 24 h, toutes les 15 minutes de 6 h à 22 h)
const HEURES = Array.from({ length: (22 - 6) * 4 + 1 }, (_, i) => `${String(6 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`)

function ChoixHeure({ valeur, changer, libelle, vide }: { valeur?: string; changer: (v: string) => void; libelle: string; vide?: boolean }) {
  return (
    <select value={valeur ?? ''} onChange={(e) => changer(e.target.value)} aria-label={libelle}>
      {vide && <option value="">—</option>}
      {HEURES.map((h) => <option key={h}>{h}</option>)}
    </select>
  )
}

const PAR_DEFAUT: Horaires = { jours: [1, 2, 3, 4, 5], debut: '08:00', fin: '16:00', dureeRdv: 30 }

/** Tâche 2.1 : horaires de travail de chaque médecin (jours, heures, durée d'un RDV). */
export function HorairesMedecins() {
  const medecins = useListe<Medecin>('medecin')
  return (
    <Carte titre="Horaires des médecins" icone={Clock}>
      {medecins?.map((m) => <LigneMedecin key={m._id + (m._rev ?? '')} medecin={m} />)}
    </Carte>
  )
}

function LigneMedecin({ medecin }: { medecin: Medecin }) {
  const { utilisateur } = useUtilisateur()
  const [h, setH] = useState<Horaires>(medecin.horaires ?? PAR_DEFAUT)
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null)
  const maj = (x: Partial<Horaires>) => { setH({ ...h, ...x }); setMessage(null) }

  async function sauver() {
    const nettoye = { ...h, pauseDebut: h.pauseDebut || undefined, pauseFin: h.pauseFin || undefined }
    const erreur = verifierHoraires(nettoye)
    if (erreur) return setMessage({ ok: false, texte: erreur })
    await sauverHoraires(medecin, nettoye, utilisateur!)
    setMessage({ ok: true, texte: 'Horaires enregistrés. L\'accueil est prévenu.' })
  }

  return (
    <fieldset className="horaires">
      <legend>{nomMedecin(medecin)}</legend>
      <div className="choix-boutons jours">
        {JOURS.map(([n, l]) => {
          const actif = h.jours.includes(n)
          return (
            <button type="button" key={n} className={actif ? 'choisi' : ''} aria-pressed={actif} onClick={() => maj({ jours: actif ? h.jours.filter((j) => j !== n) : [...h.jours, n].sort() })}>
              {l}
            </button>
          )
        })}
      </div>
      <div className="horaires-heures">
        <span>De <ChoixHeure libelle="Début" valeur={h.debut} changer={(v) => maj({ debut: v })} /> à <ChoixHeure libelle="Fin" valeur={h.fin} changer={(v) => maj({ fin: v })} /></span>
        <span>Pause <ChoixHeure libelle="Début de pause" vide valeur={h.pauseDebut} changer={(v) => maj({ pauseDebut: v })} /> à <ChoixHeure libelle="Fin de pause" vide valeur={h.pauseFin} changer={(v) => maj({ pauseFin: v })} /></span>
        <label>RDV de <input type="number" min={5} max={240} step={5} value={h.dureeRdv} onChange={(e) => maj({ dureeRdv: Number(e.target.value) })} /> min</label>
        <button className="bouton bouton-primaire petit" onClick={sauver}><Save size={16} /> Enregistrer</button>
      </div>
      {message && <p className={message.ok ? 'message-ok' : 'champ-message-erreur'}>{message.texte}</p>}
    </fieldset>
  )
}
