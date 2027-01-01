import { Link } from 'react-router-dom'
import { CalendarCheck, Check, Plus } from 'lucide-react'
import { diaISO, dia, horario, nota, primeiroNome, quando, reais } from '../contrato'
import { ehHoje, plural } from '../lib/formato'
import { useConfig } from '../lib/consultas'
import { Avatar, Botao, Estado, Kpi, Nota, Quem, Topo, Vazio } from '../ui/Basicos'
import { comecaEmBreve, daLoja, usePortal, useSaldo, useTurnos, useVagas } from './contexto'
import { ListaTurnos } from './ListaTurnos'

const ATIVOS = ['confirmado', 'em_turno', 'em_analise', 'concluido', 'resolvido', 'falta']
export default function Inicio() {
  const { empresa: e, loja, pode, criarVaga, liberada, depositar } = usePortal(), vq = useVagas(), tq = useTurnos(), sq = useSaldo(), cfg = useConfig().data
  const turnos = tq.data?.filter(daLoja(loja)) ?? [], agora = turnos.filter((t) => t.situacao === 'em_turno'), pedidos = turnos.filter((t) => t.situacao === 'pedido'), hoje = turnos.filter((t) => ehHoje(t.inicio) && ATIVOS.includes(t.situacao))
  const abertas = vq.data?.filter(daLoja(loja)).filter((v) => v.aba === 'aberta').length ?? 0, chegaram = turnos.filter((t) => t.situacao === 'confirmado' && t.chegada_em && comecaEmBreve(t))
  const primeiros: [string, boolean, React.ReactNode][] = [['Empresa conferida pela equipe', liberada, <Link to={`/cadastro?empresa=${e.id}`}>Acompanhar</Link>], ['Saldo para reservar a diária', (sq.data?.disponivel ?? 0) + (sq.data?.reservado ?? 0) > 0, liberada && pode.dinheiro ? <button className="lk" onClick={depositar}>Depositar</button> : null], ['Primeira vaga publicada', !!vq.data?.length, liberada ? <button className="lk" onClick={() => criarVaga()}>Criar vaga</button> : null]]
  return (<>
    <Topo titulo={`Olá, ${e.nome_fantasia}`} sub={`Hoje, ${dia(diaISO() + 'T12:00:00-03:00')}`}>{pode.vagas && <Botao icone={<Plus size={18} aria-hidden />} disabled={!liberada} onClick={() => criarVaga()}>Criar vaga</Botao>}</Topo>
    {vq.data && sq.data && pode.dono && primeiros.some((p) => !p[1]) && <section className="cartao primeiros"><h2>Para começar</h2><ol>{primeiros.map(([t, ok, a]) => <li key={t} className={ok ? 'ok' : ''}><i>{ok && <Check size={15} aria-hidden />}</i><span>{t}</span>{!ok && a}</li>)}</ol></section>}
    <div className="atalhos">
      <Link to="/painel/divulgacao" className="a1"><img src="/img/sino.webp" alt="" width={72} height={72} /><div><strong>Precisa de gente logo?</strong><span>Coloque a vaga em um banner.</span></div></Link>
      {pode.vagas && <Link to="/painel/favoritos" className="a2"><img src="/img/trofeu.webp" alt="" width={72} height={72} /><div><strong>Traga quem já mandou bem</strong><span>Convide de novo para uma vaga.</span></div></Link>}
      {pode.dinheiro ? <Link to="/painel/financeiro" className="a3"><img src="/img/dinheiro.webp" alt="" width={72} height={72} /><div><strong>Contas do mês</strong><span>Confira diárias, taxas e extrato.</span></div></Link> : <Link to="/painel/quadro" className="a3"><img src="/img/loja.webp" alt="" width={72} height={72} /><div><strong>Quem está na loja</strong><span>Veja o quadro de horários.</span></div></Link>}
    </div>
    {[...chegaram, ...agora].map((t) => <Link key={t.id} className="agora" to={`/painel/turnos?turno=${t.id}`}><CalendarCheck size={22} aria-hidden /><span><strong>{t.situacao === 'em_turno' ? 'Em turno agora' : `${primeiroNome(t.trabalhador.nome)} chegou. Confira o código`}</strong><small>{t.trabalhador.nome}, {t.categoria}, {horario(t)}, {t.loja}</small></span><em>{t.situacao === 'em_turno' ? 'Ver' : 'Conferir'}</em></Link>)}
    <div className="g4 kpis">
      <Kpi forte rotulo="Em turno agora" valor={agora.length} carregando={tq.isPending} /><Kpi rotulo="Candidatos para responder" valor={pedidos.length} carregando={tq.isPending} />
      <Kpi rotulo="Vagas abertas" valor={abertas} carregando={vq.isPending} /><Kpi rotulo="Saldo disponível" valor={sq.data ? reais(sq.data.disponivel) : '...'} sub={cfg?.pagamentos_modo === 'simulado' ? 'Dinheiro simulado' : undefined} carregando={sq.isPending} />
    </div>
    <h2 className="secao">Turnos de hoje</h2>
    <Estado q={tq}>{() => hoje.length ? <ListaTurnos turnos={hoje} /> : <div className="cartao"><Vazio img="prato" titulo="Nenhum turno hoje">{abertas ? `Você tem ${plural(abertas, 'vaga aberta', 'vagas abertas')} para os próximos dias.` : 'Publique uma vaga para receber candidatos.'}</Vazio></div>}</Estado>
    <div className="g21" style={{ marginTop: 16 }}>
      {pode.vagas && <section className="cartao"><h2>Candidatos para responder</h2><Estado q={tq} linhas={2}>{() => pedidos.length ? <>{pedidos.slice(0, 4).map((t) => <div className="linha-pessoa" key={t.id}><Quem img={<Avatar nome={t.trabalhador.nome} foto={t.trabalhador.foto_path} />} nome={t.trabalhador.nome} sub={`${t.categoria}, ${quando(t)}`} /><Nota n={t.trabalhador.nota} /><Link className="bt claro pq" to={`/painel/candidatos?turno=${t.id}`}>Ver perfil</Link></div>)}</> : <p className="ap">Tudo respondido.</p>}</Estado></section>}
      <section className="cartao"><h2>Nota da empresa</h2><p className="notona">{nota(e.nota)}</p><p className="ap">{e.avaliacoes ? `Média de ${plural(e.avaliacoes, 'avaliação', 'avaliações')} de profissionais.` : 'Aparece quando os profissionais avaliarem seus turnos.'}</p><Link className="lk" to="/painel/avaliacoes">Ver avaliações</Link></section>
    </div></>)
}
