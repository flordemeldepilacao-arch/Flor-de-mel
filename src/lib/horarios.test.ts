import { describe, expect, it } from 'vitest'
import { horariosLivres, picoDeOcupacao, formatarHora, REGRAS } from './horarios'

const h = (hh: number, mm = 0) => hh * 60 + mm

describe('horariosLivres', () => {
  it('fecha no domingo', () => {
    expect(horariosLivres(0, 30, [])).toEqual([])
  })

  it('oferece de 15 em 15 minutos dentro dos turnos, sem invadir o almoço', () => {
    const livres = horariosLivres(1, 40, []).map(formatarHora)
    expect(livres[0]).toBe('08:20')
    expect(livres).toContain('11:20') // 11:20 + 40 = 12:00, cabe
    expect(livres).not.toContain('11:35') // passaria do meio-dia
    expect(livres).not.toContain('12:05')
    expect(livres).toContain('13:40')
    expect(livres.at(-1)).toBe('17:25') // 17:25 + 40 = 18:05 (17:40 passaria de 18:10)
  })

  it('aceita duas clientes no mesmo horário e bloqueia a terceira', () => {
    const uma = [{ inicio: h(9, 5), fim: h(10, 5) }]
    expect(horariosLivres(2, 30, uma).map(formatarHora)).toContain('09:05')
    const duas = [...uma, { inicio: h(9, 5), fim: h(9, 50) }]
    expect(horariosLivres(2, 30, duas).map(formatarHora)).not.toContain('09:05')
  })

  it('não bloqueia quando duas ocupações não acontecem ao mesmo tempo', () => {
    const ocupados = [
      { inicio: h(9, 5), fim: h(9, 35) },
      { inicio: h(9, 45), fim: h(10, 15) },
    ]
    expect(picoDeOcupacao(h(9, 5), h(10, 15), ocupados)).toBe(1)
    expect(horariosLivres(3, 60, ocupados).map(formatarHora)).toContain('09:05')
  })

  it('esconde horários que já passaram hoje', () => {
    const livres = horariosLivres(4, 20, [], REGRAS, h(15, 5)).map(formatarHora)
    expect(livres[0]).toBe('15:10')
  })
})
