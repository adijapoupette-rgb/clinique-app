// Réduit une photo prise avec l'appareil (souvent 3 à 5 Mo) à une petite image JPEG (~100 Ko)
// pour la ranger dans le dossier sans remplir le téléphone.
export async function reduirePhoto(fichier: File, tailleMax = 900): Promise<string> {
  const url = URL.createObjectURL(fichier)
  try {
    const image = await new Promise<HTMLImageElement>((ok, ko) => {
      const img = new Image()
      img.onload = () => ok(img)
      img.onerror = () => ko(new Error('Image illisible'))
      img.src = url
    })
    const echelle = Math.min(1, tailleMax / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * echelle)
    canvas.height = Math.round(image.height * echelle)
    canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/jpeg', 0.75)
  } finally {
    URL.revokeObjectURL(url)
  }
}
