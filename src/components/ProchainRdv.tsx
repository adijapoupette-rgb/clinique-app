import { CalendarClock, CalendarPlus } from 'lucide-react'
import { useState } from 'react'
import { programmerRdv } from '../actionsRdv'
import { dateISO } from '../db/donneesTest'
import { useDocument, useListe } from '../db/hooks'
import type { Medecin, Passage, RendezVous } from '../db/types'
import { nouveauRendezVous, rdvAVenirPatient } from '../rendezvous'
import { useUtilisateur } from '../utilisateur'
import { isoVersFr } from '../utils/texte'
import { ChoixCreneau } from './ChoixCreneau'
import { Carte, Champ } from './ui'

/** Tâche 2.5 : le médecin fixe le prochain rendez-vous depuis la consultation. */
export function ProchainRdv({ passage }: { passage: Passage }) {
  const { utilisateur } = useUtilisateur()
  const medecin = useDocument<Medecin>(passage.medecinId)
  const rdvs = useListe<RendezVous>('rdv')
  const [date, setDate] = useState('')
  const [heure, setHeure] = useState('')
  const [motif, setMotif] = useState('Contrôle')
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null)
  if (!medecin || rdvs === null) return null

  const prevus = rdvAVenirPatient(rdvs, passage.patientId, dateISO(new Date())).filter((r) => r.date > passage.date)

  async function planifier() {
    if (!medecin || !date || !heure) return
    try {
      await programmerRdv(nouveauRendezVous({ patientId: passage.patientId, medecin, date, heure, motif, creePar: utilisateur!.nom }), utilisateur!)
      setMessage({ ok: true, texte: `RDV planifié le ${isoVersFr(date)} à ${heure}. L'accueil est prévenu.` })
      setDate('')
      setHeure('')
    } catch (e) {
      setMessage({ ok: false, texte: (e as Error).message })
    }
  }

  return (
    <Carte titre="Prochain rendez-vous" icone={CalendarClock}>
      {prevus.length > 0 && (
        <ul className="liste-simple">
          {prevus.map((r) => <li key={r._id}><strong>{isoVersFr(r.date)} à {r.heure}</strong> — {r.motif}</li>)}
        </ul>
      )}
      <ChoixCreneau medecin={medecin} rdvs={rdvs} date={date} heure={heure} changerDate={(d) => { setDate(d); setMessage(null) }} changerHeure={setHeure} />
      <Champ libelle="Motif">
        <input value={motif} onChange={(e) => setMotif(e.target.value)} />
      </Champ>
      {message && <p className={message.ok ? 'message-ok' : 'champ-message-erreur'}>{message.texte}</p>}
      <button className="bouton bouton-orange" onClick={planifier} disabled={!date || !heure}>
        <CalendarPlus size={20} /> Planifier un RDV{date && heure ? ` le ${isoVersFr(date)} à ${heure}` : ''}
      </button>
    </Carte>
  )
}
