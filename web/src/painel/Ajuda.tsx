import { useState } from 'react'
import { reais, type Chamado } from '../contrato'
import { faz, plural } from '../lib/formato'
import { useAcao, useConfig, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { Botao, Estado, Etiqueta, Topo } from '../ui/Basicos'
import { Area } from '../ui/Campos'
import { usePortal, useSaldo, useTurnos } from './contexto'

export default function Ajuda() {
  const { empresa } = usePortal(), c = useConfig().data, saldo = useSaldo().data, turnos = useTurnos().data ?? [], q = useRpc<Chamado[]>('meus_chamados', { p_lado: 'E' }, { vivo: true }), [t, setT] = useState('')
  const enviar = useAcao(() => rpc('chamado_criar', { p_lado: 'E', p_texto: t, p_empresa: empresa.id }), { ok: 'Mensagem enviada. A resposta aparece aqui.', depois: () => setT('') })
  const resolveu = useAcao(({ id, ok }: { id: string; ok: boolean }) => rpc('chamado_resolveu', { p_id: id, p_ok: ok }), { ok: (_, a) => a.ok ? 'Que bom ter ajudado.' : 'Seu pedido voltou para a equipe.' })
  const travados = turnos.filter((x) => x.situacao === 'em_analise').length, conf = turnos.filter((x) => x.situacao === 'confirmado').length
  const perg: [string, string][] = c ? [
    ['Como estão meus pagamentos?', `${saldo ? `Seu saldo disponível é ${reais(saldo.disponivel)} e há ${reais(saldo.reservado)} reservados. ` : ''}Você tem ${plural(conf, 'turno confirmado', 'turnos confirmados')} e ${plural(travados, 'turno em análise', 'turnos em análise')}.${c.pagamentos_modo === 'simulado' ? ' Os valores são simulados.' : ''}`],
    ['Como funciona a cobrança?', `Você deposita na carteira. Ao aprovar alguém, a diária fica reservada. Ao concluir o turno, o profissional recebe o valor que estava na vaga e o Vrau fica com a taxa de ${String(c.taxa_pct).replace('.', ',')}%, já incluída no total que você definiu. Se você não concluir em ${c.horas_confirmar} horas depois do fim, o sistema conclui sozinho.`],
    ['O que é vaga só Pro?', `Só profissionais Pro veem a vaga, e você pode convidar quem está perto em Vagas, no botão Chamar Pro. Custa mais ${reais(c.adicional_pro)} por pessoa confirmada.`],
    ['Para que serve o código?', 'Na chegada, peça o código do profissional e mostre o da sua empresa. O turno só inicia se conferir. Se não bater, não libere a entrada.'],
    ['Qual é o limite por profissional?', `Cada profissional faz até ${c.limite_turnos_mes} turnos por mês com a sua empresa, somando todas as lojas.`],
    ['O profissional faltou ou saiu antes', `Sem aviso de chegada em ${c.minutos_falta} minutos, a falta é registrada e a diária volta ao saldo. Se ele saiu no meio, abra o turno em Turnos e use "Relatar problema": o valor fica travado até a análise.`],
    ['Posso cancelar um turno?', `Sim, antes da chegada e do início. Cancelar com menos de ${c.horas_cancel_tardio} horas fica registrado. A diária volta ao saldo.`],
  ] : []
  return (<><Topo titulo="Ajuda" /><div className="g2 ajuda">
    <section className="cartao"><h2>Dúvidas rápidas</h2><div className="duvidas-p">{perg.map(([p, r]) => <details key={p}><summary>{p}</summary><p>{r}</p></details>)}</div></section>
    <section className="cartao pilha"><h2>Falar com uma pessoa</h2><Estado q={q} linhas={2}>{(l) => <>{l.length > 0 && <div className="bolhas alta">{l.map((x) => <div key={x.id} className="chamado"><div className="bolha eu"><p>{x.texto}</p><small>{faz(x.criado_em)}</small></div>{x.resposta ? <><div className="bolha"><small>Equipe Vrau</small><p>{x.resposta}</p></div>{x.resolveu === null ? <div className="chips"><span className="ap">Resolveu?</span><Botao pequeno tipo="claro" disabled={resolveu.isPending} onClick={() => resolveu.mutate({ id: x.id, ok: true })}>Sim</Botao><Botao pequeno tipo="claro" disabled={resolveu.isPending} onClick={() => resolveu.mutate({ id: x.id, ok: false })}>Não</Botao></div> : <Etiqueta cor={x.resolveu ? 'ok' : 'espera'}>{x.resolveu ? 'Resolvido' : 'De volta com a equipe'}</Etiqueta>}</> : <Etiqueta cor="espera">Aguardando resposta</Etiqueta>}</div>)}</div>}
      <form className="pilha" onSubmit={(e) => { e.preventDefault(); enviar.mutate() }}><Area rotulo="Sua mensagem" rows={4} maxLength={2000} value={t} placeholder="Conte o que você precisa" onChange={(e) => setT(e.target.value)} /><Botao type="submit" ocupado={enviar.isPending} disabled={t.trim().length < 5}>Enviar para a equipe</Botao></form></>}</Estado></section></div></>)
}
