import { useEffect, useState } from 'react'
import Topo from '../comum/Topo'
import EntrarComCelular from '../comum/EntrarComCelular'
import { supabase } from '../lib/supabase'
import { dataPorExtenso, hojeISO } from '../lib/datas'
import Hoje from './Hoje'
import Agenda from './Agenda'
import Clientes from './Clientes'
import Caixa from './Caixa'

export type Membro = { user_id: string; nome: string; papel: 'dona' | 'funcionaria' }
type Aba = 'hoje' | 'agenda' | 'clientes' | 'caixa'

export default function Estudio() {
  const [estado, setEstado] = useState<'carregando' | 'fora' | 'sem-acesso' | 'dentro'>('carregando')
  const [eu, setEu] = useState<Membro | null>(null)
  const [aba, setAba] = useState<Aba>('hoje')
  const [voltar, setVoltarBruto] = useState<null | (() => void)>(null)
  const setVoltar = (f: (() => void) | null) => setVoltarBruto(() => f)

  async function carregar() {
    const { data: s } = await supabase.auth.getSession()
    if (!s.session) return setEstado('fora')
    const { data } = await supabase.from('equipe').select('user_id,nome,papel').eq('user_id', s.session.user.id).maybeSingle()
    if (!data) return setEstado('sem-acesso')
    setEu(data as Membro)
    setEstado('dentro')
  }
  useEffect(() => { carregar() }, [])

  async function sair() {
    await supabase.auth.signOut()
    setEu(null)
    setEstado('fora')
  }

  if (estado !== 'dentro' || !eu) {
    return (
      <div className="tela">
        <main className="conteudo" style={{ paddingTop: 40 }}>
          {estado === 'carregando' && <div className="vazio">Carregando…</div>}
          {estado === 'fora' && (
            <>
              <img src="/logo-full.png" alt="Flor de Mel Depilação" style={{ width: 170, alignSelf: 'center' }} />
              <h1>Acesso do estúdio</h1>
              <p className="dica">Use o celular cadastrado no estúdio. Depois disso, o acesso fica salvo neste aparelho.</p>
              <EntrarComCelular onEntrou={carregar} />
            </>
          )}
          {estado === 'sem-acesso' && (
            <>
              <div className="aviso erro">Este celular não tem acesso ao estúdio.</div>
              <button className="btn-contorno" onClick={sair}>Entrar com outro número</button>
            </>
          )}
        </main>
      </div>
    )
  }

  const dona = eu.papel === 'dona'
  const abas: [Aba, string][] = [['hoje', 'Hoje'], ['agenda', 'Agenda'], ['clientes', 'Clientes'], ...(dona ? [['caixa', 'Caixa'] as [Aba, string]] : [])]
  const subs: Record<Aba, string> = { hoje: 'Hoje · ' + dataPorExtenso(hojeISO()), agenda: 'Agenda', clientes: 'Clientes', caixa: 'Caixa' }

  return (
    <div className="tela">
      <Topo sub={subs[aba]} acao={voltar ? <button className="btn-voltar" onClick={voltar}>Voltar</button> : <button className="btn-voltar" onClick={sair} aria-label="Sair do acesso">Sair</button>} />
      <main className="conteudo">
        {aba === 'hoje' && <Hoje eu={eu} setVoltar={setVoltar} />}
        {aba === 'agenda' && <Agenda />}
        {aba === 'clientes' && <Clientes dona={dona} setVoltar={setVoltar} />}
        {aba === 'caixa' && dona && <Caixa />}
      </main>
      <nav className="abas" style={{ gridTemplateColumns: `repeat(${abas.length}, minmax(0, 1fr))` }}>
        {abas.map(([id, nome]) => (
          <button key={id} className="aba" aria-current={aba === id ? 'page' : undefined} onClick={() => { setVoltar(null); setAba(id) }}>{nome}</button>
        ))}
      </nav>
    </div>
  )
}
