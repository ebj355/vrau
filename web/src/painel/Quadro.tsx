import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { diaISO, ROTULO_TURNO } from '../contrato'
import { Avatar, Botao, Estado, LogoEmpresa, Quem, Topo, Vazio } from '../ui/Basicos'
import { daLoja, usePortal, useTurnos, useVagas } from './contexto'
import { escalaDoDia, hh, horasNoDia, type Barra } from './escala'
import { SeletorDia } from './SeletorDia'
import '../estilos/quadro.css'

const LEGENDA: [Barra['tipo'], string][] = [['turno', 'Em turno'], ['conf', 'Confirmado'], ['feito', 'Concluído'], ['analise', 'Em análise'], ['falta', 'Falta'], ['aberta', 'Vaga aberta']]
export default function Quadro() {
  const { empresa, loja, pode, criarVaga, liberada } = usePortal(), tq = useTurnos(), vq = useVagas(), ir = useNavigate(), [d, setD] = useState(diaISO), [agora, setAgora] = useState(Date.now)
  useEffect(() => { const r = setInterval(() => setAgora(Date.now()), 30_000); return () => clearInterval(r) }, [])
  const l = escalaDoDia(d, (tq.data ?? []).filter(daLoja(loja)), (vq.data ?? []).filter(daLoja(loja))), hoje = d === diaISO(), h = horasNoDia(agora, d)
  const ini = Math.min(8, ...l.map((e) => Math.floor(e.de)), ...(hoje ? [Math.floor(h)] : [])), fim = Math.max(22, ...l.map((e) => Math.ceil(e.ate)), ...(hoje ? [Math.ceil(h)] : [])), tot = fim - ini, pos = (x: number) => `${((x - ini) / tot) * 100}%`
  const gente = l.filter((e) => !['aberta', 'falta'].includes(e.tipo)), horas = Array.from({ length: tot }, (_, i) => ini + i), porHora = horas.map((x) => gente.filter((e) => e.de < x + 1 && e.ate > x).length), max = Math.max(1, ...porHora)
  const trabalhando = hoje ? l.filter((e) => e.tipo === 'turno') : [], lojas = [...new Set(l.map((e) => e.loja_id))], q = tq.data ? vq : tq
  // em tela estreita, já mostra o primeiro turno do dia
  const rola = useRef<HTMLDivElement>(null), primeira = l.length ? (Math.min(...l.map((e) => e.de)) - ini) / tot : 0
  useEffect(() => { const r = rola.current; if (r) r.scrollLeft = Math.max(0, (r.scrollWidth - (r.querySelector('.q-quem') as HTMLElement).offsetWidth) * primeira - 20) }, [primeira, d])
  const abrir = (e: Barra) => e.turno ? ir(`/painel/turnos?turno=${e.turno.id}`) : ir('/painel/vagas')
  return (<>
    <Topo titulo="Quadro de horários">{pode.vagas && <Botao icone={<Plus size={18} aria-hidden />} disabled={!liberada} onClick={() => criarVaga()}>Criar vaga</Botao>}</Topo>
    <SeletorDia d={d} muda={setD} />
    <Estado q={q as typeof tq} alto={60}>{() => <>
      {hoje && <section className="cartao q-agora"><strong>Agora, {hh(h)}: {trabalhando.length === 0 ? 'ninguém em turno' : trabalhando.length === 1 ? '1 pessoa em turno' : `${trabalhando.length} pessoas em turno`}</strong>{trabalhando.length > 0 && <div>{trabalhando.map((e) => <Quem key={e.chave} img={<Avatar nome={e.nome} foto={e.foto} t={36} />} nome={e.nome} sub={`até ${hh(horasNoDia(e.fim, d) % 24)}, ${e.loja}`} />)}</div>}</section>}
      <div className="q-leg">{LEGENDA.filter(([k]) => ['turno', 'conf', 'aberta'].includes(k) || l.some((e) => e.tipo === k)).map(([k, r]) => <span key={k}><i className={k} />{r}</span>)}</div>
      {!l.length ? <div className="cartao"><Vazio img="caixa" titulo="Nada marcado neste dia">Turnos confirmados e vagas abertas aparecem aqui.</Vazio></div> :
        <div className="cartao q-rola" ref={rola} tabIndex={0} role="region" aria-label="Linha do tempo do dia"><div className="q-quadro" style={{ ['--n' as string]: tot }}>
          <div className="q-lin q-cab"><div className="q-quem">Profissional</div><div className="q-horas">{horas.map((x) => <span key={x}>{x}h</span>)}</div></div>
          {lojas.map((lj) => { const desta = l.filter((e) => e.loja_id === lj); return <div key={lj}><div className="q-loja"><LogoEmpresa nome={empresa.nome_fantasia} path={empresa.logo_path} t={26} /><strong>{desta[0].loja}</strong></div>
            {desta.map((e) => <div className="q-lin" key={e.chave}><div className="q-quem">{e.tipo === 'aberta' ? <span className="av vaga" aria-hidden>?</span> : <Avatar nome={e.nome} foto={e.foto} t={36} />}<div><strong>{e.nome}</strong><small>{e.funcao}</small></div></div>
              <div className="q-faixa">{hoje && <i className="q-mira" style={{ left: pos(h) }} />}<button className={`q-bar ${e.tipo}`} style={{ left: pos(e.de), width: `${((e.ate - e.de) / tot) * 100}%` }} onClick={() => abrir(e)} aria-label={`${e.nome}, ${e.funcao}, ${e.loja}, das ${hh(e.de)} às ${hh(e.ate)}, ${e.situacao === 'aberta' ? 'sem ninguém ainda' : ROTULO_TURNO[e.situacao]}`}>{hh(e.de)} às {hh(e.ate)}</button></div></div>)}</div> })}
          <div className="q-lin q-tot"><div className="q-quem">Pessoas por hora</div><div className="q-horas">{porHora.map((n, i) => <span key={i} style={n ? { background: `rgb(10 107 74 / ${0.1 + (n / max) * 0.35})` } : undefined}>{n}</span>)}</div></div>
        </div></div>}</>}</Estado></>)
}
