import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import type { TurnoEmpresa } from '../contrato'
import { ehHoje } from '../lib/formato'
import { Abas, Estado, Topo, Vazio } from '../ui/Basicos'
import { daLoja, usePortal, useTurnos } from './contexto'
import { ListaTurnos } from './ListaTurnos'
import { TurnoAberto } from './TurnoAberto'

const FILTROS = {
  ativos: ['Ativos', (t: TurnoEmpresa) => ['confirmado', 'em_turno', 'convite'].includes(t.situacao)], hoje: ['Hoje', (t: TurnoEmpresa) => ehHoje(t.inicio) && !['pedido', 'recusado', 'expirado'].includes(t.situacao)],
  analise: ['Em análise', (t: TurnoEmpresa) => t.situacao === 'em_analise' || t.ocorrencia === 'aberta'], avaliar: ['Para avaliar', (t: TurnoEmpresa) => ['concluido', 'resolvido'].includes(t.situacao) && t.minha_nota === null], todos: ['Histórico', (t: TurnoEmpresa) => !['pedido', 'convite', 'confirmado', 'em_turno'].includes(t.situacao)],
} as const
type F = keyof typeof FILTROS
const sem = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

export default function Turnos() {
  const { loja } = usePortal(), q = useTurnos(), [f, setF] = useState<F>('ativos'), [busca, setBusca] = useState(''), [p, setP] = useSearchParams()
  const meus = (q.data ?? []).filter(daLoja(loja)), aberto = p.get('turno'), turno = q.data?.find((t) => t.id === aberto)
  const lista = meus.filter(FILTROS[f][1]).filter((t) => sem(`${t.trabalhador.nome} ${t.categoria}`).includes(sem(busca)))
  if (f === 'ativos') lista.reverse()
  return (<>
    <Topo titulo="Turnos" sub="Confira o código na chegada, conclua e avalie." />
    <Abas rotulo="Filtrar turnos" atual={f} muda={setF} itens={(Object.keys(FILTROS) as F[]).map((k) => [k, FILTROS[k][0], k === 'todos' ? 0 : meus.filter(FILTROS[k][1]).length])} />
    <div className="filtros"><div className="busca"><Search size={18} aria-hidden /><input type="search" aria-label="Buscar turno" placeholder="Buscar por nome ou função" value={busca} onChange={(e) => setBusca(e.target.value)} /></div></div>
    <Estado q={q} alto={72}>{() => lista.length ? <ListaTurnos turnos={lista} /> : <div className="cartao"><Vazio img="caixa" titulo={busca ? 'Ninguém com esse nome' : 'Nenhum turno aqui'}>{f === 'ativos' && !busca && 'Quando você aprovar um candidato, o turno aparece nesta lista.'}</Vazio></div>}</Estado>
    {turno && <TurnoAberto key={turno.id} t={turno} ver={p.get('ver') ?? ''} fechar={() => setP({}, { replace: true })} />}
    {aberto && q.data && !turno && <p className="ap" role="status" style={{ marginTop: 12 }}>Este turno não está na empresa escolhida no topo.</p>}
  </>)
}
