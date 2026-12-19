/** 1 → "MED-000001" */
export function numeroDossier(n: number): string {
  if (!Number.isInteger(n) || n < 1 || n > 999_999) {
    throw new Error(`Numéro de dossier impossible : ${n}`)
  }
  return `MED-${String(n).padStart(6, '0')}`
}

/** "MED-000042" → 42 (null si le format est mauvais) */
export function lireNumeroDossier(texte: string): number | null {
  const m = /^MED-(\d{6})$/.exec(texte.trim().toUpperCase())
  return m ? Number(m[1]) : null
}
