import { useCallback, useEffect, useState } from 'react'
import { supabase, mensagemDeErro } from '../lib/supabase'
import { hojeISO, inicioDoDia, minutosLocais, reais, somarDias } from '../lib/datas'
import { formatarHora } from '../lib/horarios'
import type { Membro } from './Estudio'

type Item = { servico_id: string; preco_pix: number; preco_cartao: number; duracao_min: number; servicos: { nome: string } }
type Ag = {
  id: string; inicio: string; fim: string; status: string
  clientes: { nome: string; celular: string }
  agendamento_servicos: Item[]
}
type Forma = 'pix' | 'dinheiro' | 'credito' | 'debito'
const FORMAS: [Forma, string][] = [['pix', 'Pix'], ['dinheiro', 'Dinheiro'], ['credito', 'Crédito'], ['debito', 'Débito']]

export default function Hoje({ eu, setVoltar }: { eu: Membro; setVoltar: (f: (() => void) | null) => void }) {
  const [lista, setLista] = useState<Ag[] | null>(null)
  const [quem, setQuem] = useState<Record<string, string>>({})
  const [pagos, setPagos] = useState<Record<string, { forma: string; valor: number }>>({})
  const [aberto, setAberto] = useState<Ag | null>(null)
  const [forma, setForma] = useState<Forma | null>(null)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const dona = eu.papel === 'dona'

  const carregar = useCallback(async () => {
    const hoje = hojeISO()
    const { data, error } = await supabase.from('agendamentos')
      .select('id,inicio,fim,status,clientes(nome,celular),agendamento_servicos(servico_id,preco_pix,preco_cartao,duracao_min,servicos(nome))')
      .gte('inicio', inicioDoDia(hoje)).lt('inicio', inicioDoDia(somarDias(hoje, 1)))
      .neq('status', 'cancelado').order('inicio')
    if (error) return setErro(mensagemDeErro(error))
    const ags = data as unknown as Ag[]
    setLista(ags)
    const ids = ags.map((a) => a.id)
    if (!ids.length) return
    const { data: reg } = await supabase.from('atendimentos_registrados').select('agendamento_id,atendida_por').in('agendamento_id', ids)
    setQuem(Object.fromEntries((reg ?? []).map((r) => [r.agendamento_id, r.atendida_por])))
    if (dona) {
      const { data: pg } = await supabase.from('pagamentos').select('agendamento_id,forma,valor').in('agendamento_id', ids)
      setPagos(Object.fromEntries((pg ?? []).map((p) => [p.agendamento_id, { forma: p.forma, valor: Number(p.valor) }])))
    }
  }, [dona])

  useEffect(() => { carregar() }, [carregar])

  function abrir(a: Ag | null) {
    setAberto(a); setForma(null); setErro('')
    setVoltar(a ? () => abrir(null) : null)
  }

  if (aberto) {
    const cartao = forma === 'credito' || forma === 'debito'
    const linhas = aberto.agendamento_servicos.map((i) => ({ nome: i.servicos.nome, valor: Number(cartao ? i.preco_cartao : i.preco_pix) }))
    const total = linhas.reduce((t, l) => t + l.valor, 0)
    const jaFeito = aberto.status === 'realizado' || aberto.status === 'faltou'

    async function pagar() {
      if (!forma || !aberto) return
      setSalvando(true); setErro('')
      const { error } = await supabase.from('pagamentos').insert({ agendamento_id: aberto.id, forma, valor: total, atendida_por: eu.user_id })
      if (!error) await supabase.from('agendamentos').update({ status: 'realizado' }).eq('id', aberto.id)
      setSalvando(false)
      if (error) return setErro(/duplicate/i.test(error.message) ? 'Esse atendimento já foi registrado.' : mensagemDeErro(error))
      abrir(null); carregar()
    }
    async function faltou() {
      if (!aberto || !confirm(`Marcar que ${aberto.clientes.nome} não veio?`)) return
      const { error } = await supabase.from('agendamentos').update({ status: 'faltou' }).eq('id', aberto.id)
      if (error) return setErro(mensagemDeErro(error))
      abrir(null); carregar()
    }

    return (
      <>
        <div>
          <h1 style={{ fontSize: 26 }}>{aberto.clientes.nome}</h1>
          <span className="dica">Horário {formatarHora(minutosLocais(aberto.inicio))} · atendida por {eu.nome}</span>
        </div>
        <div className="cartao" style={{ padding: '6px 14px' }}>
          {linhas.map((l) => (
            <div key={l.nome} className="linha" style={{ padding: '10px 0', borderBottom: '1px solid #f0ead8', fontSize: 17 }}>
              <span>{l.nome}</span><strong>{reais(l.valor)}</strong>
            </div>
          ))}
        </div>
        {jaFeito ? (
          <div className="aviso info">{aberto.status === 'faltou' ? 'Marcado como falta.' : `Já registrado${quem[aberto.id] ? ' por ' + quem[aberto.id] : ''}.`}</div>
        ) : (
          <>
            <strong style={{ fontSize: 16 }}>Como a cliente pagou?</strong>
            <div className="grade g2">
              {FORMAS.map(([f, n]) => <button key={f} className="chip ouro" style={{ minHeight: 58, fontSize: 18, fontWeight: 800 }} aria-pressed={forma === f} onClick={() => setForma(f)}>{n}</button>)}
            </div>
            <div style={{ background: 'var(--roxo-escuro)', borderRadius: 16, padding: 14, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <span style={{ fontSize: 14, color: '#f3eedf' }}>{forma ? (cartao ? 'Valor para a maquininha' : 'Valor a receber') : 'Escolha a forma de pagamento'}</span>
              <span style={{ fontSize: 44, fontWeight: 800, color: 'var(--ouro-claro)', lineHeight: 1.1 }}>{reais(total)}</span>
            </div>
            {erro && <div className="aviso erro" role="alert">{erro}</div>}
            <button className="btn" disabled={!forma || salvando} onClick={pagar}>{salvando ? 'Salvando…' : forma ? 'Confirmar pagamento' : 'Escolha Pix, dinheiro ou cartão'}</button>
            <button className="btn-perigo" onClick={faltou}>Não foi realizado: a cliente não veio</button>
          </>
        )}
      </>
    )
  }

  if (!lista) return erro ? <div className="aviso erro">{erro}</div> : <div className="vazio">Carregando…</div>
  if (!lista.length) return <div className="vazio">Nenhuma cliente marcada para hoje.</div>

  return (
    <>
      {lista.map((a) => {
        const pg = pagos[a.id]
        let selo: [string, string]
        if (a.status === 'realizado') selo = ['roxo', dona && pg ? `Pago · ${FORMAS.find((f) => f[0] === pg.forma)?.[1]} · ${reais(pg.valor)} · por ${quem[a.id] ?? ''}` : `Atendida por ${quem[a.id] ?? ''}`]
        else if (a.status === 'faltou') selo = ['vermelho', 'Não veio']
        else if (a.status === 'confirmado') selo = ['verde', 'Confirmou presença']
        else if (a.status === 'remarcar') selo = ['vermelho', 'Pediu para remarcar']
        else selo = ['amarelo', 'Não respondeu ainda']
        const dur = Math.round((new Date(a.fim).getTime() - new Date(a.inicio).getTime()) / 60000) - 5
        const feito = a.status === 'realizado' || a.status === 'faltou'
        return (
          <button key={a.id} onClick={() => abrir(a)} className="cartao" style={{ display: 'flex', gap: 12, textAlign: 'left', padding: 12, background: feito ? '#f6f4ee' : '#fff', width: '100%' }}>
            <span style={{ width: 62, flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: 10, background: '#efedf8', color: 'var(--roxo-escuro)' }}>
              <strong style={{ fontSize: 19 }}>{formatarHora(minutosLocais(a.inicio))}</strong>
              <span style={{ fontSize: 12 }}>{dur} min</span>
            </span>
            <span style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 3, minWidth: 0 }}>
              <strong style={{ fontSize: 18 }}>{a.clientes.nome}</strong>
              <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>{a.agendamento_servicos.map((i) => i.servicos.nome).join(', ')}</span>
              <span className={'selo ' + selo[0]} style={{ marginTop: 4 }}>{selo[1]}</span>
            </span>
          </button>
        )
      })}
    </>
  )
}
