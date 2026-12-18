import { useCallback, useEffect, useState } from 'react'
import { supabase, mensagemDeErro } from '../lib/supabase'
import { diaDaSemana, hojeISO, inicioDoDia, reais, somarDias } from '../lib/datas'

type Pg = { forma: string; valor: number; equipe: { nome: string } }
type Gasto = { id: string; descricao: string; valor: number; categoria: string; data: string }

const PERIODOS = ['Dia', 'Semana', 'Mês', 'Ano'] as const

function inicioDoPeriodo(p: number) {
  const hoje = hojeISO()
  if (p === 0) return hoje
  if (p === 1) return somarDias(hoje, -((diaDaSemana(hoje) + 6) % 7)) // segunda-feira
  if (p === 2) return hoje.slice(0, 8) + '01'
  return hoje.slice(0, 5) + '01-01'
}

export default function Caixa() {
  const [per, setPer] = useState(0)
  const [pgs, setPgs] = useState<Pg[] | null>(null)
  const [gastos, setGastos] = useState<Gasto[]>([])
  const [desc, setDesc] = useState('')
  const [valor, setValor] = useState('')
  const [cat, setCat] = useState<'produto' | 'funcionaria'>('produto')
  const [erro, setErro] = useState('')

  const carregar = useCallback(async () => {
    const ini = inicioDoPeriodo(per)
    const [a, b] = await Promise.all([
      supabase.from('pagamentos').select('forma,valor,equipe(nome)').gte('registrado_em', inicioDoDia(ini)),
      supabase.from('gastos').select('id,descricao,valor,categoria,data').gte('data', ini).order('data', { ascending: false }).order('criado_em', { ascending: false }),
    ])
    if (a.error || b.error) return setErro(mensagemDeErro(a.error ?? b.error))
    setPgs(a.data as unknown as Pg[])
    setGastos(b.data as Gasto[])
  }, [per])
  useEffect(() => { setPgs(null); carregar() }, [carregar])

  async function lancar() {
    const v = parseFloat(valor.replace(/\./g, '').replace(',', '.'))
    if (!desc.trim() || !(v > 0)) return setErro('Preencha o que comprou e o valor.')
    setErro('')
    const { error } = await supabase.from('gastos').insert({ descricao: desc.trim(), valor: v, categoria: cat })
    if (error) return setErro(mensagemDeErro(error))
    setDesc(''); setValor(''); carregar()
  }

  const soma = (f: (p: Pg) => boolean) => (pgs ?? []).filter(f).reduce((t, p) => t + Number(p.valor), 0)
  const pix = soma((p) => p.forma === 'pix')
  const din = soma((p) => p.forma === 'dinheiro')
  const car = soma((p) => p.forma === 'credito' || p.forma === 'debito')
  const ent = pix + din + car
  const gas = gastos.reduce((t, g) => t + Number(g.valor), 0)
  const nomes = [...new Set((pgs ?? []).map((p) => p.equipe.nome))]

  return (
    <>
      <div className="grade g4" style={{ gap: 6 }}>
        {PERIODOS.map((n, i) => <button key={n} className="chip" style={{ borderRadius: 22, minHeight: 44 }} aria-pressed={per === i} onClick={() => setPer(i)}>{n}</button>)}
      </div>
      {erro && <div className="aviso erro" role="alert">{erro}</div>}
      <div className="grade g3">
        <div className="cartao" style={{ padding: 10 }}><div className="pequeno">Entrou</div><strong style={{ fontSize: 17, color: 'var(--verde)' }}>{pgs ? reais(ent) : '…'}</strong></div>
        <div className="cartao" style={{ padding: 10 }}><div className="pequeno">Gastos</div><strong style={{ fontSize: 17, color: 'var(--vermelho)' }}>{reais(gas)}</strong></div>
        <div style={{ background: 'var(--roxo-escuro)', borderRadius: 14, padding: 10 }}><div style={{ fontSize: 13, color: '#f3eedf' }}>Sobrou</div><strong style={{ fontSize: 17, color: 'var(--ouro-claro)' }}>{pgs ? reais(ent - gas) : '…'}</strong></div>
      </div>
      <section className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15 }}>
        <h2 style={{ fontSize: 16 }}>Como entrou</h2>
        <div className="linha"><span>Pix</span><strong>{reais(pix)}</strong></div>
        <div className="linha"><span>Dinheiro</span><strong>{reais(din)}</strong></div>
        <div className="linha"><span>Cartão</span><strong>{reais(car)}</strong></div>
        <h2 style={{ fontSize: 16, marginTop: 8 }}>Quem atendeu</h2>
        {nomes.length === 0 && <span className="pequeno">Nenhum atendimento registrado no período.</span>}
        {nomes.map((n) => <div key={n} className="linha"><span>{n}</span><strong>{reais(soma((p) => p.equipe.nome === n))}</strong></div>)}
      </section>
      <section className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h2 style={{ fontSize: 16 }}>Lançar um gasto</h2>
        <div className="grade g2">
          <button className="chip" aria-pressed={cat === 'produto'} onClick={() => setCat('produto')}>Produto</button>
          <button className="chip" aria-pressed={cat === 'funcionaria'} onClick={() => setCat('funcionaria')}>Pagar funcionária</button>
        </div>
        <label className="campo" style={{ fontWeight: 400 }}>
          <span className="pequeno">{cat === 'produto' ? 'O que comprou?' : 'Descrição'}</span>
          <input placeholder={cat === 'produto' ? 'Ex.: cera, plástico' : 'Ex.: Jéssica, semana 15 a 20'} value={desc} onChange={(e) => setDesc(e.target.value)} />
        </label>
        <div style={{ display: 'flex', gap: 8 }}>
          <input aria-label="Valor" inputMode="decimal" placeholder="Valor R$" value={valor} onChange={(e) => setValor(e.target.value)}
            style={{ flex: 1, minWidth: 0, minHeight: 50, borderRadius: 12, border: '2px solid var(--borda-forte)', padding: '0 12px', fontSize: 17 }} />
          <button className="btn" style={{ minHeight: 50, fontSize: 16 }} onClick={lancar}>Lançar</button>
        </div>
        {gastos.map((g) => (
          <div key={g.id} className="linha" style={{ fontSize: 15, paddingTop: 8, borderTop: '1px solid #f0ead8' }}>
            <span>{g.descricao} <span className="pequeno">· {g.data.slice(8, 10)}/{g.data.slice(5, 7)}{g.categoria === 'funcionaria' ? ' · funcionária' : ''}</span></span>
            <strong style={{ color: 'var(--vermelho)' }}>{reais(Number(g.valor))}</strong>
          </div>
        ))}
      </section>
    </>
  )
}
