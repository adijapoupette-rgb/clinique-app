import { describe, expect, it } from 'vitest'
import { adressesVoisines, chercherParmi, formaterCode, ipDeAdresse, lienAppairage, lireQrRelais, normaliserCode, normaliserIp, reglageRelais } from './relais'

describe('relais Wi-Fi : code et adresse', () => {
  it('accepte le code avec ou sans tiret, en minuscules', () => {
    expect(normaliserCode('k7mp-q4xz')).toBe('K7MPQ4XZ')
    expect(normaliserCode(' K7MP Q4XZ ')).toBe('K7MPQ4XZ')
    expect(formaterCode('K7MPQ4XZ')).toBe('K7MP-Q4XZ')
  })

  it('refuse un code trop court ou avec des caractères qu\'on confond (O, 0, I, 1, L)', () => {
    expect(normaliserCode('K7MP-Q4X')).toBeNull()
    expect(normaliserCode('K7MP-Q40Z')).toBeNull()
    expect(normaliserCode('K7MP-QIXZ')).toBeNull()
  })

  it('reconnaît une adresse IP du Wi-Fi', () => {
    expect(normaliserIp(' 192.168.1.10 ')).toBe('192.168.1.10')
    expect(normaliserIp('192,168,1,10')).toBe('192.168.1.10')
    expect(normaliserIp('192.168.1.300')).toBeNull()
    expect(normaliserIp('192.168.1')).toBeNull()
  })

  it('fabrique les réglages du relais', () => {
    expect(reglageRelais('192.168.1.10', 'K7MPQ4XZ')).toEqual({
      adresse: 'http://192.168.1.10:5984/medigest', utilisateur: 'medigest', motDePasse: 'K7MPQ4XZ', actif: false,
    })
    expect(ipDeAdresse('http://192.168.1.10:5984/medigest')).toBe('192.168.1.10')
  })
})

describe('relais Wi-Fi : QR code', () => {
  it('le lien du QR code ouvre la page « Relier » et se relit', () => {
    const lien = lienAppairage('https://exemple.github.io/clinique-app/#/relais-ecran?r=1&c=2', '192.168.1.10', 'K7MPQ4XZ')
    expect(lien).toBe('https://exemple.github.io/clinique-app/#/relier?r=192.168.1.10&c=K7MPQ4XZ')
    expect(lireQrRelais(lien)).toEqual({ ip: '192.168.1.10', code: 'K7MPQ4XZ' })
  })

  it('ignore un QR code qui n\'est pas celui du relais', () => {
    expect(lireQrRelais('https://wa.me/2250707123456')).toBeNull()
    expect(lireQrRelais('https://x/#/relier?r=192.168.1.10&c=court')).toBeNull()
  })
})

describe('relais Wi-Fi : retrouver le relais qui a changé d\'adresse', () => {
  it('essaie d\'abord les adresses proches, sur le même réseau', () => {
    const v = adressesVoisines('192.168.1.10')
    expect(v.slice(0, 4)).toEqual(['192.168.1.11', '192.168.1.9', '192.168.1.12', '192.168.1.8'])
    expect(v).toHaveLength(253)
    expect(v).not.toContain('192.168.1.10')
    expect(v.every((ip) => ip.startsWith('192.168.1.'))).toBe(true)
  })

  it('trouve la bonne adresse et s\'arrête', async () => {
    const essais: string[] = []
    const trouve = await chercherParmi(adressesVoisines('192.168.1.10'), async (ip) => {
      essais.push(ip)
      return ip === '192.168.1.14'
    }, 4)
    expect(trouve).toBe('192.168.1.14')
    expect(essais.length).toBeLessThanOrEqual(8)
  })

  it('renvoie null si le relais est éteint', async () => {
    expect(await chercherParmi(['10.0.0.2', '10.0.0.3'], async () => false)).toBeNull()
  })
})
