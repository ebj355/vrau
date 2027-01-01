import { useState } from 'react'
import { Link } from 'react-router-dom'
import { diaHora } from '../lib/formato'
import { dia, hora, horario, km, primeiroNome, reais, ROTULO_TURNO, type TurnoEmpresa } from '../contrato'
import { useAcao, useConfig } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { Abas, Alerta, Avatar, Botao, Estrelas, Etiqueta, Linha, Nota, Quem } from '../ui/Basicos'
import { Area, Campo } from '../ui/Campos'
import { Confirmar, Janela } from '../ui/Janela'
import { so } from '../lib/formato'
import { comecaEmBreve, usePortal } from './contexto'
import { Conversa } from './Conversa'
import { COR_TURNO } from './ListaTurnos'
import { Ocorrencia } from './Ocorrencia'

type Ver = 'turno' | 'conversa' | 'ocorrencia'
export function TurnoAberto({ t, ver, fechar }: { t: TurnoEmpresa; ver: string; fechar: () => void }) {
  const { pode } = usePortal(), [aba, setAba] = useState<Ver>(ver === 'conversa' || ver === 'ocorrencia' ? ver : 'turno')
  const conversa = pode.vagas && !['pedido', 'convite', 'recusado', 'expirado'].includes(t.situacao), relata = pode.vagas && (!!t.ocorrencia || ['em_turno', 'concluido', 'falta', 'cancelado_empresa'].includes(t.situacao) || (t.situacao === 'confirmado' && Date.now() >= Date.parse(t.inicio) - 36e5))
  const abas: [Ver, string, number?][] = [['turno', 'Turno'], ...(conversa ? [['conversa', 'Conversa', t.mensagens_novas] as [Ver, string, number]] : []), ...(relata ? [['ocorrencia', t.ocorrencia ? 'Ocorrência' : 'Relatar problema'] as [Ver, string]] : [])]
  return (
    <Janela gaveta titulo={`${t.categoria}, ${dia(t.inicio)}`} sub={`${horario(t)}, ${t.loja}`} fechar={fechar}>
      <div className="secao" style={{ marginTop: 0 }}><Quem img={<Avatar nome={t.trabalhador.nome} foto={t.trabalhador.foto_path} t={52} />} nome={t.trabalhador.nome} sub={<Nota n={t.trabalhador.nota} />} /><Etiqueta cor={COR_TURNO[t.situacao]}>{ROTULO_TURNO[t.situacao]}</Etiqueta></div>
      {abas.length > 1 && <Abas rotulo="Partes do turno" atual={aba} muda={setAba} itens={abas} />}
      {aba === 'conversa' && conversa ? <Conversa turno={t.id} nome={primeiroNome(t.trabalhador.nome)} /> : aba === 'ocorrencia' && relata ? <Ocorrencia t={t} /> : <Geral t={t} />}
    </Janela>)
}

