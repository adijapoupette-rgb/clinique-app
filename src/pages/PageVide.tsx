import type { LucideIcon } from 'lucide-react'

type Props = { titre: string; icone: LucideIcon; description: string }

/** Page provisoire : titre + ce qui viendra ici. */
export function PageVide({ titre, icone: Icone, description }: Props) {
  return (
    <section className="carte page-vide">
      <h1>
        <Icone size={30} className="icone-bleue" /> {titre}
      </h1>
      <p className="a-venir">Cette page est encore vide. Elle contiendra :</p>
      <p>{description}</p>
    </section>
  )
}
