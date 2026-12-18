import type { ReactNode } from 'react'

export default function Topo({ sub, acao, children }: { sub?: string; acao?: ReactNode; children?: ReactNode }) {
  return (
    <header className="topo">
      <div className="topo-linha">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <img className="marca" src="/logo-wordmark.png" alt="Flor de Mel Depilação" />
          {sub && <span className="sub">{sub}</span>}
        </div>
        {acao}
      </div>
      {children}
    </header>
  )
}
