import { describe, expect, it } from 'vitest'
import { horariosLivres, picoDeOcupacao, formatarHora, REGRAS } from './horarios'

const h = (hh: number, mm = 0) => hh * 60 + mm

describe('horariosLivres', () => {
  it('fecha no domingo', () => {
    expect(horariosLivres(0, 30, [])).toEqual([])
  })

  it('oferece de 20 em 20 minutos dentro dos turnos, sem invadir o almoço', () => {
    const livres = horariosLivres(1, 40, []).map(formatarHora)
    expect(livres[0]).toBe('08:20')
    expect(livres).toContain('11:20') // 11:20 + 40 = 12:00, cabe
    expect(livres).not.toContain('11:40') // passaria do meio-dia
    expect(livres).not.toContain('12:20')
    expect(livres).toContain('13:40')
    expect(livres.at(-1)).toBe('17:20') // 17:20 + 40 = 18:00 (18:20 passaria de 18:10)
  })

  it('aceita duas clientes no mesmo horário e bloqueia a terceira', () => {
    const uma = [{ inicio: h(9), fim: h(10) }]
    expect(horariosLivres(2, 30, uma).map(formatarHora)).toContain('09:00')
    const duas = [...uma, { inicio: h(9), fim: h(9, 45) }]
    expect(horariosLivres(2, 30, duas).map(formatarHora)).not.toContain('09:00')
  })

  it('não bloqueia quando duas ocupações não acontecem ao mesmo tempo', () => {
    const ocupados = [
      { inicio: h(9), fim: h(9, 30) },
      { inicio: h(9, 40), fim: h(10, 10) },
    ]
    expect(picoDeOcupacao(h(9), h(10, 10), ocupados)).toBe(1)
    expect(horariosLivres(3, 60, ocupados).map(formatarHora)).toContain('09:00')
  })

  it('esconde horários que já passaram hoje', () => {
    const livres = horariosLivres(4, 20, [], REGRAS, h(15, 5)).map(formatarHora)
    expect(livres[0]).toBe('15:20')
  })
})
