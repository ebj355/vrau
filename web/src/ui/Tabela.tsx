import type { ReactNode } from 'react'

export interface Coluna<T> { t: string; r: (x: T) => ReactNode; dir?: boolean; larg?: number }
/** Tabela no computador; no celular cada linha vira um cartão com os rótulos. */
export function Tabela<T>({ colunas, linhas, chave, legenda, vazio, abrir }: { colunas: Coluna<T>[]; linhas: T[]; chave: (x: T) => string | number; legenda: string; vazio?: ReactNode; abrir?: (x: T) => void }) {
  if (!linhas.length) return <div className="cartao">{vazio ?? <p className="ap">Nada por aqui ainda.</p>}</div>
  return (
    <div className="tbl"><table><caption className="oculto">{legenda}</caption>
      <thead><tr>{colunas.map((c, i) => <th key={i} scope="col" className={c.dir ? 'dir' : ''} style={c.larg ? { width: c.larg } : undefined}>{c.t}</th>)}</tr></thead>
      <tbody>{linhas.map((x) => <tr key={chave(x)} className={abrir ? 'abre' : ''} onClick={abrir ? (e) => { if (!(e.target as HTMLElement).closest('button,a,input')) abrir(x) } : undefined}>{colunas.map((c, i) => <td key={i} data-r={c.t} className={c.dir ? 'dir' : ''}>{c.r(x)}</td>)}</tr>)}</tbody>
    </table></div>)
}
