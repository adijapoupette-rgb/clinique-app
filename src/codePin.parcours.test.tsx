import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Cadre } from './App'
import { lister, preparerBase } from './db/base'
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
    expect(await screen.findByText(/Le propriétaire doit d'abord créer son compte/)).toBeTruthy()
    expect(screen.queryByLabelText('Nom du propriétaire')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Ajouter les comptes d\'essai' })).toBeNull()
  })

  it('le propriétaire peut ajouter les comptes d\'essai', async () => {
    await sansComptes()
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Propriétaire/ }))
    expect(await screen.findByText('Aucun compte sur cet appareil')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ajouter les comptes d\'essai' }))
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
