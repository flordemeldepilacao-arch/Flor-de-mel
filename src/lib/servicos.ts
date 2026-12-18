// Catálogo inicial, vindo da planilha "Controle Flor de Mel" (aba Preços).
// Durações são estimativas até o estúdio informar os tempos reais.
export type Servico = {
  id: string
  nome: string
  precoPix: number // Pix ou dinheiro, em reais
  precoCartao: number // débito ou crédito, em reais
  duracaoMin: number
}

export const SERVICOS: Servico[] = [
  { id: 'perna-inteira', nome: 'Perna inteira', precoPix: 48, precoCartao: 50, duracaoMin: 30 },
  { id: 'meia-perna', nome: 'Meia perna', precoPix: 32, precoCartao: 34, duracaoMin: 20 },
  { id: 'virilha-completa', nome: 'Virilha completa', precoPix: 44, precoCartao: 46, duracaoMin: 25 },
  { id: 'virilha-simples', nome: 'Virilha simples', precoPix: 34, precoCartao: 36, duracaoMin: 15 },
  { id: 'coxa', nome: 'Coxa', precoPix: 36, precoCartao: 38, duracaoMin: 20 },
  { id: 'meia-coxa', nome: 'Meia coxa', precoPix: 26, precoCartao: 28, duracaoMin: 15 },
  { id: 'gluteos', nome: 'Glúteos', precoPix: 24, precoCartao: 26, duracaoMin: 10 },
  { id: 'lombar', nome: 'Lombar', precoPix: 22, precoCartao: 24, duracaoMin: 10 },
  { id: 'barriga', nome: 'Barriga', precoPix: 24, precoCartao: 26, duracaoMin: 10 },
  { id: 'umbigo', nome: 'Umbigo', precoPix: 20, precoCartao: 22, duracaoMin: 5 },
  { id: 'axila', nome: 'Axila', precoPix: 25, precoCartao: 27, duracaoMin: 10 },
  { id: 'braco-inteiro', nome: 'Braço inteiro', precoPix: 32, precoCartao: 34, duracaoMin: 20 },
  { id: 'meio-braco', nome: 'Meio braço', precoPix: 28, precoCartao: 30, duracaoMin: 15 },
  { id: 'buco', nome: 'Buço', precoPix: 18, precoCartao: 20, duracaoMin: 5 },
  { id: 'queixo', nome: 'Queixo', precoPix: 18, precoCartao: 20, duracaoMin: 5 },
  { id: 'narina', nome: 'Narina', precoPix: 18, precoCartao: 20, duracaoMin: 5 },
  { id: 'rosto', nome: 'Rosto', precoPix: 22, precoCartao: 24, duracaoMin: 15 },
  { id: 'sobrancelha-limpeza', nome: 'Sobrancelha limpeza', precoPix: 30, precoCartao: 32, duracaoMin: 15 },
  { id: 'sobrancelha-design', nome: 'Sobrancelha design', precoPix: 40, precoCartao: 42, duracaoMin: 25 },
]

export type FormaPagamento = 'pix' | 'dinheiro' | 'credito' | 'debito'

export function totalDe(servicos: Servico[], forma: FormaPagamento = 'pix') {
  const cartao = forma === 'credito' || forma === 'debito'
  return servicos.reduce((soma, s) => soma + (cartao ? s.precoCartao : s.precoPix), 0)
}

export function duracaoDe(servicos: Servico[]) {
  return servicos.reduce((soma, s) => soma + s.duracaoMin, 0)
}
