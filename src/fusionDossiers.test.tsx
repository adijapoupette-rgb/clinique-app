import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PouchDB from 'pouchdb-browser'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Cadre } from './App'
import { lister, ouvrirBase, preparerBase, type Base } from './db/base'
import type { Passage, Patient, RendezVous } from './db/types'
import { patientReuni, reunirDossiers } from './fusionDossiers'
import { rechercherPatients } from './patients'
import { FournisseurUtilisateur } from './utilisateur'

afterEach(cleanup)
let n = 0
const nouvelle = () => new PouchDB(`fusion-${n++}`, { adapter: 'memory' }) as Base

const fiche = (numero: string, d: Partial<Patient> = {}): Patient =>
  ({
    _id: `patient:${numero}`, type: 'patient', numeroDossier: numero, nom: 'KOUASSI', prenoms: 'Aya', sexe: 'F', dateNaissance: '1992-05-04',
    telephone: '0707123456', profession: '', commune: '', quartier: '', personneAPrevenir: { nom: '', telephone: '' }, modeAdmission: 'aucun',
    assurance: null, pieceIdentite: null, creeLe: '2026-12-21T08:00:00.000Z', ...d,
  }) as Patient

describe('réunir deux dossiers', () => {
  it('garde les informations du dossier choisi et complète les cases vides', () => {
    const garde = fiche('MED-000010', { quartier: 'Angré', antecedents: 'Asthme' })
    const autre = fiche('MED-000025', {
      quartier: 'Riviera', commune: 'Cocody', modeAdmission: 'assurance', assurance: { assureur: 'Allianz', numeroCarte: 'A1', taux: 80 },
      antecedents: 'Allergie pénicilline', creeLe: '2026-01-01T00:00:00.000Z',
    })
    const r = patientReuni(garde, autre)
    expect(r.numeroDossier).toBe('MED-000010')
    expect(r.quartier).toBe('Angré')
    expect(r.commune).toBe('Cocody')
    expect(r.assurance?.taux).toBe(80)
    expect(r.modeAdmission).toBe('assurance')
    expect(r.antecedents).toBe('Asthme\nAllergie pénicilline')
    expect(r.anciensNumeros).toEqual(['MED-000025'])
    expect(r.creeLe).toBe('2026-01-01T00:00:00.000Z')
  })

  it('déplace visites et rendez-vous, retire l\'autre dossier, l\'ancien numéro se retrouve', async () => {
    const db = nouvelle()
    await db.bulkDocs([
      fiche('MED-000010'),
      fiche('MED-000025', { nom: 'KWASI', prenoms: 'Aïa' }),
      { _id: 'passage:1', type: 'passage', patientId: 'patient:MED-000025' } as unknown as Passage,
      { _id: 'rdv:1', type: 'rendez-vous', patientId: 'patient:MED-000025' } as unknown as RendezVous,
      { _id: 'passage:2', type: 'passage', patientId: 'patient:MED-000010' } as unknown as Passage,
    ])
    expect(await reunirDossiers(db, 'patient:MED-000010', 'patient:MED-000025')).toBe(2)
    const patients = await lister<Patient>(db, 'patient')
    expect(patients.map((p) => p.numeroDossier)).toEqual(['MED-000010'])
    expect((await lister<Passage>(db, 'passage')).every((p) => p.patientId === 'patient:MED-000010')).toBe(true)
    expect(((await db.get('rdv:1')) as unknown as RendezVous).patientId).toBe('patient:MED-000010')
    expect(rechercherPatients(patients, 'MED-000025').map((p) => p.numeroDossier)).toEqual(['MED-000010'])
    await expect(reunirDossiers(db, 'patient:MED-000010', 'patient:MED-000010')).rejects.toThrow()
  })

  it('écran : l\'accueil compare les deux dossiers et les réunit après avoir coché la vérification', async () => {
    await preparerBase()
    const db = ouvrirBase()
    await db.bulkDocs([fiche('MED-000090'), fiche('MED-000091', { nom: 'KWASI', prenoms: 'Aïa', quartier: 'Angré' })])
    sessionStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Accueil' }))
    render(
      <FournisseurUtilisateur>
        <MemoryRouter initialEntries={['/patients/MED-000091/fusionner?avec=MED-000090']}>
          <Cadre />
        </MemoryRouter>
      </FournisseurUtilisateur>,
    )
    const bouton = (await screen.findByRole('button', { name: /Réunir les deux dossiers/ })) as HTMLButtonElement
    expect(bouton.disabled).toBe(true)
    fireEvent.click(screen.getByLabelText(/c'est la même personne/))
    fireEvent.click(bouton)
    expect(await screen.findByText('N° dossier : MED-000090')).toBeTruthy() // le plus ancien est gardé par défaut
    const patients = await lister<Patient>(db, 'patient')
    expect(patients.find((p) => p.numeroDossier === 'MED-000091')).toBeUndefined()
    expect(patients.find((p) => p.numeroDossier === 'MED-000090')?.quartier).toBe('Angré')
  })
})
