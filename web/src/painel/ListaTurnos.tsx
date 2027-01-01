import { useNavigate } from 'react-router-dom'
import { ROTULO_TURNO, dia, hora, horario, reais, type SituacaoTurno, type TurnoEmpresa } from '../contrato'
import { Avatar, Botao, Estrelas, Etiqueta, Quem } from '../ui/Basicos'
import { Tabela } from '../ui/Tabela'
import { comecaEmBreve, usePortal } from './contexto'

export const COR_TURNO: Record<SituacaoTurno, '' | 'ok' | 'espera' | 'nao' | 'info'> = { pedido: 'espera', convite: 'espera', confirmado: 'ok', em_turno: 'info', em_analise: 'espera', concluido: '', resolvido: '', recusado: '', cancelado_trabalhador: 'nao', cancelado_empresa: 'nao', falta: 'nao', expirado: '' }
/** O próximo passo de cada turno, em uma palavra */
export const proximoPasso = (t: TurnoEmpresa) => t.situacao === 'pedido' ? 'Responder' : t.situacao === 'confirmado' && comecaEmBreve(t) ? 'Conferir código' : t.situacao === 'em_turno' ? 'Concluir' : t.situacao === 'em_analise' ? 'Ver análise' : ['concluido', 'resolvido'].includes(t.situacao) && t.minha_nota === null ? 'Avaliar' : ''

export function ListaTurnos({ turnos }: { turnos: TurnoEmpresa[] }) {
  const ir = useNavigate(), { pode } = usePortal(), abrir = (t: TurnoEmpresa) => ir(`/painel/turnos?turno=${t.id}`)
  return <Tabela legenda="Turnos" linhas={turnos} chave={(t) => t.id} abrir={abrir} colunas={[
    { t: 'Profissional', r: (t) => <Quem img={<Avatar nome={t.trabalhador.nome} foto={t.trabalhador.foto_path} />} nome={t.trabalhador.nome} sub={`${t.categoria}, ${t.loja}`} /> },
    { t: 'Quando', r: (t) => <div className="nw">{dia(t.inicio)}<div className="ap">{horario(t)}</div></div> },
    { t: 'Entrada', r: (t) => t.inicio_em ? hora(t.inicio_em) : t.chegada_em ? <span>chegou {hora(t.chegada_em)}</span> : <span className="ap">sem registro</span> },
    { t: 'Você paga', r: (t) => <div className="nw">{reais(t.repasse ? t.repasse.bruto + (t.repasse.bruto > 0 ? t.adicional : 0) : t.valor + t.adicional)}<div className="ap">recebe {reais(t.repasse?.liquido ?? t.liquido)}</div></div> },
    { t: 'Situação', r: (t) => <Etiqueta cor={COR_TURNO[t.situacao]}>{ROTULO_TURNO[t.situacao]}</Etiqueta> },
    { t: '', dir: true, r: (t) => { const p = pode.vagas ? proximoPasso(t) : ''; return <div className="chips">{t.minha_nota ? <Estrelas n={t.minha_nota} t={15} /> : null}<Botao pequeno tipo={p ? 'cheio' : 'claro'} onClick={() => abrir(t)}>{p || 'Ver'}{t.mensagens_novas > 0 && <span className="bolinha" aria-label={`${t.mensagens_novas} mensagens novas`}>{t.mensagens_novas}</span>}</Botao></div> } },
  ]} />
}
