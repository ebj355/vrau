import { useState } from 'react'
import { horario, dia, km, reais, ROTULO_TURNO } from '../contrato'
import { diaHora, faz } from '../lib/formato'
import { useAcao, useConfig, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { OcorrenciaAdmin } from '../tipos'
import { Abas, Alerta, Botao, Estado, Etiqueta, Linha, Topo, Vazio } from '../ui/Basicos'
import { Area } from '../ui/Campos'
import { Confirmar, Janela } from '../ui/Janela'
import { Arquivo } from './Documento'

export default function Ocorrencias() {
  const q = useRpc<OcorrenciaAdmin[]>('adm_ocorrencias', {}, { vivo: true }), [aba, setAba] = useState<'aberta' | 'resolvida'>('aberta'), [sel, setSel] = useState('')
  const lista = q.data?.filter((o) => o.situacao === aba) ?? [], o = q.data?.find((x) => x.id === sel)
  return (<><Topo titulo="Ocorrências" sub="Leia os dois lados antes de decidir. A decisão move o dinheiro travado." /><Abas rotulo="Situação" atual={aba} muda={setAba} itens={[['aberta', 'Abertas', q.data?.filter((x) => x.situacao === 'aberta').length], ['resolvida', 'Resolvidas']]} />
    <Estado q={q} alto={72}>{() => lista.length ? <div className="cartao pessoas grande">{lista.map((x) => <button key={x.id} onClick={() => setSel(x.id)}><span><strong>{x.titulo}</strong><small>{x.trabalhador} e {x.empresa}, {x.categoria}, {faz(x.criado_em)}</small></span>{x.grave && <Etiqueta cor="nao">Grave</Etiqueta>}{x.situacao === 'aberta' ? <Etiqueta cor={x.relato_t && x.relato_e ? 'ok' : 'espera'}>{x.relato_t && x.relato_e ? 'Dois relatos' : 'Falta um relato'}</Etiqueta> : <Etiqueta>{x.acordo ? 'Acordo' : 'Decidida'}: {x.pct}%</Etiqueta>}</button>)}</div> : <div className="cartao"><Vazio img="trofeu" titulo={aba === 'aberta' ? 'Nenhuma ocorrência aberta' : 'Nada resolvido ainda'} /></div>}</Estado>
    {o && <Caso key={o.id} o={o} fechar={() => setSel('')} />}</>)
}
function Caso({ o, fechar }: { o: OcorrenciaAdmin; fechar: () => void }) {
  const [pct, setPct] = useState(o.sugerido), [t, setT] = useState(''), [conf, setConf] = useState(false), sim = useConfig().data?.pagamentos_modo === 'simulado'
  const decidir = useAcao(() => rpc('adm_decidir_ocorrencia', { p_id: o.id, p_pct: pct, p_decisao: t }), { ok: 'Decisão registrada. Os dois lados foram avisados.', depois: () => { setConf(false); fechar() } })
  const bruto = Math.round((o.valor * pct) / 100), taxaPct = Math.round(((o.valor - o.liquido) / o.valor) * 1e4) / 100, taxa = Math.round((bruto * taxaPct) / 100), pago = o.situacao_turno === 'concluido', travado = o.situacao_turno === 'em_analise'
  const lado = (r: string, relato: string, prova: string | null, bo: string, abriu: boolean) => <section className="cartao pilha junta"><div className="secao" style={{ margin: 0 }}><h3>{r}</h3>{abriu && <Etiqueta>Abriu</Etiqueta>}</div><p className={relato ? 'linhas' : 'ap'}>{relato || 'Ainda não respondeu.'}</p>{bo && <p><strong>Boletim:</strong> {bo}</p>}{prova ? <Arquivo path={prova} nome={`Prova: ${r}`} /> : <small className="ap">Sem anexo</small>}</section>
  const efeito = <div className="efeito"><Linha r="Profissional recebe"><strong>{pago ? 'Já foi pago' : reais(bruto - taxa)}</strong></Linha>{!pago && <><Linha r="Taxa do Vrau">{reais(taxa)}</Linha>{o.adicional > 0 && <Linha r="Adicional Pro">{reais(bruto > 0 ? o.adicional : 0)}</Linha>}<Linha r={travado ? 'Volta ao saldo da empresa' : 'Sai do saldo da empresa'}>{reais(travado ? o.valor - bruto + (bruto > 0 ? 0 : o.adicional) : bruto + (bruto > 0 ? o.adicional : 0))}</Linha></>}</div>
  return <Janela gaveta larga titulo={o.titulo} sub={`${o.categoria}, ${dia(o.inicio)}, ${horario(o)}`} fechar={fechar}><div className="pilha">
    <div className="chips">{o.grave && <Etiqueta cor="nao">Caso grave</Etiqueta>}<Etiqueta>{ROTULO_TURNO[o.situacao_turno]}</Etiqueta><span className="ap">{Date.parse(o.prazo) > Date.now() ? `O outro lado pode responder até ${diaHora(o.prazo)}` : 'O prazo de resposta terminou'}</span></div>
    <div className="g2">{lado(o.trabalhador, o.relato_t, o.prova_t, o.bo_t, o.aberta_por === 'T')}{lado(o.empresa, o.relato_e, o.prova_e, o.bo_e, o.aberta_por === 'E')}</div>
    <div className="g2"><section><h2>Horários</h2><Linha r="Combinado">{horario(o)}</Linha><Linha r="Chegada">{o.chegada_em ? `${diaHora(o.chegada_em)}${o.chegada_dist_m !== null ? `, a ${km(o.chegada_dist_m / 1000)}` : ''}` : 'Sem registro'}</Linha><Linha r="Início">{o.inicio_em ? diaHora(o.inicio_em) : 'Sem registro'}</Linha><Linha r="Saída">{o.saida_em ? diaHora(o.saida_em) : 'Sem registro'}</Linha></section>
      <section><h2>Conversa do turno</h2>{o.mensagens.length ? <div className="bolhas baixa">{o.mensagens.map((m, i) => <div key={i} className={`bolha ${m.autor === 'E' ? 'eu' : ''}`}><small>{m.autor === 'E' ? o.empresa : o.trabalhador}, {diaHora(m.criado_em)}</small><p>{m.texto}</p></div>)}</div> : <p className="ap">Não houve mensagens.</p>}</section></div>
    {o.situacao === 'resolvida' ? <Alerta cor="ok"><strong>{o.acordo ? 'Acordo' : 'Decisão'}: {o.pct}% da diária.</strong> {o.decisao}{o.resolvida_em && ` (${diaHora(o.resolvida_em)})`}</Alerta> : <section className="passo-turno"><h2>Decidir</h2><p className="ap">Diária de {reais(o.valor)}. Sugestão para este caso: {o.sugerido}%.{sim && ' Valores simulados.'}</p>
      <label className="regua"><span>Parte da diária para o profissional</span><strong>{pct}%</strong><input type="range" min={0} max={100} step={5} value={pct} onChange={(e) => setPct(Number(e.target.value))} /></label><div className="chips">{[0, 25, 50, 75, 100].map((p) => <button key={p} className="chip" aria-pressed={pct === p} onClick={() => setPct(p)}>{p}%</button>)}</div>
      {efeito}{pago && <Alerta>Este turno já foi pago. A decisão fica registrada, mas o dinheiro não muda.</Alerta>}<Area rotulo="Explique a decisão (os dois lados vão ler)" maxLength={1000} value={t} onChange={(e) => setT(e.target.value)} /><Botao disabled={t.trim().length < 10} onClick={() => setConf(true)}>Revisar e decidir</Botao></section>}
  </div>{conf && <Confirmar titulo={`Decidir por ${pct}%?`} acao="Confirmar decisão" ocupado={decidir.isPending} fechar={() => setConf(false)} confirma={() => decidir.mutate()}>{efeito}<p>{t}</p><p className="ap">Isso não pode ser desfeito.</p></Confirmar>}</Janela>
}
