// Regras da agenda. Tudo em minutos desde a meia-noite, no horário de Porto Alegre.

export const REGRAS = {
  // Turnos de atendimento: 8h20–12h00 e 13h40–18h10 (segunda a sábado).
  turnos: [
    [8 * 60 + 20, 12 * 60],
    [13 * 60 + 40, 18 * 60 + 10],
  ] as [number, number][],
  diasFechados: [0], // 0 = domingo
  capacidade: 2, // duas depiladoras atendendo ao mesmo tempo
  passoMin: 15, // horários oferecidos de 15 em 15 minutos
  intervaloMin: 5, // limpeza e preparo entre clientes
  antecedenciaMaxDias: 30,
  cancelarAteHorasAntes: 12,
}

export type Ocupacao = { inicio: number; fim: number } // minutos; fim já inclui o intervalo

export type Regras = typeof REGRAS

/**
 * Horários em que cabe um atendimento de `duracaoMin` minutos.
 * Um horário só aparece se, em todo o tempo do atendimento,
 * houver menos de `capacidade` clientes sendo atendidas.
 */
export function horariosLivres(
  diaDaSemana: number,
  duracaoMin: number,
  ocupados: Ocupacao[],
  regras: Regras = REGRAS,
  agoraMin?: number, // se for hoje, esconde horários que já passaram
): number[] {
  if (duracaoMin <= 0 || regras.diasFechados.includes(diaDaSemana)) return []
  const precisa = duracaoMin + regras.intervaloMin
  const livres: number[] = []
  for (const [abre, fecha] of regras.turnos) {
    for (let t = abre; t + duracaoMin <= fecha; t += regras.passoMin) {
      if (agoraMin !== undefined && t <= agoraMin) continue
      if (picoDeOcupacao(t, t + precisa, ocupados) < regras.capacidade) livres.push(t)
    }
  }
  return livres
}

/** Maior número de atendimentos simultâneos dentro do intervalo [inicio, fim). */
export function picoDeOcupacao(inicio: number, fim: number, ocupados: Ocupacao[]): number {
  const dentro = ocupados.filter((o) => o.inicio < fim && o.fim > inicio)
  // O pico só muda quando alguém começa; basta testar esses pontos.
  const pontos = [inicio, ...dentro.map((o) => o.inicio).filter((p) => p > inicio && p < fim)]
  let pico = 0
  for (const p of pontos) {
    const n = dentro.filter((o) => o.inicio <= p && o.fim > p).length
    if (n > pico) pico = n
  }
  return pico
}

export function formatarHora(min: number) {
  const h = Math.floor(min / 60)
  const m = min % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
