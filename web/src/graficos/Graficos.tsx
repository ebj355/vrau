import { useEffect, useRef, useState } from 'react'
import { plural } from '../lib/formato'

/** Mesmos dados do desenho em tabela, para leitor de tela e para quem prefere números. */
function Dados({ cab, linhas }: { cab: string[]; linhas: (string | number)[][] }) {
  return <details className="dados"><summary>Ver em tabela</summary><table><thead><tr>{cab.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{linhas.map((l, i) => <tr key={i}>{l.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></details>
}
/** Escala com números redondos: 0, meio e topo inteiros. */
function topo(m: number): number { const passo = Math.max(1, Math.ceil(m / 4)); return passo * 4 }

export interface PontoSemana { rotulo: string; atual: number; anterior: number }
export function LinhaSemanas({ pontos }: { pontos: PontoSemana[] }) {
  const [sel, setSel] = useState<number | null>(null)
  const caixa = useRef<HTMLDivElement>(null), [L, setL] = useState(640), A = 230, e = 34, d = 16, c = 14, b = 30, max = topo(Math.max(...pontos.flatMap((p) => [p.atual, p.anterior])))
  // o desenho acompanha a largura da tela, então o texto não encolhe nem estica
  useEffect(() => { if (!caixa.current) return; const r = new ResizeObserver(([k]) => setL(Math.max(260, Math.round(k.contentRect.width)))); r.observe(caixa.current); return () => r.disconnect() }, [])
  const x = (i: number) => e + (i * (L - e - d)) / Math.max(1, pontos.length - 1), y = (v: number) => c + (1 - v / max) * (A - c - b)
  const linha = (k: 'atual' | 'anterior') => pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p[k]).toFixed(1)}`).join('')
  const s = sel === null ? null : pontos[sel]
  return (
    <figure className="graf">
      <div className="leg"><span><i className="cheia" />Últimas 8 semanas</span><span><i className="trac" />8 semanas anteriores</span></div>
      <div className="quadro" ref={caixa} onMouseLeave={() => setSel(null)}>
        <svg viewBox={`0 0 ${L} ${A}`} role="img" aria-label={`Turnos concluídos por semana. ${pontos.map((p) => `${p.rotulo}: ${p.atual}`).join('; ')}`}>
          {[0, 1, 2, 3, 4].map((k) => { const v = (max / 4) * k; return <g key={k}><path d={`M${e} ${y(v)}H${L - d}`} className={k ? 'grade' : 'base'} /><text x={e - 8} y={y(v) + 4} textAnchor="end">{v}</text></g> })}
          {pontos.map((p, i) => <text key={i} x={x(i)} y={A - 8} textAnchor="middle">{L < 420 && i % 2 ? '' : p.rotulo}</text>)}
          <path d={linha('anterior')} className="anterior" /><path d={linha('atual')} className="atual" />
          {sel !== null && <path d={`M${x(sel)} ${c}V${A - b}`} className="mira" />}
          {pontos.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.atual)} r={sel === i ? 6 : 4.5} className="ponto" />)}
          {pontos.map((p, i) => <rect key={i} x={x(i) - (L - e - d) / pontos.length / 2} y={0} width={(L - e - d) / pontos.length} height={A} fill="transparent" tabIndex={0} aria-label={`Semana de ${p.rotulo}: ${plural(p.atual, 'turno', 'turnos')}; antes, ${p.anterior}`} onMouseEnter={() => setSel(i)} onFocus={() => setSel(i)} onBlur={() => setSel(null)} />)}
        </svg>
        {s && sel !== null && <div className="dicaG" style={{ left: `${Math.min(86, Math.max(14, (x(sel) / L) * 100))}%` }}><strong>{plural(s.atual, 'turno', 'turnos')}</strong><span>Semana de {s.rotulo}</span><span>Antes: {s.anterior}</span></div>}
      </div>
      <Dados cab={['Semana de', 'Agora', '8 semanas antes']} linhas={pontos.map((p) => [p.rotulo, p.atual, p.anterior])} />
    </figure>)
}
export function Colunas({ itens, unidade }: { itens: [string, number][]; unidade: [string, string] }) {
  const max = Math.max(1, ...itens.map((i) => i[1]))
  return <div className="colunas" role="list">{itens.map(([r, v]) => <div key={r} role="listitem" title={`${r}: ${plural(v, ...unidade)}`}><b>{v}</b><span className="trilho"><i style={{ height: `${(v / max) * 100}%` }} /></span><small>{r}</small></div>)}</div>
}
export function Barras({ itens, fim, cor }: { itens: [string, number][]; fim?: (v: number) => string; cor?: string }) {
  const max = Math.max(1, ...itens.map((i) => i[1]))
  return <div className="barras" role="list">{itens.map(([r, v]) => <div key={r} role="listitem" title={`${r}: ${fim ? fim(v) : v}`}><span>{r}</span><span className="trilho"><i style={{ width: `${(v / max) * 100}%`, background: cor }} /></span><b>{fim ? fim(v) : v}</b></div>)}</div>
}
/** Cada etapa mostra o número e quanto ela representa da primeira. */
export function Funil({ etapas }: { etapas: [string, number][] }) {
  const base = etapas[0][1]
  return <div className="funil" role="list">{etapas.map(([r, v], i) => { const p = base ? Math.min(100, Math.round((v / base) * 100)) : 0; return <div key={r} role="listitem"><p>{r}<strong>{v}</strong></p><span className="area"><i style={{ height: `${Math.max(base ? 3 : 0, p)}%` }} /></span><small>{base ? (i ? `${p}% dos pedidos` : 'ponto de partida') : 'sem dados ainda'}</small></div> })}</div>
}
