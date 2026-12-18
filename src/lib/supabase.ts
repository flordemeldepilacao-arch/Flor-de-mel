import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true },
})

/** (51) 99999-0000 → +5551999990000 */
export function celularE164(texto: string) {
  const d = texto.replace(/\D/g, '')
  const semPais = d.startsWith('55') && d.length > 11 ? d.slice(2) : d
  return '+55' + semPais
}

export function celularValido(texto: string) {
  const d = texto.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
  return d.length === 10 || d.length === 11
}

export function formatarCelular(e164: string) {
  const d = e164.replace(/\D/g, '').replace(/^55/, '')
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return e164
}

export function mensagemDeErro(e: unknown) {
  const m = (e as { message?: string })?.message ?? String(e)
  if (/Token has expired|invalid/i.test(m)) return 'Código errado ou vencido. Tente de novo.'
  if (/rate limit/i.test(m)) return 'Muitas tentativas. Espere um minuto e tente de novo.'
  if (/fetch/i.test(m)) return 'Sem conexão. Confira a internet e tente de novo.'
  return m
}
