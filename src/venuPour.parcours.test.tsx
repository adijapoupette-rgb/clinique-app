import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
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
const venuPour = async (v: string) => fireEvent.change(await screen.findByLabelText('Venu pour *'), { target: { value: v } })
const retour = () => fireEvent.click(screen.getByRole('button', { name: 'Retour' }))
// Patient fictif sans visite ni rendez-vous aujourd'hui
const PASSAGE = '/patients/MED-000020/passage'

describe('« Venu pour »', () => {
  it('propose les 5 choix et ouvre la page qui convient', async () => {
    ouvrirApp(PASSAGE, ACCUEIL)
    const liste = await screen.findByLabelText('Venu pour *')
    expect(within(liste).getAllByRole('option').map((o) => o.textContent)).toEqual(['— Choisir —', 'Analyse', 'Radio', 'Soins infirmiers', 'Contrôle', 'Consultation'])
    await venuPour('analyse')
    expect(await screen.findByLabelText(/NFS/)).toBeTruthy()
    await venuPour('radio')
    expect(await screen.findByLabelText(/Échographie/)).toBeTruthy()
    expect(screen.queryByLabelText(/NFS/)).toBeNull()
    await venuPour('soins')
    expect(await screen.findByLabelText(/Pansement/)).toBeTruthy()
    await venuPour('controle')
    expect(await screen.findByRole('heading', { name: /^Contrôle/ })).toBeTruthy()
    await venuPour('consultation')
    expect(await screen.findByRole('heading', { name: /^Consultation/ })).toBeTruthy()
    // Retour revient au choix, sans repasser par chaque essai
    retour()
    expect(((await screen.findByLabelText('Venu pour *')) as HTMLSelectElement).value).toBe('')
  })

  it('analyse sans consultation : payer, faire l\'analyse, le médecin choisi est prévenu et la visite se termine', async () => {
    ouvrirApp(PASSAGE, ACCUEIL)
    await venuPour('analyse')
    fireEvent.click(await screen.findByRole('button', { name: /passer à la caisse/ }))
    expect(screen.getByText('Choisis au moins une analyse.')).toBeTruthy()
    fireEvent.click(screen.getByLabelText(/Créatinine/))
    fireEvent.change(screen.getByLabelText('Médecin à prévenir du résultat'), { target: { value: 'medecin:kone-awa' } })
    fireEvent.click(screen.getByRole('button', { name: /passer à la caisse/ }))
    // Seule l'analyse est à payer, pas de consultation
    await screen.findByRole('heading', { name: 'Encaisser' })
    expect(screen.getByLabelText('Payer Créatinine')).toBeTruthy()
    expect(screen.queryByLabelText(/Payer Consultation/)).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Wave' }))
    fireEvent.click(screen.getByRole('button', { name: /^Encaisser/ }))
    expect(await screen.findByText(/Reçu REC-/)).toBeTruthy()
    cleanup()

    // La même analyse n'est pas proposée une deuxième fois
    ouvrirApp(`${PASSAGE}/analyse`, ACCUEIL)
    expect(await screen.findByText(/Créatinine \(payé, à faire\)/)).toBeTruthy()
    expect(screen.queryByLabelText(/Créatinine/)).toBeNull()
    cleanup()

    ouvrirApp('/', { role: 'laboratoire', nom: 'Adjoua' })
    const champ = await screen.findByLabelText(/Résultat Créatinine/)
    fireEvent.change(champ, { target: { value: '9 mg/l' } })
    fireEvent.click(within(champ.closest('section')!).getByRole('button', { name: /Envoyer le résultat/ }))
    await vi.waitFor(() => expect(screen.queryByLabelText(/Résultat Créatinine/)).toBeNull())
    cleanup()

    ouvrirApp('/file-attente', ACCUEIL)
    const ligne = (await screen.findByText(/Analyse : Créatinine/)).closest('tr')!
    expect(await within(ligne).findByText('Terminé')).toBeTruthy()
    cleanup()

    ouvrirApp('/notifications', { role: 'medecin', nom: 'Dr KONÉ Awa', medecinId: 'medecin:kone-awa' })
    expect(await screen.findByText(/Résultat disponible : Créatinine/)).toBeTruthy()
  })
})

describe('bouton Retour', () => {
  it('absent sur l\'accueil, présent ailleurs, et va à l\'accueil s\'il n\'y a pas de page d\'avant', async () => {
    ouvrirApp('/facturation', ACCUEIL)
    retour()
    expect(await screen.findByText('Bienvenue sur MEDIGEST', { exact: false })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Retour' })).toBeNull()
  })

  it('demande confirmation avant de perdre une saisie', async () => {
    ouvrirApp('/patients/nouveau', ACCUEIL)
    fireEvent.change((await screen.findAllByLabelText(/^Nom/))[0], { target: { value: 'TEST' } })
    const confirmer = vi.spyOn(window, 'confirm').mockReturnValue(false)
    retour()
    expect(confirmer).toHaveBeenCalled()
    expect(screen.getByDisplayValue('TEST')).toBeTruthy()
    confirmer.mockRestore()
  })
})
