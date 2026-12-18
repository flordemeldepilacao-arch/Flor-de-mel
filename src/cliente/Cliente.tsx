import { useEffect, useMemo, useState } from 'react'
import Topo from '../comum/Topo'
import EntrarComCelular from '../comum/EntrarComCelular'
import { mensagemDeErro, supabase } from '../lib/supabase'
import { horariosLivres, formatarHora, REGRAS, type Ocupacao } from '../lib/horarios'
import { DIAS_CURTOS, dataPorExtenso, diaDaSemana, diaDoMes, hojeISO, instante, isoLocal, minutosLocais, somarDias } from '../lib/datas'

type Servico = { id: string; nome: string; preco_pix: number; duracao_min: number }
type Meu = { id: string; inicio: string; servicos: string }

const INSTAGRAM = 'https://www.instagram.com/flordemel.poa/'

export default function Cliente() {
  const [passo, setPasso] = useState(1)
  const [servicos, setServicos] = useState<Servico[]>([])
  const [sel, setSel] = useState<string[]>([])
  const [dia, setDia] = useState<string | null>(null)
  const [hora, setHora] = useState<number | null>(null)
  const [ocupados, setOcupados] = useState<Ocupacao[] | null>(null)
  const [nome, setNome] = useState('')
  const [logada, setLogada] = useState(false)
  const [meu, setMeu] = useState<Meu | null>(null)
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    supabase.from('servicos').select('id,nome,preco_pix,duracao_min').eq('ativo', true).order('ordem')
      .then(({ data, error }) => (error ? setErro(mensagemDeErro(error)) : setServicos(data as Servico[])))
    supabase.auth.getSession().then(({ data }) => { if (data.session) aoEntrar() })
  }, [])

  async function aoEntrar() {
    setLogada(true)
    const { data: c } = await supabase.from('clientes').select('id,nome').maybeSingle()
    if (!c) return
    if (c.nome) setNome((n) => n || c.nome)
    const { data: ag } = await supabase.from('agendamentos')
      .select('id,inicio,status,agendamento_servicos(servicos(nome))')
      .in('status', ['agendado', 'confirmado']).gt('inicio', new Date().toISOString()).order('inicio').limit(1)
    const a = ag?.[0] as unknown as { id: string; inicio: string; agendamento_servicos: { servicos: { nome: string } }[] } | undefined
    setMeu(a ? { id: a.id, inicio: a.inicio, servicos: a.agendamento_servicos.map((x) => x.servicos.nome).join(', ') } : null)
  }

  const escolhidos = servicos.filter((s) => sel.includes(s.id))
  const duracao = escolhidos.reduce((t, s) => t + s.duracao_min, 0)
  const total = escolhidos.reduce((t, s) => t + Number(s.preco_pix), 0)

  const dias = useMemo(() => {
    const hoje = hojeISO()
    const lista: string[] = []
    for (let i = 0; i <= REGRAS.antecedenciaMaxDias; i++) {
      const d = somarDias(hoje, i)
      if (!REGRAS.diasFechados.includes(diaDaSemana(d))) lista.push(d)
    }
    return lista
  }, [])

  useEffect(() => {
    if (!dia) return
    setOcupados(null)
    supabase.rpc('ocupacao_do_dia', { p_dia: dia }).then(({ data, error }) => {
      if (error) return setErro(mensagemDeErro(error))
      setOcupados((data as { inicio: string; fim: string }[]).map((o) => ({
        inicio: isoLocal(o.inicio) < dia ? 0 : minutosLocais(o.inicio),
        fim: isoLocal(o.fim) > dia ? 24 * 60 : minutosLocais(o.fim),
      })))
    })
  }, [dia, recarga])

  const livres = useMemo(() => {
    if (!dia || !ocupados) return []
    const agora = dia === hojeISO() ? minutosLocais(new Date()) + 60 : undefined // pelo menos 1h de antecedência
    return horariosLivres(diaDaSemana(dia), duracao, ocupados, REGRAS, agora)
  }, [dia, ocupados, duracao])

  async function agendar() {
    if (!dia || hora === null) return
    setErro(''); setOcupado(true)
    const { error } = await supabase.rpc('agendar', { p_inicio: instante(dia, hora), p_servicos: sel, p_nome: nome.trim() })
    setOcupado(false)
    if (error) {
      setErro(mensagemDeErro(error))
      if (/ocupado|indispon/i.test(error.message)) { setHora(null); setPasso(2); setRecarga((r) => r + 1) }
      return
    }
    setPasso(4)
    aoEntrar()
  }

  async function cancelar() {
    if (!meu || !confirm('Cancelar o seu horário?')) return
    const { error } = await supabase.rpc('cancelar_meu_agendamento', { p_id: meu.id })
    if (error) return setErro(mensagemDeErro(error))
    setMeu(null)
  }

  const rotulos = ['Passo 1 de 4 · Serviços', 'Passo 2 de 4 · Dia e horário', 'Passo 3 de 4 · Seus dados', 'Pronto!']
  const durTexto = duracao >= 60 ? `${Math.floor(duracao / 60)}h${duracao % 60 ? String(duracao % 60).padStart(2, '0') : ''}` : `${duracao} min`

  return (
    <div className="tela">
      {passo < 4 && <Topo sub={rotulos[passo - 1]} acao={passo > 1 && passo < 4 && <button className="btn-voltar" onClick={() => { setErro(''); setPasso(passo - 1) }}>Voltar</button>}>
        <div className="grade g4" style={{ gap: 6 }} aria-hidden="true">
          {[1, 2, 3, 4].map((n) => <div key={n} style={{ height: 5, borderRadius: 3, background: n <= passo ? 'var(--ouro)' : 'rgba(255,255,255,.3)' }} />)}
        </div>
      </Topo>}

      <main className="conteudo">
        {meu && passo === 1 && (
          <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <h2>Seu próximo horário</h2>
            <span style={{ fontSize: 17 }}>{dataPorExtenso(isoLocal(meu.inicio))} às {formatarHora(minutosLocais(meu.inicio))}</span>
            <span className="pequeno">{meu.servicos}</span>
            <button className="btn-perigo" onClick={cancelar}>Cancelar este horário</button>
            <span className="pequeno">Para marcar outro, cancele este primeiro. Pelo site, só até 12 horas antes.</span>
          </div>
        )}

        {erro && <div className="aviso erro" role="alert">{erro}</div>}

        {passo === 1 && (
          <>
            <h1>O que você quer depilar?</h1>
            <p className="dica">Toque para marcar. Pode escolher mais de um.</p>
            <div className="lista">
              {servicos.length === 0 && !erro && <div className="vazio">Carregando…</div>}
              {servicos.map((s) => {
                const on = sel.includes(s.id)
                return (
                  <button key={s.id} className="item-servico" aria-pressed={on} onClick={() => { setSel(on ? sel.filter((x) => x !== s.id) : [...sel, s.id]); setHora(null) }}>
                    <span className="caixinha">{on && <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12l5 5 9-10" /></svg>}</span>
                    <span style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <span style={{ fontSize: 17, fontWeight: 700 }}>{s.nome}</span>
                      <span className="pequeno">cerca de {s.duracao_min} min</span>
                    </span>
                    <span style={{ fontSize: 17, fontWeight: 800, color: 'var(--roxo-escuro)' }}>R$ {Number(s.preco_pix)}</span>
                  </button>
                )
              })}
            </div>
          </>
        )}

        {passo === 2 && (
          <>
            <h1>Escolha o dia e o horário</h1>
            <div style={{ display: 'grid', gridAutoFlow: 'column', gridAutoColumns: '64px', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
              {dias.map((d) => (
                <button key={d} className="chip chip-dia" aria-pressed={dia === d} onClick={() => { setDia(d); setHora(null) }}>
                  <small>{DIAS_CURTOS[diaDaSemana(d)]}</small>
                  <strong>{diaDoMes(d)}</strong>
                </button>
              ))}
            </div>
            {!dia && <p className="dica">Escolha um dia acima.</p>}
            {dia && (
              <>
                <h2 style={{ fontSize: 16 }}>Horários livres para {durTexto}</h2>
                {!ocupados ? <div className="vazio">Carregando…</div> : livres.length === 0 ? (
                  <div className="vazio">{dia === hojeISO() ? 'Não há mais horários livres hoje. Escolha outro dia.' : 'Esse dia está cheio. Escolha outro dia.'}</div>
                ) : (
                  <div className="grade g4">
                    {livres.map((t) => <button key={t} className="chip ouro" aria-pressed={hora === t} onClick={() => setHora(t)}>{formatarHora(t)}</button>)}
                  </div>
                )}
                <p className="pequeno" style={{ margin: 0 }}>Segunda a sábado, das 8h20 às 12h e das 13h40 às 18h10.</p>
              </>
            )}
          </>
        )}

        {passo === 3 && (
          <>
            <h1>Quase lá! Quem é você?</h1>
            <p className="dica">Sem senha e sem cadastro.</p>
            <label className="campo">
              Seu nome
              <input autoComplete="name" placeholder="Ex.: Ana Souza" value={nome} onChange={(e) => setNome(e.target.value)} />
            </label>
            {!logada ? (
              <EntrarComCelular textoBotao="Receber código no WhatsApp" onEntrou={aoEntrar}
                extra={<span className="pequeno">Ao continuar, você aceita receber lembretes e novidades da Flor de Mel no WhatsApp.</span>} />
            ) : meu ? (
              <div className="aviso erro">Você já tem um horário marcado. Cancele o atual (na primeira tela) para marcar outro.</div>
            ) : (
              <button className="btn" disabled={nome.trim().length < 2 || ocupado} onClick={agendar}>{ocupado ? 'Agendando…' : 'Confirmar agendamento'}</button>
            )}
          </>
        )}

        {passo === 4 && dia && hora !== null && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center', paddingTop: 8 }}>
              <img src="/logo-full.png" alt="Flor de Mel Depilação" style={{ width: 150 }} />
              <h1>Horário marcado!</h1>
              <span style={{ fontSize: 17 }}>{dataPorExtenso(dia)} às {formatarHora(hora)}</span>
              <span className="dica">Duração: {durTexto}</span>
            </div>
            <div className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 15 }}>
              <strong>{escolhidos.map((s) => s.nome).join(', ')}</strong>
              <span>Total: R$ {total}</span>
              <span className="pequeno">Rua Açores, 57, Sala 302, Passo d'Areia</span>
            </div>
            <a href={INSTAGRAM} target="_blank" rel="noopener" className="btn" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, textDecoration: 'none', background: 'var(--roxo)', color: '#fff' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fcd48a" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="#fcd48a" /></svg>
              Siga a gente no Instagram
            </a>
            <span className="pequeno" style={{ textAlign: 'center' }}>@flordemel.poa</span>
            <p className="pequeno" style={{ textAlign: 'center', margin: 0 }}>Para cancelar, use este mesmo link até 12 horas antes.</p>
          </>
        )}
      </main>

      {passo < 3 && (
        <footer className="rodape">
          <div className="linha" style={{ alignItems: 'baseline' }}>
            <span style={{ fontSize: 15, color: '#444' }}>{sel.length} {sel.length === 1 ? 'serviço' : 'serviços'} · {durTexto}</span>
            <span style={{ fontSize: 20, fontWeight: 800, color: 'var(--roxo-escuro)' }}>Total R$ {total}</span>
          </div>
          {passo === 1 ? (
            <button className="btn" disabled={sel.length === 0} onClick={() => { setErro(''); setPasso(2) }}>{sel.length ? 'Ver horários' : 'Escolha pelo menos 1 serviço'}</button>
          ) : (
            <button className="btn" disabled={hora === null} onClick={() => { setErro(''); setPasso(3) }}>{hora === null ? 'Escolha um horário' : 'Continuar'}</button>
          )}
        </footer>
      )}
    </div>
  )
}
