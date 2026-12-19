import { CalendarX2 } from 'lucide-react'
import { dateISO } from '../db/donneesTest'
import type { Medecin, RendezVous } from '../db/types'
import { creneaux, dateDepuisIso, NOMS_JOURS, prochainsJours, travaille } from '../rendezvous'

const court = (iso: string) => {
  const d = dateDepuisIso(iso)
  return `${NOMS_JOURS[d.getDay()].slice(0, 3)}. ${d.getDate()}/${d.getMonth() + 1}`
}

/** Tâche 2.2 : choisir une date puis un créneau libre dans l'agenda d'un médecin. */
export function ChoixCreneau({ medecin, rdvs, date, heure, changerDate, changerHeure }: {
  medecin: Medecin; rdvs: RendezVous[]; date: string; heure: string; changerDate: (d: string) => void; changerHeure: (h: string) => void
}) {
  if (!medecin.horaires) return <p className="champ-message-erreur">Les horaires de ce médecin ne sont pas encore saisis (Paramètres).</p>
  const jours = prochainsJours(medecin, dateISO(new Date()), 7)
  const liste = creneaux(medecin, date, rdvs)
  return (
    <div className="choix-creneau">
      <div className="choix-boutons jours">
        {jours.map((j) => (
          <button type="button" key={j} className={j === date ? 'choisi' : ''} aria-pressed={j === date} onClick={() => { changerDate(j); changerHeure('') }}>
            {court(j)}
          </button>
        ))}
        <input type="date" value={date} min={dateISO(new Date())} onChange={(e) => { changerDate(e.target.value); changerHeure('') }} aria-label="Autre date" />
      </div>
      {date && !travaille(medecin, date) ? (
        <p className="a-venir"><CalendarX2 size={18} /> Le médecin ne consulte pas ce jour-là.</p>
      ) : date && liste.length === 0 ? (
        <p className="a-venir">Plus de créneau ce jour-là.</p>
      ) : (
        <div className="creneaux">
          {liste.map((c) => (
            <button type="button" key={c.heure} disabled={!c.libre} className={c.heure === heure ? 'choisi' : ''} aria-pressed={c.heure === heure} onClick={() => changerHeure(c.heure)} title={c.libre ? 'Libre' : 'Déjà pris'}>
              {c.heure}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
