import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Cadre } from './App'
import { FournisseurUtilisateur } from './utilisateur'

// Pas de vraie base dans les tests d'écran : on donne deux médecins fictifs.
vi.mock('./db/base', () => ({
  preparerBase: () => Promise.resolve({}),
  lister: () =>
    Promise.resolve([
      { _id: 'medecin:kone-awa', type: 'medecin', titre: 'Dr', nom: 'KONÉ', prenoms: 'Awa', serviceId: 'service:x', telephone: '' },
      { _id: 'medecin:yao-jean', type: 'medecin', titre: 'Dr', nom: 'YAO', prenoms: 'Jean', serviceId: 'service:x', telephone: '' },
    ]),
  compter: () => Promise.resolve({ patients: 0, medecins: 0, services: 0, rendezVous: 0 }),
  reinitialiserDonneesTest: () => Promise.resolve(),
}))

beforeEach(() => localStorage.clear())
afterEach(cleanup)

function ouvrirApp(chemin = '/') {
  render(
    <FournisseurUtilisateur>
      <MemoryRouter initialEntries={[chemin]}>
        <Cadre />
      </MemoryRouter>
    </FournisseurUtilisateur>,
  )
}

const lien = (nom: string) => screen.queryByRole('link', { name: nom })

describe('choix de l\'utilisateur et droits', () => {
  it('demande « Je suis : » au démarrage', () => {
    ouvrirApp()
    expect(screen.getByText('Je suis :')).toBeTruthy()
    expect(lien('Accueil')).toBeNull()
  })

  it('l\'accueil ne voit pas Consultations, Rapports ni Paramètres', () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Accueil/ }))
    expect(lien('Facturation')).toBeTruthy()
    expect(lien('Consultations')).toBeNull()
    expect(lien('Rapports')).toBeNull()
    expect(lien('Paramètres')).toBeNull()
    expect(screen.getByText('Agent d\'accueil')).toBeTruthy()
  })

  it('le médecin choisit son nom et ne voit pas la facturation', async () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Médecin/ }))
    fireEvent.click(await screen.findByRole('button', { name: /KONÉ Awa/ }))
    expect(lien('Consultations')).toBeTruthy()
    expect(lien('Facturation')).toBeNull()
    expect(screen.getByText('Dr KONÉ Awa')).toBeTruthy()
  })

  it('une page interdite affiche « Accès non autorisé »', () => {
    localStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'accueil', nom: 'Agent d\'accueil' }))
    ouvrirApp('/rapports')
    expect(screen.getByRole('heading', { name: 'Accès non autorisé' })).toBeTruthy()
  })

  it('le propriétaire voit tout et la déconnexion ramène au choix', () => {
    ouvrirApp()
    fireEvent.click(screen.getByRole('button', { name: /Propriétaire/ }))
    fireEvent.click(lien('Rapports')!)
    expect(screen.getByRole('heading', { name: 'Rapports' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Déconnexion' }))
    expect(screen.getByText('Je suis :')).toBeTruthy()
  })

  it('le choix reste après fermeture de l\'app', () => {
    localStorage.setItem('medigest-utilisateur', JSON.stringify({ role: 'proprietaire', nom: 'Propriétaire' }))
    ouvrirApp()
    expect(lien('Rapports')).toBeTruthy()
  })
})
