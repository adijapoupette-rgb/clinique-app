import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { Cadre } from './App'
import { FournisseurUtilisateur } from './utilisateur'

afterEach(cleanup)

function ouvrirApp(chemin: string, utilisateur: object) {
  sessionStorage.setItem('medigest-utilisateur', JSON.stringify(utilisateur))
  render(
    <FournisseurUtilisateur>
      <MemoryRouter initialEntries={[chemin]}>
        <Cadre />
      </MemoryRouter>
    </FournisseurUtilisateur>,
  )
}

const ACCUEIL = { role: 'accueil', nom: 'Aminata' }
const MEDECIN_PNEUMO = { role: 'medecin', nom: 'Dr BAMBA Ibrahim', medecinId: 'medecin:bamba-ibrahim' }

describe('étape 3 : caisse', () => {
  it('3.4 : le médecin ne peut pas appeler un patient dont la consultation n\'est pas payée', async () => {
    ouvrirApp('/file-attente', MEDECIN_PNEUMO)
    const ligne = (await screen.findByText(/FOFANA/)).closest('tr')!
    expect(within(ligne).getByText('Consultation non payée')).toBeTruthy()
    expect(within(ligne).queryByRole('button', { name: /Appeler/ })).toBeNull()
  })

  it('3.1 / 3.2 : la caisse montre ce qui reste à encaisser', async () => {
    ouvrirApp('/facturation', ACCUEIL)
    expect(await screen.findByText(/FOFANA/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'À encaisser' })).toBeTruthy()
  })

  it('3.6 : la clôture demande un commentaire quand il y a un écart', async () => {
    ouvrirApp('/facturation/cloture', ACCUEIL)
    fireEvent.change(await screen.findByLabelText('Espèces comptées'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: /Enregistrer la clôture/ }))
    expect(await screen.findByText(/Il y a un écart/)).toBeTruthy()
  })

  it('3.5 : l\'accueil n\'a pas le droit d\'annuler un paiement par défaut', async () => {
    ouvrirApp('/facturation', ACCUEIL)
    fireEvent.click((await screen.findAllByRole('link', { name: 'Reçu' }))[0])
    expect(await screen.findByText(/Reçu REC-/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /Annuler ce paiement/ })).toBeNull()
  })
})
