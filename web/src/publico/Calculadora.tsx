import { useState } from 'react'
import { Link } from 'react-router-dom'
import { reais, type Config } from '../contrato'
import { Esqueleto, Falhou, Funcao } from '../ui/Basicos'

/** Conta de verdade: usa a taxa e as funções que estão no banco. */
export function Calculadora({ config, erro, denovo }: { config: Config | undefined; erro: unknown; denovo: () => void }) {
  const [cat, setCat] = useState('atendente'), [valor, setValor] = useState(16000), [n, setN] = useState(1)
  if (!config) return <div className="calc">{erro ? <Falhou erro={erro} denovo={denovo} /> : <Esqueleto linhas={5} alto={52} />}</div>
  const c = config.categorias.find((x) => x.id === cat) ?? config.categorias[0], taxa = Math.round((valor * config.taxa_pct) / 100)
  return (
    <div className="calc">
      <div className="calc-topo"><Funcao cat={c} t={64} /><div><span>Quanto custa um turno de</span><strong>{c?.nome}</strong></div></div>
      <div className="calc-fun" role="group" aria-label="Escolha a função">{config.categorias.map((x) => <button key={x.id} type="button" aria-pressed={x.id === c?.id} aria-label={x.nome} title={x.nome} onClick={() => setCat(x.id)}><Funcao cat={x} t={44} /></button>)}</div>
      <label className="calc-val"><span>Você paga por pessoa</span><strong>{reais(valor)}</strong><input type="range" min={8000} max={40000} step={500} value={valor} onChange={(e) => setValor(Number(e.target.value))} aria-valuetext={reais(valor)} /></label>
      <div className="calc-n"><span>Pessoas</span><div>{[1, 2, 3, 5].map((k) => <button type="button" className="chip" key={k} aria-pressed={n === k} onClick={() => setN(k)}>{k}</button>)}</div></div>
      <dl><div><dt>Valor na vaga, para o profissional</dt><dd>{reais(valor - taxa)}</dd></div><div><dt>Taxa do Vrau ({String(config.taxa_pct).replace('.', ',')}%)</dt><dd>{reais(taxa)}</dd></div><div className="tot"><dt>Total para sua empresa</dt><dd>{reais(valor * n)}</dd></div></dl>
      <Link className="bt cheio" to="/cadastro">Cadastrar empresa grátis</Link>
      <small>Quem é Pro paga taxa de {String(Math.min(config.taxa_pct, config.taxa_pro_pct)).replace('.', ',')}% e recebe mais. Vaga só Pro tem adicional de {reais(config.adicional_pro)} por pessoa.</small>
      <small>Simulação. O valor é você quem define, a partir do mínimo por hora da plataforma.</small>
    </div>)
}
