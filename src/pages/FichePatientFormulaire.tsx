import { AlertTriangle, CreditCard, IdCard, Save, UserX } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useSaisieEnCours } from '../components/BoutonRetour'
import { LecteurCarte } from '../components/LecteurCarte'
import { Carte, Chargement, Champ, ChoixBoutons } from '../components/ui'
import { enregistrer, preparerBase, prochainNumeroDossier } from '../db/base'
import { idAppareil } from '../db/carnets'
import { useDocument, useListe } from '../db/hooks'
import { listeAssureurs, memoriserAssureur } from '../assureurs'
import type { ListeAssureurs, ModeAdmission, Patient } from '../db/types'
import { appliquerLecture, type MarquesLecture } from '../lectureFormulaire'
import {
  doublonsPossibles, FORMULAIRE_VIDE, formulaireDepuisPatient, nomComplet, patientDepuisFormulaire, TYPES_PIECE, verifierFormulaire, type FormulairePatient,
} from '../patients'
import { chiffres, formaterTelephone } from '../utils/texte'

/** Tâches 1.4, 1.5, 1.6 : créer ou modifier un patient. */
export function FormulairePatientPage() {
  const { numero } = useParams()
  const existant = useDocument<Patient>(numero ? `patient:${numero}` : undefined)
  if (numero && existant === undefined) return <Chargement />
  if (numero && !existant) return <p>Patient introuvable.</p>
  return <Formulaire existant={existant ?? null} />
}

