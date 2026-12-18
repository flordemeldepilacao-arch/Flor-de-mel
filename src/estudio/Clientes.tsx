import { useEffect, useState } from 'react'
import { celularE164, celularValido, formatarCelular, mensagemDeErro, supabase } from '../lib/supabase'

type Cli = { id: string; nome: string; celular: string; bloqueada: boolean; agendamentos: { status: string }[] }

export default function Clientes({ dona, setVoltar }: { dona: boolean; setVoltar: (f: (() => void) | null) => void }) {
  const [lista, setLista] = useState<Cli[] | null>(null)
  const [busca, setBusca] = useState('')
  const [aberta, setAberta] = useState<Cli | null>(null)
  const [nome, setNome] = useState('')
  const [fone, setFone] = useState('')
  const [erro, setErro] = useState('')

  async function carregar() {
    const { data, error } = await supabase.from('clientes').select('id,nome,celular,bloqueada,agendamentos(status)').order('nome')
    if (error) return setErro(mensagemDeErro(error))
    setLista(data as Cli[])
  }
  useEffect(() => { carregar() }, [])

  function abrir(c: Cli | null) {
    setAberta(c); setErro('')
    if (c) { setNome(c.nome); setFone(formatarCelular(c.celular)) }
    setVoltar(c ? () => abrir(null) : null)
  }

  const info = (c: Cli) => {
    const vis = c.agendamentos.filter((a) => a.status === 'realizado').length
    const fal = c.agendamentos.filter((a) => a.status === 'faltou').length
    return `${vis} ${vis === 1 ? 'visita' : 'visitas'}${fal ? ` · ${fal} ${fal === 1 ? 'falta' : 'faltas'}` : ''}`
  }

  if (aberta) {
    async function salvar() {
      if (!aberta) return
      if (!celularValido(fone)) return setErro('Celular inválido.')
      const { error } = await supabase.from('clientes').update({ nome: nome.trim(), celular: celularE164(fone) }).eq('id', aberta.id)
      if (error) return setErro(/duplicate/i.test(error.message) ? 'Já existe outra cliente com esse celular.' : mensagemDeErro(error))
      abrir(null); carregar()
    }
    async function alternarBloqueio() {
      if (!aberta) return
      const { error } = await supabase.from('clientes').update({ bloqueada: !aberta.bloqueada }).eq('id', aberta.id)
      if (error) return setErro(mensagemDeErro(error))
      setAberta({ ...aberta, bloqueada: !aberta.bloqueada }); carregar()
    }
    return (
      <>
        <h1>Dados da cliente</h1>
        <label className="campo">Nome<input value={nome} onChange={(e) => setNome(e.target.value)} /></label>
        <label className="campo">Celular<input inputMode="tel" value={fone} onChange={(e) => setFone(e.target.value)} /></label>
        <span className="dica">{info(aberta)}</span>
        {erro && <div className="aviso erro" role="alert">{erro}</div>}
        <button className="btn" disabled={nome.trim().length < 2} onClick={salvar}>Salvar</button>
        {dona && (
          <>
            <button className="btn-perigo" style={aberta.bloqueada ? { background: 'var(--vermelho-forte)', color: '#fff' } : undefined} onClick={alternarBloqueio}>
              {aberta.bloqueada ? 'Desbloquear cliente' : 'Bloquear cliente'}
            </button>
            <p className="pequeno" style={{ margin: 0 }}>Cliente bloqueada não consegue agendar pelo site. Ela não recebe aviso.</p>
          </>
        )}
      </>
    )
  }

  const q = busca.toLowerCase().trim()
  const qd = q.replace(/\D/g, '')
  const filtradas = (lista ?? []).filter((c) => !q || c.nome.toLowerCase().includes(q) || (qd && c.celular.includes(qd)))

  return (
    <>
      <label className="campo">Buscar cliente<input placeholder="Nome ou celular" value={busca} onChange={(e) => setBusca(e.target.value)} /></label>
      {erro && <div className="aviso erro">{erro}</div>}
      {!lista ? <div className="vazio">Carregando…</div> : (
        <>
          <span className="pequeno">{filtradas.length} de {lista.length} clientes</span>
          {filtradas.map((c) => (
            <button key={c.id} className="cartao" onClick={() => abrir(c)} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, textAlign: 'left', width: '100%' }}>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <strong style={{ fontSize: 17 }}>{c.nome}</strong>
                <span style={{ fontSize: 14, color: 'var(--texto-2)' }}>{formatarCelular(c.celular)} · {info(c)}</span>
              </span>
              {c.bloqueada && <span className="selo vermelho" style={{ alignSelf: 'center' }}>Bloqueada</span>}
            </button>
          ))}
        </>
      )}
    </>
  )
}
