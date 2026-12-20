import { BarChart3, ChevronLeft, ChevronRight, ShieldCheck } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { fcfa, libelleMode, MODES, resumeJournee } from '../../caisse'
import { Carte, Chargement } from '../../components/ui'
import { dateISO } from '../../db/donneesTest'
import { useAnnuaire, useListe } from '../../db/hooks'
import type { Cloture, Paiement } from '../../db/types'
import { ajouterJours, dateDepuisIso, NOMS_JOURS } from '../../rendezvous'
import { heure } from '../../utils/dates'
import { isoVersFr } from '../../utils/texte'

/** Tâche 3.7 : recettes du jour pour l'administrateur. */
export function Rapports() {
  const [params, setParams] = useSearchParams()
  const aujourdhui = dateISO(new Date())
  const date = params.get('date') ?? aujourdhui
  const paiements = useListe<Paiement>('paiement')
  const clotures = useListe<Cloture>('cloture')
  const annuaire = useAnnuaire()
  if (paiements === null || clotures === null || !annuaire.pret) return <Chargement />

  const r = resumeJournee(paiements, date)
  const changer = (d: string) => setParams(d === aujourdhui ? {} : { date: d })
  const cloturesJour = clotures.filter((c) => c.date === date)

  // Parts assureurs en attente : tous les paiements non annulés avec une part assureur (tiers payant à réclamer)
  const enAttente = new Map<string, { nombre: number; montant: number }>()
  for (const p of paiements.filter((x) => !x.annulation && x.totalAssureur > 0 && x.assureur)) {
    const a = enAttente.get(p.assureur!) ?? { nombre: 0, montant: 0 }
    enAttente.set(p.assureur!, { nombre: a.nombre + 1, montant: a.montant + p.totalAssureur })
  }
  const totalAttente = [...enAttente.values()].reduce((s, a) => s + a.montant, 0)

  return (
    <div className="pile">
      <div className="barre-date carte">
        <button className="bouton bouton-secondaire petit" onClick={() => changer(ajouterJours(date, -1))} aria-label="Jour précédent"><ChevronLeft size={20} /></button>
        <strong>{NOMS_JOURS[dateDepuisIso(date).getDay()]} {isoVersFr(date)}</strong>
        <button className="bouton bouton-secondaire petit" onClick={() => changer(ajouterJours(date, 1))} aria-label="Jour suivant"><ChevronRight size={20} /></button>
        <input type="date" value={date} onChange={(e) => e.target.value && changer(e.target.value)} aria-label="Choisir une date" />
      </div>

      <div className="chiffres-cles">
        <div className="compteur c-vert"><span>Encaissé</span><strong>{fcfa(r.encaisse)}</strong><small>{r.nombre} reçu(s)</small></div>
        <div className="compteur c-bleu"><span>Parts assureurs du jour</span><strong>{fcfa(r.partsAssureurs)}</strong></div>
        <div className="compteur c-orange"><span>Remises</span><strong>{fcfa(r.remises)}</strong><small>{r.annules.length} paiement(s) annulé(s)</small></div>
      </div>

      <div className="grille-rapports">
        <Carte titre="Par mode de paiement" icone={BarChart3}>
          <table className="tableau">
            <tbody>
              {MODES.map((m) => <tr key={m.mode}><td>{m.libelle}</td><td className="montant">{fcfa(r.parMode[m.mode])}</td></tr>)}
            </tbody>
          </table>
        </Carte>
        <Carte titre="Par caissier">
          {r.parCaissier.length === 0 ? <p className="a-venir">—</p> : (
            <table className="tableau">
              <tbody>{r.parCaissier.map((c) => <tr key={c.nom}><td>{c.nom}</td><td>{c.nombre} reçu(s)</td><td className="montant">{fcfa(c.montant)}</td></tr>)}</tbody>
            </table>
          )}
        </Carte>
        <Carte titre="Par prestation">
          {r.parPrestation.length === 0 ? <p className="a-venir">—</p> : (
            <table className="tableau">
              <thead><tr><th>Prestation</th><th>Nombre</th><th>Payé patient</th><th>Part assureur</th></tr></thead>
              <tbody>{r.parPrestation.map((p) => <tr key={p.nom}><td>{p.nom}</td><td>{p.nombre}</td><td className="montant">{fcfa(p.montant)}</td><td className="montant">{fcfa(p.assureur)}</td></tr>)}</tbody>
            </table>
          )}
        </Carte>
        <Carte titre="Clôtures de caisse">
          {cloturesJour.length === 0 ? <p className="a-venir">Aucune clôture ce jour-là.</p> : (
            <table className="tableau">
              <thead><tr><th>Heure</th><th>Caissier</th><th>Attendu</th><th>Compté</th><th>Écart</th></tr></thead>
              <tbody>
                {cloturesJour.map((c) => (
                  <tr key={c._id}>
                    <td>{heure(new Date(c.creeLe))}</td><td>{c.caissier}</td><td>{fcfa(c.attenduEspeces)}</td><td>{fcfa(c.compteEspeces)}</td>
                    <td className={c.ecart === 0 ? 'texte-ok' : 'texte-alerte'} title={c.commentaire}>{c.ecart > 0 ? '+' : ''}{fcfa(c.ecart)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Carte>
      </div>

      <Carte titre={`Parts assureurs en attente — ${fcfa(totalAttente)}`} icone={ShieldCheck}>
        <p className="a-venir">Montants à réclamer aux assureurs (tous les jours). Les bordereaux mensuels viendront plus tard.</p>
        {enAttente.size === 0 ? <p className="a-venir">Rien en attente.</p> : (
          <table className="tableau">
            <thead><tr><th>Assureur</th><th>Reçus</th><th>Montant</th></tr></thead>
            <tbody>{[...enAttente.entries()].sort((a, b) => b[1].montant - a[1].montant).map(([nom, a]) => <tr key={nom}><td>{nom}</td><td>{a.nombre}</td><td className="montant">{fcfa(a.montant)}</td></tr>)}</tbody>
          </table>
        )}
      </Carte>

      {r.annules.length > 0 && (
        <Carte titre="Paiements annulés">
          <table className="tableau">
            <thead><tr><th>Reçu</th><th>Patient</th><th>Montant</th><th>Mode</th><th>Annulé par</th><th>Motif</th></tr></thead>
            <tbody>
              {r.annules.map((p) => {
                const pat = annuaire.patient.get(p.patientId)
                return <tr key={p._id}><td>{p.numeroRecu}</td><td>{pat?.nom} {pat?.prenoms}</td><td>{fcfa(p.montantPaye)}</td><td>{libelleMode(p.mode)}</td><td>{p.annulation!.par}</td><td>{p.annulation!.motif}</td></tr>
              })}
            </tbody>
          </table>
        </Carte>
      )}
    </div>
  )
}
