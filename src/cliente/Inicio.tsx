import Topo from '../comum/Topo'

const ENDERECO = 'Rua Açores, 57, Sala 302 · Passo d’Areia, Porto Alegre'
const MAPA = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Rua Açores, 57, Porto Alegre - RS')
const INSTAGRAM = 'https://www.instagram.com/flordemel.poa/'

const EQUIPE = [
  { nome: 'Maria Brito', foto: '/equipe-maria.jpg', frase: 'Fundadora, mãe de dois filhos, gaúcha e apaixonada pela depilação.' },
  { nome: 'Jéssica', foto: '/equipe-jessica.jpg', frase: 'Cuidado e delicadeza em cada atendimento.' },
]

function Icone({ d }: { d: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function Inicio() {
  return (
    <div className="tela">
      <Topo />
      <main className="conteudo" style={{ gap: 22 }}>
        <img className="inicio-foto" src="/foto-maria.jpg" alt="Maria Brito no estúdio Flor de Mel" />

        <section className="inicio-chamada">
          <h1>Depilação com cera, com carinho e sem pressa</h1>
          <p className="dica">Um espaço acolhedor no Passo d’Areia, em Porto Alegre. Escolha os serviços e marque seu horário em poucos toques.</p>
        </section>

        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2>Quem cuida de você</h2>
          {EQUIPE.map((p) => (
            <div className="pessoa cartao" key={p.nome}>
              <img src={p.foto} alt={p.nome} loading="lazy" />
              <div>
                <strong>{p.nome}</strong>
                <p>{p.frase}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="cartao" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="info">
            <Icone d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />
            <div>
              <p>{ENDERECO}</p>
              <a className="link-roxo" href={MAPA} target="_blank" rel="noreferrer">Abrir no mapa</a>
            </div>
          </div>
          <div className="info">
            <Icone d="M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" />
            <div>
              <p>Segunda a sábado</p>
              <p>8h20 às 12h · 13h40 às 18h10</p>
            </div>
          </div>
          <div className="info">
            <Icone d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM17.5 6.5h0" />
            <a className="link-roxo" href={INSTAGRAM} target="_blank" rel="noreferrer">@flordemel.poa</a>
          </div>
        </section>
      </main>

      <footer className="rodape">
        <a className="btn" href="/agendar">Agendar horário</a>
      </footer>
    </div>
  )
}
