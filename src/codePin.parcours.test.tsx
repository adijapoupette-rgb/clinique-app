import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Cadre } from './App'
import { compter, effacerTout, installationVide, lister, preparerBase } from './db/base'
import type { Compte } from './db/types'
import { FournisseurUtilisateur } from './utilisateur'

afterEach(cleanup)

const ouvrirApp = () =>
  render(
    <FournisseurUtilisateur>
      <MemoryRouter initialEntries={['/']}>
        <Cadre />
      </MemoryRouter>
    </FournisseurUtilisateur>,
  )

/** Appareil avec des données mais sans aucun compte (anciennes données). */
async function sansComptes() {
  const db = await preparerBase()
  const comptes = await lister<Compte>(db, 'compte')
  await db.bulkDocs(comptes.map((c) => ({ ...c, _deleted: true })) as never)
}

describe('appareil sans compte', () => {
  it('un autre rôle ne peut pas créer de compte : il est renvoyé vers le propriétaire', async () => {
    await sansComptes()
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Accueil/ }))
    expect(await screen.findByText("Aucun compte Accueil n'a encore été créé. Le propriétaire doit d'abord créer son compte, puis il pourra créer les comptes des autres.")).toBeTruthy()
    expect(screen.queryByLabelText('Nom du propriétaire')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Charger les données d\'essai' })).toBeNull()
  })

  it('le propriétaire peut ajouter les comptes d\'essai', async () => {
    await sansComptes()
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Propriétaire/ }))
    expect(await screen.findByText('Aucun compte sur cet appareil')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Charger les données d\'essai' }))
    expect(await screen.findByRole('button', { name: /Propriétaire/ })).toBeTruthy()
  })

  it('le propriétaire crée son compte et entre directement', async () => {
    await sansComptes()
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Propriétaire/ }))
    fireEvent.change(await screen.findByLabelText('Nom du propriétaire'), { target: { value: 'M. Koné' } })
    fireEvent.change(screen.getByLabelText('Code du propriétaire'), { target: { value: '4826' } })
    fireEvent.change(screen.getByLabelText('Confirmer le code du propriétaire'), { target: { value: '4826' } })
    fireEvent.click(screen.getByRole('button', { name: 'Créer le compte du propriétaire' }))
    expect(await screen.findByText('M. Koné')).toBeTruthy()
  })
})

describe('nouvelle installation (Tout effacer)', () => {
  it('efface tout et ne remet pas les données d\'essai', async () => {
    await effacerTout(await preparerBase())
    expect(installationVide()).toBe(true)
    expect(await compter(await preparerBase())).toMatchObject({ patients: 0, medecins: 0 })
  })

  it('chaque rôle renvoie vers le propriétaire ; le propriétaire peut charger les données d\'essai', async () => {
    await effacerTout(await preparerBase())
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Infirmier/ }))
    expect(await screen.findByText(/Aucun compte Infirmier n'a encore été créé/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Retour/ }))
    fireEvent.click(screen.getByRole('button', { name: /Propriétaire/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Charger les données d\'essai' }))
    expect(await screen.findByRole('button', { name: /Propriétaire/ })).toBeTruthy()
    expect(installationVide()).toBe(false)
    expect((await compter(await preparerBase())).patients).toBe(20)
  })
})
