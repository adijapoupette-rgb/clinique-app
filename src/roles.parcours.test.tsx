import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Cadre } from './App'
import { FournisseurUtilisateur } from './utilisateur'

afterEach(cleanup)

function ouvrirApp(chemin: string, utilisateur?: object) {
  if (utilisateur) sessionStorage.setItem('medigest-utilisateur', JSON.stringify(utilisateur))
  render(
    <FournisseurUtilisateur>
      <MemoryRouter initialEntries={[chemin]}>
        <Cadre />
      </MemoryRouter>
    </FournisseurUtilisateur>,
  )
}
const menu = () => screen.getByRole('navigation', { name: 'Menu principal' })
const lien = (nom: string) => within(menu()).queryByRole('link', { name: nom })

describe('5 rôles (need to know)', () => {
  it('le laboratoire voit seulement ses examens, saisit un résultat et le médecin est prévenu', async () => {
    ouvrirApp('/')
    fireEvent.click(screen.getByRole('button', { name: /Laboratoire/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Adjoua/ }))
    fireEvent.change(screen.getByLabelText(/Ton code PIN/), { target: { value: '1234' } })
    fireEvent.click(screen.getByRole('button', { name: 'Entrer' }))

    expect(await screen.findByRole('heading', { name: 'Examens à faire' })).toBeTruthy()
    expect(lien('Patients')).toBeNull()
    expect(lien('Facturation')).toBeNull()
    expect(lien('Consultations')).toBeNull()
    fireEvent.change(screen.getByLabelText(/Résultat Goutte épaisse/), { target: { value: 'Positive, 2 400 parasites/µl' } })
    fireEvent.click(screen.getByLabelText(/Résultat anormal/))
    fireEvent.click(screen.getByRole('button', { name: /Envoyer le résultat/ }))
    expect(await screen.findByText('Aucun examen payé en attente.')).toBeTruthy()
    cleanup()

    // Le médecin (Dr YAO) voit la notification et le résultat
    ouvrirApp('/notifications', { role: 'medecin', nom: 'Dr YAO Kouassi Jean', medecinId: 'medecin:yao-kouassi-jean' })
    expect(await screen.findByText(/Résultat disponible \(ANORMAL\) : Goutte épaisse/)).toBeTruthy()
  })

  it('l\'infirmier voit les constantes et les soins, pas les dossiers', async () => {
    ouvrirApp('/', { role: 'infirmier', nom: 'Rose' })
    expect(await screen.findByRole('heading', { name: 'Soins à faire' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Constantes à prendre' })).toBeTruthy()
    expect(lien('Patients')).toBeNull()
    expect(lien('Dossiers')).toBeNull()
    fireEvent.click(await screen.findByRole('button', { name: /Soin fait/ }))
    expect(await screen.findByText('Aucun soin payé en attente.')).toBeTruthy()
  })

  it('l\'accueil voit où en est chaque patient, sans les résultats', async () => {
    ouvrirApp('/file-attente', { role: 'accueil', nom: 'Aminata' })
    const ligne = (await screen.findByText(/TRAORÉ/)).closest('tr')!
    expect(within(ligne).getByText('Au labo (1)')).toBeTruthy()
    expect(within(ligne).getByText('Soins à faire (1)')).toBeTruthy()
  })

  it('l\'administrateur n\'ouvre pas les consultations', () => {
    ouvrirApp('/consultations', { role: 'proprietaire', nom: 'Administrateur' })
    expect(screen.getByRole('heading', { name: 'Accès non autorisé' })).toBeTruthy()
  })

  it('un compte à deux rôles (Fatou : accueil + infirmière) voit les deux', async () => {
    ouvrirApp('/', { role: 'accueil', roles: ['accueil', 'infirmier'], nom: 'Fatou' })
    await screen.findByText('Bienvenue sur MEDIGEST', { exact: false })
    expect(lien('Facturation')).toBeTruthy()
    expect(lien('Soins')).toBeTruthy()
    expect(lien('Laboratoire')).toBeNull()
  })
})
