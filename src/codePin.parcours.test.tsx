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
  it('un autre rôle ne peut pas créer de compte : il est renvoyé vers l\'administrateur', async () => {
    await sansComptes()
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Accueil/ }))
    expect(await screen.findByText("Aucun compte Accueil n'a encore été créé. L'administrateur doit d'abord créer son compte, puis il pourra créer les comptes des autres.")).toBeTruthy()
    expect(screen.queryByLabelText('Nom de l\'administrateur')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Charger les données d\'essai' })).toBeNull()
  })

  it('l\'administrateur peut ajouter les comptes d\'essai', async () => {
    await sansComptes()
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Administrateur/ }))
    expect(await screen.findByText('Aucun compte sur cet appareil')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Charger les données d\'essai' }))
    expect(await screen.findByRole('button', { name: /Administrateur/ })).toBeTruthy()
  })

  it('l\'administrateur crée son compte et entre directement', async () => {
    await sansComptes()
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Administrateur/ }))
    fireEvent.change(await screen.findByLabelText('Nom de l\'administrateur'), { target: { value: 'Koné' } })
    fireEvent.click(screen.getByRole('button', { name: 'Créer le compte de l\'administrateur' }))
    // Sans prénoms ni téléphone : refusé
    expect(await screen.findByText('Écris les prénoms.')).toBeTruthy()
    fireEvent.change(screen.getByLabelText('Prénoms de l\'administrateur'), { target: { value: 'Abdel' } })
    fireEvent.change(screen.getByLabelText('Téléphone de l\'administrateur'), { target: { value: '0707123456' } })
    fireEvent.change(screen.getByLabelText('Code de l\'administrateur'), { target: { value: '4826' } })
    fireEvent.change(screen.getByLabelText('Confirmer le code de l\'administrateur'), { target: { value: '4826' } })
    fireEvent.click(screen.getByRole('button', { name: 'Créer le compte de l\'administrateur' }))
    expect(await screen.findByText('Abdel KONÉ')).toBeTruthy()
  })
})

describe('nouvelle installation (Tout effacer)', () => {
  it('efface tout et ne remet pas les données d\'essai', async () => {
    await effacerTout(await preparerBase())
    expect(installationVide()).toBe(true)
    expect(await compter(await preparerBase())).toMatchObject({ patients: 0, medecins: 0 })
  })

  it('chaque rôle renvoie vers l\'administrateur ; l\'administrateur peut charger les données d\'essai', async () => {
    await effacerTout(await preparerBase())
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Infirmier/ }))
    expect(await screen.findByText(/Aucun compte Infirmier n'a encore été créé/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Retour/ }))
    fireEvent.click(screen.getByRole('button', { name: /Administrateur/ }))
    fireEvent.click(await screen.findByRole('button', { name: 'Charger les données d\'essai' }))
    expect(await screen.findByRole('button', { name: /Administrateur/ })).toBeTruthy()
    expect(installationVide()).toBe(false)
    expect((await compter(await preparerBase())).patients).toBe(20)
  })
})
