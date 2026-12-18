// Datas no fuso do estúdio (Porto Alegre, UTC-3, sem horário de verão).
const OFFSET = '-03:00'

export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
export const DIAS_LONGOS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado']
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

/** Data local do estúdio no formato AAAA-MM-DD. */
export function hojeISO(agora = new Date()) {
  return new Date(agora.getTime() - 3 * 3600_000).toISOString().slice(0, 10)
}

export function somarDias(iso: string, n: number) {
  const d = new Date(iso + 'T12:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

export function diaDaSemana(iso: string) {
  return new Date(iso + 'T12:00:00Z').getUTCDay()
}

export function diaDoMes(iso: string) {
  return Number(iso.slice(8, 10))
}

/** Converte data + minutos do dia em instante (ISO com fuso). */
export function instante(iso: string, minutos: number) {
  const h = String(Math.floor(minutos / 60)).padStart(2, '0')
  const m = String(minutos % 60).padStart(2, '0')
  return `${iso}T${h}:${m}:00${OFFSET}`
}

/** Minutos desde a meia-noite (horário do estúdio) de um instante. */
export function minutosLocais(ts: string | Date) {
  const d = new Date(new Date(ts).getTime() - 3 * 3600_000)
  return d.getUTCHours() * 60 + d.getUTCMinutes()
}

export function isoLocal(ts: string | Date) {
  return hojeISO(new Date(ts))
}

export function dataPorExtenso(iso: string) {
  return `${DIAS_LONGOS[diaDaSemana(iso)]}, ${diaDoMes(iso)} de ${MESES[Number(iso.slice(5, 7)) - 1]}`
}

export function inicioDoDia(iso: string) {
  return `${iso}T00:00:00${OFFSET}`
}

export function reais(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}