function Formulaire({ existant }: { existant: Patient | null }) {
  const naviguer = useNavigate()
  const [params] = useSearchParams()
  const patients = useListe<Patient>('patient')
  const assureurs = listeAssureurs(useDocument<ListeAssureurs>('parametre:assureurs')?.liste)

  const [f, setF] = useState<FormulairePatient>(() => {
    if (existant) return formulaireDepuisPatient(existant)
    // La recherche tapée avant est reprise : des chiffres → téléphone, sinon → nom
    const q = params.get('q') ?? ''
    if (/^[\d\s+]+$/.test(q)) return { ...FORMULAIRE_VIDE, telephone: q }
    const [nom = '', ...prenoms] = q.trim().split(/\s+/)
    return { ...FORMULAIRE_VIDE, nom, prenoms: prenoms.join(' ') }
  })
  const [depart] = useState(f)
  useSaisieEnCours(f !== depart)
  const [erreurs, setErreurs] = useState<ReturnType<typeof verifierFormulaire>>({})
  const [doublonsAcceptes, setDoublonsAcceptes] = useState(false)
  const [enCours, setEnCours] = useState(false)
  const [autreAssureur, setAutreAssureur] = useState(false)

  const [marques, setMarques] = useState<MarquesLecture>({})

  const maj = <K extends keyof FormulairePatient>(cle: K, valeur: FormulairePatient[K]) => {
    setF((x) => ({ ...x, [cle]: valeur }))
    // Dès qu'on corrige un champ lu sur la carte, il n'est plus surligné
    if (marques[cle]) setMarques((m) => ({ ...m, [cle]: undefined }))
  }

  // Anti-doublon : on cherche pendant la saisie (sauf le patient lui-même en modification)
  const doublons = (patients ?? []).filter((p) => p._id !== existant?._id)
  const semblables = f.nom.trim() || chiffres(f.telephone).length >= 10 ? doublonsPossibles(doublons, { ...f, dateNaissance: f.connaitDate ? f.dateNaissance : undefined }) : []
  useEffect(() => setDoublonsAcceptes(false), [semblables.length])

  async function valider() {
    const e = verifierFormulaire(f)
    setErreurs(e)
    if (Object.keys(e).length > 0) {
      document.querySelector('.champ-erreur')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (semblables.length > 0 && !doublonsAcceptes) {
      document.querySelector('.alerte-doublon')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setEnCours(true)
    try {
      const db = await preparerBase()
      let base
      if (existant) {
        base = { _id: existant._id, _rev: existant._rev, numeroDossier: existant.numeroDossier, creeLe: existant.creeLe, antecedents: existant.antecedents, appareil: existant.appareil }
      } else {
        const numero = await prochainNumeroDossier(db)
        base = { _id: `patient:${numero}`, numeroDossier: numero, creeLe: new Date().toISOString(), appareil: idAppareil() }
      }
      const differentDe = [...new Set([...(existant?.differentDe ?? []), ...semblables.map((p) => p._id)])]
      const patient = await enregistrer(db, { ...patientDepuisFormulaire(f, base), ...(differentDe.length ? { differentDe } : {}) })
      // « Autre assurance » : elle est gardée pour les prochains patients
      if (f.modeAdmission === 'assurance') await memoriserAssureur(db, f.assureur)
      naviguer(`/patients/${patient.numeroDossier}`, { replace: true })
    } finally {
      setEnCours(false)
    }
  }

  const modes: { valeur: ModeAdmission; libelle: string; icone: typeof CreditCard }[] = [
    { valeur: 'assurance', libelle: 'Carte d\'assurance', icone: CreditCard },
    { valeur: 'piece', libelle: 'Pièce d\'identité', icone: IdCard },
    { valeur: 'aucun', libelle: 'Sans document', icone: UserX },
  ]

  return (
    <form className="formulaire" onSubmit={(e) => { e.preventDefault(); valider() }}>
      <Carte titre={existant ? `Modifier ${existant.numeroDossier}` : 'Nouveau patient'}>
        {semblables.length > 0 && (
          <div className="alerte-doublon" role="alert">
            <h3><AlertTriangle size={22} /> Ce patient existe peut-être déjà</h3>
            <ul>
              {semblables.map((p) => (
                <li key={p._id}>
                  <Link to={`/patients/${p.numeroDossier}`}>
                    <strong>{nomComplet(p)}</strong> — {p.numeroDossier} — {formaterTelephone(p.telephone)} — né(e) le {p.dateNaissance.split('-').reverse().join('/')}
                  </Link>
                </li>
              ))}
            </ul>
            <label className="case">
              <input type="checkbox" checked={doublonsAcceptes} onChange={(e) => setDoublonsAcceptes(e.target.checked)} />
              J'ai vérifié : ce n'est pas la même personne
            </label>
          </div>
        )}

        <h3 className="sous-titre">Identité</h3>
        <div className="grille-2">
          <Champ libelle="Nom *" erreur={erreurs.nom} marque={marques.nom}>
            <input value={f.nom} onChange={(e) => maj('nom', e.target.value)} autoComplete="off" />
          </Champ>
          <Champ libelle="Prénoms *" erreur={erreurs.prenoms} marque={marques.prenoms}>
            <input value={f.prenoms} onChange={(e) => maj('prenoms', e.target.value)} autoComplete="off" />
          </Champ>
        </div>
        <Champ libelle="Sexe *" erreur={erreurs.sexe} marque={marques.sexe}>
          <ChoixBoutons libelle="Sexe" valeur={f.sexe} changer={(v) => maj('sexe', v)} options={[{ valeur: 'F', libelle: 'Femme' }, { valeur: 'M', libelle: 'Homme' }]} />
        </Champ>
        <div className="grille-2">
          <Champ libelle="Naissance *" erreur={erreurs.dateNaissance ?? erreurs.age} marque={marques.dateNaissance}>
            <ChoixBoutons
              libelle="Date ou âge"
              valeur={f.connaitDate ? 'date' : 'age'}
              changer={(v) => maj('connaitDate', v === 'date')}
              options={[{ valeur: 'date', libelle: 'Date de naissance' }, { valeur: 'age', libelle: 'Âge seulement' }]}
            />
            {f.connaitDate ? (
              <input type="date" value={f.dateNaissance} onChange={(e) => maj('dateNaissance', e.target.value)} aria-label="Date de naissance" />
            ) : (
              <input type="number" inputMode="numeric" min={0} max={120} placeholder="Âge en années" value={f.age} onChange={(e) => maj('age', e.target.value)} aria-label="Âge" />
            )}
          </Champ>
          <Champ libelle="Téléphone *" erreur={erreurs.telephone} marque={marques.telephone} aide="Pour un enfant : le téléphone d'un parent">
            <input type="tel" inputMode="tel" placeholder="07 07 12 34 56" value={f.telephone} onChange={(e) => maj('telephone', e.target.value)} />
          </Champ>
          <Champ libelle="Profession">
            <input value={f.profession} onChange={(e) => maj('profession', e.target.value)} />
          </Champ>
          <Champ libelle="Commune">
            <input value={f.commune} onChange={(e) => maj('commune', e.target.value)} list="communes" placeholder="Cocody, Yopougon…" />
          </Champ>
          <Champ libelle="Quartier">
            <input value={f.quartier} onChange={(e) => maj('quartier', e.target.value)} />
          </Champ>
        </div>
        <datalist id="communes">
          {['Abobo', 'Adjamé', 'Anyama', 'Attécoubé', 'Bingerville', 'Cocody', 'Koumassi', 'Marcory', 'Plateau', 'Port-Bouët', 'Songon', 'Treichville', 'Yopougon'].map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>

        <h3 className="sous-titre">Personne à prévenir</h3>
        <div className="grille-2">
          <Champ libelle="Nom">
            <input value={f.prevenirNom} onChange={(e) => maj('prevenirNom', e.target.value)} />
          </Champ>
          <Champ libelle="Téléphone" erreur={erreurs.prevenirTelephone}>
            <input type="tel" inputMode="tel" value={f.prevenirTelephone} onChange={(e) => maj('prevenirTelephone', e.target.value)} />
          </Champ>
        </div>

        <h3 className="sous-titre">Document présenté *</h3>
        <Champ libelle="" erreur={erreurs.modeAdmission}>
          <ChoixBoutons libelle="Document présenté" valeur={f.modeAdmission} changer={(v) => maj('modeAdmission', v)} options={modes} />
        </Champ>

        {(f.modeAdmission === 'assurance' || f.modeAdmission === 'piece') && (
          <LecteurCarte
            key={f.modeAdmission}
            quoi={f.modeAdmission}
            assureurs={assureurs}
            lu={(lecture) => {
              // La photo sert seulement à lire le texte : elle n'est pas gardée
              const r = appliquerLecture(f, lecture)
              setF(r.formulaire)
              setMarques((m) => ({ ...m, ...r.marques }))
              return r.remplis
            }}
          />
        )}

        {f.modeAdmission === 'assurance' && (
          <div className="grille-3">
            <Champ libelle="Assureur *" erreur={erreurs.assureur} marque={marques.assureur}>
              {autreAssureur ? (
                <input value={f.assureur} onChange={(e) => maj('assureur', e.target.value)} placeholder="Nom de la nouvelle assurance" aria-label="Nom de la nouvelle assurance" autoFocus />
              ) : (
                <select
                  value={f.assureur}
                  onChange={(e) => {
                    if (e.target.value === '__autre__') { setAutreAssureur(true); maj('assureur', '') }
                    else maj('assureur', e.target.value)
                  }}
                >
                  <option value="">— Choisir —</option>
                  {[...new Set([...assureurs, ...(f.assureur ? [f.assureur] : [])])].map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                  <option value="__autre__">Autre assurance (pas dans la liste)…</option>
                </select>
              )}
            </Champ>
            <Champ libelle="N° de carte *" erreur={erreurs.numeroCarte} marque={marques.numeroCarte}>
              <input value={f.numeroCarte} onChange={(e) => maj('numeroCarte', e.target.value)} />
            </Champ>
            <Champ libelle="Taux de prise en charge (%) *" erreur={erreurs.taux} marque={marques.taux} aide="Sur la carte, sinon sur le site de l'assureur">
              <input type="number" inputMode="numeric" min={0} max={100} placeholder="80" value={f.taux} onChange={(e) => maj('taux', e.target.value)} />
            </Champ>
          </div>
        )}
        {f.modeAdmission === 'piece' && (
          <div className="grille-2">
            <Champ libelle="Type de pièce">
              <select value={f.typePiece} onChange={(e) => maj('typePiece', e.target.value)}>
                {TYPES_PIECE.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Champ>
            <Champ libelle="N° de la pièce *" erreur={erreurs.numeroPiece} marque={marques.numeroPiece}>
              <input value={f.numeroPiece} onChange={(e) => maj('numeroPiece', e.target.value)} />
            </Champ>
          </div>
        )}

        <div className="barre-boutons">
          <button type="button" className="bouton bouton-secondaire" onClick={() => naviguer(-1)}>
            Annuler
          </button>
          <button type="submit" className="bouton bouton-primaire" disabled={enCours}>
            <Save size={20} /> {existant ? 'Enregistrer les modifications' : 'Créer le dossier'}
          </button>
        </div>
      </Carte>
    </form>
  )
}