function Geral({ t }: { t: TurnoEmpresa }) {
  const { pode } = usePortal(), simulado = useConfig().data?.pagamentos_modo === 'simulado', [conf, setConf] = useState<'' | 'concluir' | 'cancelar'>('')
  const concluir = useAcao(() => rpc('emp_concluir', { p_turno: t.id }), { ok: 'Turno concluído. Pagamento liberado.', depois: () => setConf('') })
  const cancelar = useAcao((m: string) => rpc('emp_cancelar_turno', { p_turno: t.id, p_motivo: m }), { ok: 'Turno cancelado. O profissional foi avisado.', depois: () => setConf('') })
  const fatos: [string, string | null][] = [['Pediu ou foi chamado', t.criado_em], ['Chegada', t.chegada_em], ['Início', t.inicio_em], ['Saída', t.saida_em], ['Conclusão', t.concluido_em]], cancela = ['convite', 'confirmado'].includes(t.situacao) && !t.chegada_em && Date.now() < Date.parse(t.inicio)
  return (
    <div className="pilha">
      {t.situacao === 'pedido' && pode.vagas && <Alerta acao={<Link className="bt cheio pq" to={`/painel/candidatos?turno=${t.id}`}>Responder</Link>}>Este pedido espera sua resposta.</Alerta>}
      {t.situacao === 'confirmado' && pode.vagas && (comecaEmBreve(t) ? <Identificar t={t} /> : <Alerta cor="info">{Date.now() < Date.parse(t.inicio) ? `A conferência do código abre 1 hora antes, às ${hora(new Date(Date.parse(t.inicio) - 36e5).toISOString())}.` : 'O horário terminou sem início. Use "Relatar problema".'}</Alerta>)}
      {t.situacao === 'em_turno' && pode.vagas && <div className="passo-turno"><h2>{t.saida_em ? 'O profissional registrou a saída' : 'Turno em andamento'}</h2><p>Quando o trabalho terminar, conclua para liberar {reais(t.liquido)} para {primeiroNome(t.trabalhador.nome)}{simulado && ' (pagamento simulado)'}.</p><Botao onClick={() => setConf('concluir')}>Concluir e pagar</Botao></div>}
      {t.situacao === 'em_analise' && <Alerta>O valor de {reais(t.valor + t.adicional)} está travado até a análise terminar. Veja a aba Ocorrência.</Alerta>}
      {['concluido', 'resolvido'].includes(t.situacao) && pode.vagas && (t.minha_nota === null ? <Avaliar t={t} /> : <div className="cartao"><h2>Sua avaliação</h2><Estrelas n={t.minha_nota} t={22} /></div>)}
      {t.nota_recebida && <div className="cartao"><h2>O que o profissional achou</h2><Estrelas n={t.nota_recebida.estrelas} t={20} />{t.nota_recebida.comentario && <p style={{ marginTop: 8 }}>{t.nota_recebida.comentario}</p>}</div>}
      {t.cancel_motivo && <Alerta cor="nao"><strong>Motivo:</strong> {t.cancel_motivo}{t.cancel_tardio && ' (cancelado em cima da hora)'}</Alerta>}
      <div><h2>Valores</h2><Linha r="Valor na vaga">{reais(t.liquido)}</Linha>{t.repasse ? <><Linha r="Você pagou">{reais(t.repasse.bruto + (t.repasse.bruto > 0 ? t.adicional : 0))}</Linha><Linha r="Taxa do Vrau">{reais(t.repasse.taxa)}</Linha>{t.adicional > 0 && <Linha r="Adicional Pro">{reais(t.adicional)}</Linha>}<Linha r="Profissional recebeu">{reais(t.repasse.liquido)} {t.repasse.situacao === 'pago' ? (t.repasse.modo === 'simulado' ? <Etiqueta cor="espera">simulado</Etiqueta> : <Etiqueta cor="ok">pago</Etiqueta>) : <Etiqueta cor="espera">a pagar</Etiqueta>}</Linha></> : <><Linha r="Taxa do Vrau">{reais(t.taxa)}</Linha>{t.adicional > 0 && <Linha r="Adicional Pro">{reais(t.adicional)}</Linha>}<Linha r="Você paga">{reais(t.valor + t.adicional)}</Linha></>}</div>
      <div><h2>Registros</h2><ol className="situacao">{fatos.map(([r, q]) => <li key={r} className={q ? 'ok' : ''}><span>{r}{r === 'Chegada' && t.chegada_dist_m !== null && <small> a {km(t.chegada_dist_m / 1000)} da loja</small>}</span><small>{q ? diaHora(q) : 'ainda não'}</small></li>)}</ol></div>
      {(t.requisitos || t.equipamentos) && <div><h2>Combinado na vaga</h2>{t.requisitos && <p>{t.requisitos}</p>}{t.equipamentos && <p>{t.equipamentos}</p>}</div>}
      {cancela && pode.vagas && <Botao tipo="claro" onClick={() => setConf('cancelar')}>{t.situacao === 'convite' ? 'Cancelar convite' : 'Cancelar turno'}</Botao>}
      {conf === 'concluir' && <Confirmar titulo="Concluir e pagar?" acao={`Pagar ${reais(t.valor + t.adicional)}`} ocupado={concluir.isPending} fechar={() => setConf('')} confirma={() => concluir.mutate()}><p>{reais(t.liquido)} vão para {t.trabalhador.nome} e {reais(t.taxa)} são a taxa do Vrau.{t.adicional > 0 && ` O adicional Pro é de ${reais(t.adicional)}.`}{simulado && ' Neste ambiente o pagamento é simulado.'}</p><p>Houve algum problema? Volte e use "Relatar problema" antes de pagar.</p></Confirmar>}
      {conf === 'cancelar' && <Confirmar titulo="Cancelar este turno?" acao="Cancelar turno" perigo ocupado={cancelar.isPending} fechar={() => setConf('')} confirma={(m) => cancelar.mutate(m)} motivo={{ rotulo: 'Motivo (o profissional vai ler)', sugestoes: ['Mudança na escala', 'Movimento menor que o esperado', 'A loja não vai abrir'] }}><p>{primeiroNome(t.trabalhador.nome)} será avisado(a). {t.situacao === 'confirmado' && `${reais(t.valor + t.adicional)} voltam para o seu saldo.`}</p></Confirmar>}
    </div>)
}
function Identificar({ t }: { t: TurnoEmpresa }) {
  const [cod, setCod] = useState(''), [erro, setErro] = useState('')
  const iniciar = useAcao(() => rpc<{ ok: boolean; mensagem?: string }>('emp_iniciar', { p_turno: t.id, p_codigo: cod }), { ok: (r) => r.ok ? 'Identidade conferida. Turno iniciado.' : undefined, depois: (r) => { if (!r.ok) { setErro(r.mensagem ?? ''); setCod('') } } })
  return (
    <form className="passo-turno" onSubmit={(e) => { e.preventDefault(); if (cod.length === 4) iniciar.mutate() }}>
      <h2>Identificar e iniciar</h2><ol><li>Peça o nome: <strong>{t.trabalhador.nome}</strong>.</li><li>Mostre ou diga o código da sua empresa:<b className="cod-emp">{t.cod_emp}</b></li><li>Digite o código que o profissional mostrar no app.</li></ol>
      <Campo rotulo="Código do profissional" className="codigo" inputMode="numeric" autoComplete="off" maxLength={4} value={cod} onChange={(e) => { setCod(so(e.target.value)); setErro('') }} erro={erro} />
      <Botao type="submit" ocupado={iniciar.isPending} disabled={cod.length !== 4}>Conferir e iniciar turno</Botao>
    </form>)
}
const TAGS = ['Pontual', 'Cuidado com o serviço', 'Boa comunicação', 'Trabalho em equipe', 'Aprende rápido']
function Avaliar({ t }: { t: TurnoEmpresa }) {
  const [n, setN] = useState(0), [tags, setTags] = useState<string[]>([]), [txt, setTxt] = useState('')
  const enviar = useAcao(() => rpc('avaliar', { p_turno: t.id, p_lado: 'E', p_estrelas: n, p_tags: tags, p_comentario: txt }), { ok: 'Avaliação enviada.' })
  return (
    <div className="passo-turno"><h2>Como foi o turno de {primeiroNome(t.trabalhador.nome)}?</h2>
      <div className="da-nota" role="radiogroup" aria-label="Nota">{[1, 2, 3, 4, 5].map((i) => <button key={i} type="button" role="radio" aria-checked={n === i} aria-label={i === 1 ? '1 estrela' : `${i} estrelas`} className={i <= n ? 'on' : ''} onClick={() => setN(i)}><svg viewBox="0 0 24 24" width="36" height="36" aria-hidden><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3-5.8 3 1.1-6.5L2.6 9.400l6.500-.9z" /></svg></button>)}</div>
      {n > 0 && <><div className="chips">{TAGS.map((x) => <button type="button" className="chip" key={x} aria-pressed={tags.includes(x)} onClick={() => setTags(tags.includes(x) ? tags.filter((y) => y !== x) : [...tags, x])}>{x}</button>)}</div><Area rotulo="Comentário (opcional)" maxLength={500} value={txt} onChange={(e) => setTxt(e.target.value)} /><Botao ocupado={enviar.isPending} onClick={() => enviar.mutate()}>Enviar avaliação</Botao></>}
    </div>)
}
