import { Banknote, CheckCircle2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { encaisser, peutCaisse } from '../../actionsCaisse'
import { fcfa, MODES, monnaieARendre, totaux, verifierPaiement } from '../../caisse'
import { Carte, Chargement, Champ, ChoixBoutons } from '../../components/ui'
import { useDocument, useListe } from '../../db/hooks'
import type { Acte, DroitsCaisse, ModePaiement, Patient } from '../../db/types'
import { useUtilisateur } from '../../utilisateur'
import { EnteteDossier } from '../patient/FichePatient'

const entier = (t: string) => {
  const n = Number(t.replace(/\s/g, ''))
  return t.trim() === '' || !Number.isFinite(n) ? undefined : Math.round(n)
}

/** Tâches 3.2 et 3.3 : encaisser la part patient, choisir le mode de paiement. */
export function Encaisser() {
  const { numero } = useParams()
  const patient = useDocument<Patient>(`patient:${numero}`)
  const actes = useListe<Acte>('acte')
  const droits = useDocument<DroitsCaisse>('parametre:droits-caisse')
  if (patient === undefined || actes === null || droits === undefined) return <Chargement />
  if (!patient) return <p>Patient introuvable.</p>
  const aPayer = actes.filter((a) => a.patientId === patient._id && a.statut === 'a-payer')
  return <Formulaire patient={patient} aPayer={aPayer} droits={droits} />
}

function Formulaire({ patient, aPayer, droits }: { patient: Patient; aPayer: Acte[]; droits: DroitsCaisse | null }) {
  const { utilisateur } = useUtilisateur()
  const naviguer = useNavigate()
  const [choisis, setChoisis] = useState<string[]>(() => aPayer.map((a) => a._id))
  const [mode, setMode] = useState<ModePaiement>('especes')
  const [reference, setReference] = useState('')
  const [recuTexte, setRecuTexte] = useState('')
  const [remiseTexte, setRemiseTexte] = useState('')
  const [erreur, setErreur] = useState('')
  const [enCours, setEnCours] = useState(false)

  if (!peutCaisse(utilisateur, droits, 'encaisser')) return <Carte titre="Accès refusé"><p>Tu n'as pas le droit d'encaisser.</p></Carte>
  if (aPayer.length === 0) {
    return (
      <div className="pile">
        <EnteteDossier patient={patient} />
        <Carte titre="Rien à payer"><p className="a-venir">Toutes les prestations de ce patient sont payées.</p>
          <button className="bouton bouton-secondaire" onClick={() => naviguer('/file-attente')}>Retour à la file d'attente</button>
        </Carte>
      </div>
    )
  }

  const selection = aPayer.filter((a) => choisis.includes(a._id))
  const t = totaux(selection)
  const remise = peutCaisse(utilisateur, droits, 'remise') ? entier(remiseTexte) ?? 0 : 0
  const net = t.patient - remise
  const recu = entier(recuTexte)
  const estMobile = MODES.find((m) => m.mode === mode)?.mobile

  async function valider() {
    const saisie = { mode, reference, recu: mode === 'especes' ? (net === 0 ? 0 : recu) : undefined, remise, caissier: utilisateur!.nom }
    const e = verifierPaiement(selection, { ...saisie, numeroRecu: '' })
    if (e) return setErreur(e)
    setEnCours(true)
    try {
      const p = await encaisser(selection.map((a) => a._id), saisie)
      naviguer(`/facturation/recu/${encodeURIComponent(p._id)}`, { replace: true })
    } catch (err) {
      setErreur((err as Error).message)
      setEnCours(false)
    }
  }

  return (
    <div className="pile">
      <EnteteDossier patient={patient} />
      <Carte titre="Encaisser" icone={Banknote}>
        <table className="tableau tableau-caisse">
          <thead>
            <tr><th></th><th>Prestation</th><th>Prix</th><th>Assurance</th><th>Part assureur</th><th>Part patient</th></tr>
          </thead>
          <tbody>
            {aPayer.map((a) => (
              <tr key={a._id}>
                <td><input type="checkbox" checked={choisis.includes(a._id)} onChange={(e) => setChoisis(e.target.checked ? [...choisis, a._id] : choisis.filter((x) => x !== a._id))} aria-label={`Payer ${a.nom}`} /></td>
                <td>{a.nom}<br /><small className="a-venir">Demandé par {a.demandePar}</small></td>
                <td>{fcfa(a.prix)}</td>
                <td>{a.taux ? `${a.assureur} ${a.taux} %` : '—'}</td>
                <td>{fcfa(a.partAssureur)}</td>
                <td><strong>{fcfa(a.partPatient)}</strong></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><td></td><th>Total</th><td>{fcfa(t.prix)}</td><td></td><td>{fcfa(t.assureur)}</td><td><strong>{fcfa(t.patient)}</strong></td></tr>
          </tfoot>
        </table>

        {peutCaisse(utilisateur, droits, 'remise') && (
          <Champ libelle="Remise (FCFA)">
            <input inputMode="numeric" value={remiseTexte} onChange={(e) => { setRemiseTexte(e.target.value); setErreur('') }} placeholder="0" />
          </Champ>
        )}

        <div className="a-payer-gros">À payer par le patient : <strong>{fcfa(net)}</strong></div>

        <h3 className="sous-titre">Mode de paiement</h3>
        <ChoixBoutons libelle="Mode de paiement" valeur={mode} changer={(m) => { setMode(m); setErreur('') }} options={MODES.map((m) => ({ valeur: m.mode, libelle: m.libelle }))} />

        {mode === 'especes' && net > 0 && (
          <div className="grille-2">
            <Champ libelle="Montant reçu (FCFA)">
              <input inputMode="numeric" value={recuTexte} onChange={(e) => { setRecuTexte(e.target.value); setErreur('') }} aria-label="Montant reçu" />
              <div className="pastilles petites">
                {[...new Set([net, Math.ceil(net / 1000) * 1000, Math.ceil(net / 5000) * 5000, 10000, 20000])].filter((v) => v >= net).slice(0, 4).map((v) => (
                  <button type="button" key={v} onClick={() => setRecuTexte(String(v))}>{fcfa(v)}</button>
                ))}
              </div>
            </Champ>
            <div className="monnaie">
              Monnaie à rendre
              <strong>{recu !== undefined && recu >= net ? fcfa(monnaieARendre(recu, net)) : '—'}</strong>
            </div>
          </div>
        )}
        {(estMobile || mode === 'carte') && (
          <Champ libelle="N° de transaction (conseillé)">
            <input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Ex. : MP231219.1045.A12345" />
          </Champ>
        )}

        {erreur && <p className="champ-message-erreur gros" role="alert">{erreur}</p>}
        <div className="barre-boutons">
          <button className="bouton bouton-secondaire" onClick={() => naviguer(-1)}>Plus tard</button>
          <button className="bouton bouton-vert" onClick={valider} disabled={enCours || selection.length === 0}>
            <CheckCircle2 size={20} /> Encaisser {fcfa(net)}
          </button>
        </div>
      </Carte>
    </div>
  )
}
