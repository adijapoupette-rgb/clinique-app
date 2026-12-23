// Lecture d'un QR code avec la caméra de l'appareil (téléphone, tablette, PC avec webcam).
// Chrome sur Android sait lire les QR codes tout seul (BarcodeDetector) ; sinon on charge jsQR.
import { useEffect, useRef, useState } from 'react'

type Detecteur = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> }

export function ScannerQr({ surLecture, surErreur }: { surLecture: (texte: string) => void; surErreur: (message: string) => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [pret, setPret] = useState(false)

  useEffect(() => {
    let flux: MediaStream | null = null
    let fini = false
    let minuterie: ReturnType<typeof setTimeout> | undefined

    async function demarrer() {
      if (!navigator.mediaDevices?.getUserMedia) {
        surErreur('Cet appareil ne permet pas d\'utiliser la caméra ici. Tape l\'adresse et le code à la main.')
        return
      }
      try {
        flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      } catch {
        surErreur('Impossible d\'ouvrir la caméra (pas de caméra, ou accès refusé). Tape l\'adresse et le code à la main.')
        return
      }
      if (fini || !video.current) return flux.getTracks().forEach((t) => t.stop())
      video.current.srcObject = flux
      await video.current.play().catch(() => undefined)
      setPret(true)

      const BD = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detecteur }).BarcodeDetector
      const detecteur = BD ? new BD({ formats: ['qr_code'] }) : null
      const jsQR = detecteur ? null : (await import('jsqr')).default
      const toile = document.createElement('canvas')

      const lire = async () => {
        if (fini || !video.current) return
        const v = video.current
        let texte: string | undefined
        try {
          if (detecteur) {
            texte = (await detecteur.detect(v))[0]?.rawValue
          } else if (jsQR && v.videoWidth) {
            toile.width = v.videoWidth
            toile.height = v.videoHeight
            const ctx = toile.getContext('2d', { willReadFrequently: true })
            if (ctx) {
              ctx.drawImage(v, 0, 0)
              const img = ctx.getImageData(0, 0, toile.width, toile.height)
              texte = jsQR(img.data, img.width, img.height)?.data
            }
          }
        } catch {
          // image pas encore prête : on réessaie
        }
        if (texte) surLecture(texte)
        else minuterie = setTimeout(lire, 250)
      }
      lire()
    }
    demarrer()
    return () => {
      fini = true
      clearTimeout(minuterie)
      flux?.getTracks().forEach((t) => t.stop())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="scanner-qr">
      <video ref={video} playsInline muted aria-label="Caméra" />
      {!pret && <p className="petit-texte">Ouverture de la caméra…</p>}
      {pret && <p className="petit-texte">Vise le QR code affiché sur l'écran du PC relais.</p>}
    </div>
  )
}
