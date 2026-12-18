import { useEffect, useMemo, useState } from 'react'
import { supabase, mensagemDeErro } from '../lib/supabase'
import { DIAS_CURTOS, dataPorExtenso, diaDaSemana, diaDoMes, hojeISO, inicioDoDia, isoLocal, minutosLocais, somarDias } from '../lib/datas'
import { formatarHora, REGRAS } from '../lib/horarios'

type Ag = { id: string; inicio: string; status: string; clientes: { nome: string }; agendamento_servicos: { servicos: { nome: string } }[] }

const DIA_CHEIO = 16 // referência para a barrinha de lotação

export default function Agenda() {
  const dias = useMemo(() => {
    const l: string[] = []
    for (let i = 0; l.length < 12; i++) {
      const d = somarDias(hojeISO(), i)
      if (!REGRAS.diasFechados.includes(diaDaSemana(d))) l.push(d)
    }
    return l
  }, [])
  const [sel, setSel] = useState(dias[0])
  const [ags, setAgs] = useState<Ag[] | null>(null)
  const [erro, setErro] = useState('')

  useEffect(() => {
    supabase.from('agendamentos')
      .select('id,inicio,status,clientes(nome),agendamento_servicos(servicos(nome))')
      .gte('inicio', inicioDoDia(dias[0])).lt('inicio', inicioDoDia(somarDias(dias[dias.length - 1], 1)))
      .not('status', 'in', '(cancelado)').order('inicio')
      .then(({ data, error }) => (error ? setErro(mensagemDeErro(error)) : setAgs(data as unknown as Ag[])))
  }, [dias])

  const porDia = useMemo(() => {
    const m: Record<string, Ag[]> = {}
    for (const a of ags ?? []) (m[isoLocal(a.inicio)] ??= []).push(a)
    return m
  }, [ags])

  if (erro) return <div className="aviso erro">{erro}</div>
  const doDia = porDia[sel] ?? []

  return (
    <>
      <h1 style={{ fontSize: 22 }}>Próximos dias</h1>
      <div className="grade g6">
        {dias.map((d) => {
          const q = porDia[d]?.length ?? 0
          const pct = Math.min(100, Math.round((q / DIA_CHEIO) * 100))
          return (
            <button key={d} className="chip" aria-pressed={sel === d} onClick={() => setSel(d)}
              style={{ minHeight: 76, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2, padding: '6px 2px', background: sel === d ? 'var(--lilas)' : '#fff', color: 'var(--texto)', borderColor: sel === d ? 'var(--roxo)' : 'var(--borda)' }}>
              <span style={{ fontSize: 11 }}>{DIAS_CURTOS[diaDaSemana(d)]}</span>
              <strong style={{ fontSize: 19, lineHeight: 1 }}>{diaDoMes(d)}</strong>
              <span style={{ fontSize: 11, fontWeight: 600 }}>{ags ? `${q} cli.` : '…'}</span>
              <span style={{ width: '80%', height: 5, borderRadius: 3, background: 'var(--borda)', overflow: 'hidden' }}>
                <span style={{ display: 'block', height: 5, width: pct + '%', background: pct >= 85 ? 'var(--roxo)' : 'var(--ouro)' }} />
              </span>
            </button>
          )
        })}
      </div>
      <p className="pequeno" style={{ margin: 0 }}>A barrinha mostra o quanto o dia está cheio. Dourado: ainda tem vaga. Roxo: quase lotado.</p>
      <h2>{dataPorExtenso(sel)} · {doDia.length} {doDia.length === 1 ? 'cliente' : 'clientes'}</h2>
      <div className="cartao" style={{ padding: '4px 14px' }}>
        {!ags ? <div className="vazio">Carregando…</div> : doDia.length === 0 ? <div className="vazio">Nenhuma cliente marcada.</div> : doDia.map((a) => (
          <div key={a.id} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid #f0ead8', fontSize: 15 }}>
            <strong style={{ width: 48, flex: 'none', color: 'var(--roxo-escuro)' }}>{formatarHora(minutosLocais(a.inicio))}</strong>
            <span style={{ display: 'flex', flexDirection: 'column' }}>
              <strong style={{ textDecoration: a.status === 'faltou' ? 'line-through' : undefined }}>{a.clientes.nome}</strong>
              <span className="pequeno">{a.agendamento_servicos.map((i) => i.servicos.nome).join(', ')}</span>
            </span>
          </div>
        ))}
      </div>
    </>
  )
}
