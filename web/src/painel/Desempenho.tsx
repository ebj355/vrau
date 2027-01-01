import { dia, reais } from '../contrato'
import { useRpc } from '../lib/consultas'
import type { Desempenho as TD } from '../tipos'
import { Barras, Colunas, Funil, LinhaSemanas } from '../graficos/Graficos'
import { Estado, Kpi, Topo, Vazio } from '../ui/Basicos'
import { usePortal } from './contexto'

const NADA = 'Sem dados ainda'
/** Dividir por zero não vira 0%: vira "sem dados ainda". */
const parte = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : null)
const curto = (d: string) => dia(`${d}T12:00:00-03:00`).slice(4)
export default function Desempenho() {
  const { empresa } = usePortal(), q = useRpc<TD>('emp_desempenho', { p_empresa: empresa.id })
  return (<><Topo titulo="Desempenho" sub={`Últimas 8 semanas, ${empresa.minha_loja ? 'só da sua loja' : 'todas as lojas'}.`} />
    <Estado q={q} alto={120}>{(d) => {
      const antes = d.semanas.reduce((s, x) => s + x.anterior, 0), agora = d.semanas.reduce((s, x) => s + x.turnos, 0), dif = antes ? Math.round(((agora - antes) / antes) * 100) : null, vieram = parte(d.preenchidos, d.preenchidos + d.faltas), cheio = parte(d.ocupados, d.postos)
      const p = (v: string | null) => v ?? <span className="nada">{NADA}</span>
      return <div className="pilha"><div className="g4">
        <Kpi rotulo="Turnos concluídos" valor={d.preenchidos} sub={dif === null ? 'Sem período anterior para comparar' : `${dif > 0 ? '+' : dif < 0 ? '−' : ''}${Math.abs(dif)}% sobre as 8 semanas anteriores`} />
        <Kpi rotulo="Preenchimento das vagas" valor={p(cheio)} sub={d.postos ? `${d.ocupados} de ${d.postos} lugares` : undefined} /><Kpi rotulo="Comparecimento" valor={p(vieram)} sub={vieram ? (d.faltas ? `${d.faltas} falta(s)` : 'Nenhuma falta') : undefined} /><Kpi rotulo="Custo médio por turno" valor={p(d.custo_medio === null ? null : reais(d.custo_medio))} /></div>
        <section className="cartao"><h2>Turnos concluídos por semana</h2>{agora + antes ? <LinhaSemanas pontos={d.semanas.map((s) => ({ rotulo: curto(s.inicio), atual: s.turnos, anterior: s.anterior }))} /> : <Vazio titulo={NADA}>O gráfico começa com o primeiro turno concluído.</Vazio>}</section>
        <section className="cartao"><h2>Do pedido ao turno</h2><Funil etapas={[['Pediram a vaga', d.pedidos], ['Foram aprovados', d.aprovados], ['Compareceram', d.compareceram]]} /></section>
        <div className="g2"><section className="cartao"><h2>Dias com mais turnos</h2>{d.dias.some(Boolean) ? <Colunas unidade={['turno', 'turnos']} itens={['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'].map((r, i) => [r, d.dias[i]])} /> : <p className="ap">{NADA}.</p>}</section>
          <section className="cartao"><h2>Funções mais pedidas</h2>{d.funcoes.length ? <Barras itens={d.funcoes.slice(0, 6).map((f) => [f.nome, f.n])} /> : <p className="ap">{NADA}.</p>}</section></div>
        {d.lojas.length > 0 && <div className="g2"><section className="cartao"><h2>Turnos por loja</h2><Barras itens={d.lojas.map((l) => [l.nome, l.n])} /></section><section className="cartao"><h2>Horas contratadas por loja</h2><Barras itens={d.lojas.map((l) => [l.nome, l.horas])} fim={(v) => `${v} h`} /></section></div>}
      </div> }}</Estado></>)
}
