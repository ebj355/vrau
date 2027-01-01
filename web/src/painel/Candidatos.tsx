import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowLeft, Heart } from 'lucide-react'
import { dia, km, primeiroNome, quando, reais, ROTULO_TURNO, type TurnoEmpresa } from '../contrato'
import { faz } from '../lib/formato'
import { useAcao, useConfig } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { Abas, Alerta, Avatar, Botao, Estado, Etiqueta, Kpi, Nota, Quem, Topo, Vazio } from '../ui/Basicos'
import { Confirmar } from '../ui/Janela'
import { daLoja, usePortal, useSaldo, useTurnos } from './contexto'
import { COR_TURNO } from './ListaTurnos'

export function Curriculo({ t }: { t: TurnoEmpresa['trabalhador'] }) {
  const partes: [string, string][] = [['Sobre', t.resumo], ['Experiências', t.experiencias], ['Cursos', t.cursos]]
  return partes.some((p) => p[1]) ? <div className="curriculo">{partes.filter((p) => p[1]).map(([r, x]) => <div key={r}><h3>{r}</h3>{x.split('\n').filter(Boolean).map((l, i) => <p key={i}>{l}</p>)}</div>)}</div> : <p className="ap">Este profissional ainda não preencheu o currículo.</p>
}
export default function Candidatos() {
  const { loja } = usePortal(), q = useTurnos(), [aba, setAba] = useState<'novo' | 'visto'>('novo'), [p, setP] = useSearchParams()
  // convites não têm distância: assim separamos quem pediu de quem foi chamado
  const pediram = (q.data ?? []).filter(daLoja(loja)).filter((t) => t.situacao === 'pedido' || t.dist_km !== null), novos = pediram.filter((t) => t.situacao === 'pedido').sort((a, b) => a.criado_em.localeCompare(b.criado_em))
  const vistos = pediram.filter((t) => t.situacao !== 'pedido').sort((a, b) => b.criado_em.localeCompare(a.criado_em)).slice(0, 60)
  const id = p.get('turno'), direto = pediram.find((t) => t.id === id), lista = aba === 'novo' ? novos : vistos, sel = direto ?? lista[0]
  const ver = (t: string | null) => setP(t ? { turno: t } : {}, { replace: true })
  return (<>
    <Topo titulo="Candidatos" sub="Aprove quem vem. A diária fica reservada na hora." />
    <Abas rotulo="Candidatos" atual={aba} muda={(a) => { setAba(a); ver(null) }} itens={[['novo', 'Para responder', novos.length], ['visto', 'Respondidos']]} />
    <Estado q={q} alto={72}>{() => sel ? <div className={`mestre ${direto ? 'com-detalhe' : ''}`}>
      <div className="cartao pessoas">{lista.length ? lista.map((t) => <button key={t.id} aria-current={t.id === sel.id} onClick={() => ver(t.id)}><Avatar nome={t.trabalhador.nome} foto={t.trabalhador.foto_path} t={44} /><span><strong>{t.trabalhador.nome}</strong><small>{t.categoria}, {dia(t.inicio)}</small></span>{t.situacao === 'pedido' ? <Nota n={t.trabalhador.nota} /> : <Etiqueta cor={COR_TURNO[t.situacao]}>{t.situacao === 'recusado' ? 'Recusado' : ROTULO_TURNO[t.situacao]}</Etiqueta>}</button>) : <p className="ap">Ninguém nesta lista.</p>}</div>
      <Detalhe key={sel.id} t={sel} voltar={() => ver(null)} />
    </div> : <div className="cartao"><Vazio img="chef" titulo={aba === 'novo' ? 'Tudo respondido' : 'Nenhum candidato respondido'}>{aba === 'novo' && 'Novos pedidos aparecem aqui assim que chegarem do app.'}</Vazio></div>}</Estado></>)
}
function Detalhe({ t, voltar }: { t: TurnoEmpresa; voltar: () => void }) {
  const { empresa, pode, depositar } = usePortal(), saldo = useSaldo().data, simulado = useConfig().data?.pagamentos_modo === 'simulado', w = t.trabalhador, [recusa, setRecusa] = useState(false)
  const decidir = useAcao((ok: boolean) => rpc('emp_decidir', { p_turno: t.id, p_aprova: ok }), { ok: (_, ok) => ok ? `${primeiroNome(w.nome)} foi aprovado(a) e já recebeu o aviso.` : 'Pedido recusado.', depois: () => { setRecusa(false); voltar() } })
  const favoritar = useAcao((on: boolean) => rpc('emp_favoritar', { p_empresa: empresa.id, p_trabalhador: w.id, p_on: on }))
  const novo = t.situacao === 'pedido', lim = novo && w.no_mes >= w.limite_mes, pobre = novo && !!saldo && saldo.disponivel < t.valor + t.adicional
  return (
    <section className="cartao pilha detalhe"><button className="lk volta so-cel" onClick={voltar}><ArrowLeft size={16} aria-hidden />Todos os candidatos</button>
      <Quem img={<Avatar nome={w.nome} foto={w.foto_path} t={64} />} nome={<span className="nomao">{w.nome} {w.pro && <Etiqueta cor="ok">Pro</Etiqueta>}</span>} sub={<><Nota n={w.nota} /> · pediu {faz(t.criado_em)}{t.dist_km !== null && ` · a ${km(t.dist_km)} da loja`}</>}><button className="ico coracao" aria-pressed={w.favorito} aria-label={w.favorito ? 'Tirar dos favoritos' : 'Favoritar'} disabled={favoritar.isPending} onClick={() => favoritar.mutate(!w.favorito)}><Heart size={22} /></button></Quem>
      <div className="para-vaga"><div><small>Vaga</small><strong>{t.categoria}</strong><span>{quando(t)}, {t.loja}</span></div><div><small>Você paga</small><strong>{reais(t.valor + t.adicional)}</strong><span>recebe {reais(t.liquido)}{t.adicional > 0 && `, adicional Pro ${reais(t.adicional)}`}</span></div></div>
      <div className="g3 tres"><Kpi rotulo="Turnos no Vrau" valor={w.turnos} /><Kpi rotulo="Faltas" valor={w.faltas} /><Kpi rotulo="Com você no mês" valor={`${w.no_mes} de ${w.limite_mes}`} /></div>
      {lim && <Alerta>Este profissional já chegou ao limite de {w.limite_mes} turnos no mês com a sua empresa.</Alerta>}
      {pobre && <Alerta acao={pode.dinheiro ? <Botao pequeno tipo="claro" onClick={depositar}>Fazer depósito</Botao> : undefined}>Seu saldo disponível é {reais(saldo.disponivel)} e são necessários {reais(t.valor + t.adicional)}.{!pode.dinheiro && ' Peça um depósito a quem cuida do financeiro.'}</Alerta>}
      {t.recado && <blockquote><small>Recado</small>{t.recado}</blockquote>}
      <div><div className="secao" style={{ margin: '0 0 10px' }}><h2>Currículo</h2>{t.pede_curriculo && <Etiqueta cor="espera">Vaga pede análise</Etiqueta>}</div><Curriculo t={w} /></div>
      {w.favoritou_empresa && <Etiqueta cor="info">Favoritou sua empresa</Etiqueta>}
      {novo ? <div className="chips decide"><Botao ocupado={decidir.isPending && decidir.variables === true} disabled={lim || pobre || decidir.isPending} onClick={() => decidir.mutate(true)}>{t.pede_curriculo ? 'Aprovar currículo e confirmar' : 'Aprovar'}</Botao><Botao tipo="claro" disabled={decidir.isPending} onClick={() => setRecusa(true)}>Recusar</Botao><span className="ap">Ao aprovar, {reais(t.valor + t.adicional)} ficam reservados{simulado && ' (simulado)'}.</span></div> : <Etiqueta cor={COR_TURNO[t.situacao]}>{ROTULO_TURNO[t.situacao]}</Etiqueta>}
      {recusa && <Confirmar titulo={`Recusar ${primeiroNome(w.nome)}?`} acao="Recusar pedido" perigo ocupado={decidir.isPending} fechar={() => setRecusa(false)} confirma={() => decidir.mutate(false)}><p>O profissional recebe um aviso de que a empresa escolheu outra pessoa. A vaga continua aberta.</p></Confirmar>}
    </section>)
}
