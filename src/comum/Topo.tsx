import type { ReactNode } from 'react'

export default function Topo({ sub, acao, children }: { sub?: string; acao?: ReactNode; children?: ReactNode }) {
  return (
    <header className="topo">
      <div className="topo-linha">
        <img className="marca" src="/logo-wordmark.png" alt="Flor de Mel Depilação" />
        {sub && <span className="sub">{sub}</span>}
        {acao && <div className="topo-acao">{acao}</div>}
      </div>
      {children}
    </header>
  )
}
