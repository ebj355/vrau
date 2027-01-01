import { useState } from 'react'
import { reais } from '../contrato'
import { useAcao, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { ConfigAdmin } from '../tipos'
import { Alerta, Botao, Estado, Funcao, Interruptor, Linha, Topo } from '../ui/Basicos'
import { Campo, CampoReais } from '../ui/Campos'
import { Confirmar } from '../ui/Janela'

const NUM = { taxa_pct: ['Taxa por turno (%)', 'De 0 a 50. Vale para vagas publicadas a partir de agora.'], taxa_pro_pct: ['Taxa de quem é Pro (%)', 'Nunca passa da taxa padrão. O profissional Pro recebe a diferença.'], pro_min_turnos: ['Turnos para virar Pro', 'Concluídos, em qualquer empresa.'], pro_min_nota: ['Nota mínima do Pro', 'De 1 a 5.'], pro_dias_sem_falta: ['Dias sem falta para ser Pro', ''], limite_turnos_mes: ['Turnos por mês com a mesma empresa', 'Por profissional, somando as lojas.'], horas_cancel_tardio: ['Horas para cancelamento em cima da hora', 'Abaixo disso, fica registrado.'], minutos_falta: ['Minutos até registrar falta', 'Sem aviso de chegada. Mínimo 5.'], raio_checkin_m: ['Distância máxima na chegada (metros)', 'Entre o celular e a loja.'], horas_confirmar: ['Horas até concluir sozinho', 'Depois do fim do turno, se a empresa não concluir.'] } as const
const DIN = { valor_hora_min: ['Valor mínimo por hora', 'O que aparece na vaga para o profissional.'], banner_pequeno_dia: ['Banner pequeno, por dia', ''], banner_grande_dia: ['Banner grande, por dia', ''], adicional_pro: ['Adicional Pro, por pessoa', 'Pago pela empresa em vaga só Pro.'] } as const
type K = keyof typeof NUM | keyof typeof DIN
export default function Regras() {
  const q = useRpc<ConfigAdmin>('adm_config'), ligar = useAcao(({ id, on }: { id: string; on: boolean }) => rpc('adm_categoria_ativa', { p_id: id, p_on: on }), { ok: (_, a) => a.on ? 'Função ligada.' : 'Função desligada.' })
  return (<><Topo titulo="Preços e regras" sub="Mudanças valem na hora para o app e o site e ficam na auditoria." /><Estado q={q} alto={120}>{(d) => <div className="pilha"><Form key={JSON.stringify(d.config)} c={d.config} />
    <section className="cartao"><h2>Funções</h2><p className="ap">Desligar esconde do app as vagas dessa função e impede novas. Turnos confirmados continuam.</p>{d.categorias.map((c) => <div className="linha-pessoa" key={c.id}><Funcao cat={c} t={40} /><span style={{ flex: 1 }}><strong>{c.nome}</strong>{(c.idade_min > 18 || c.exige_docs.length > 0) && <small className="ap"> {c.idade_min} anos ou mais, com documentos extras</small>}</span><Interruptor rotulo={`${c.nome} ativa`} on={c.ativa} ocupado={ligar.isPending} muda={(on) => ligar.mutate({ id: c.id, on })} /></div>)}</section></div>}</Estado></>)
}
function Form({ c }: { c: ConfigAdmin['config'] }) {
  const [v, setV] = useState<Record<K, string>>(() => Object.fromEntries([...Object.keys(NUM), ...Object.keys(DIN)].map((k) => [k, String(c[k as K])])) as Record<K, string>), [conf, setConf] = useState(false)
  const val = (k: K) => Number(v[k].replace(',', '.')), mudou = (Object.keys(v) as K[]).filter((k) => val(k) !== Number(c[k])), ruim = mudou.some((k) => v[k].trim() === '' || !Number.isFinite(val(k)) || val(k) < 0)
  const salvar = useAcao(() => rpc('adm_config_salvar', { p: Object.fromEntries(mudou.map((k) => [k, val(k)])) }), { ok: 'Regras atualizadas.', depois: () => setConf(false) })
  const mostra = (k: K, x: number) => (k in DIN ? reais(x) : String(x).replace('.', ',')), nome = (k: K) => ({ ...NUM, ...DIN })[k][0]
  return <section className="cartao pilha"><h2>Valores</h2><div className="g3">{(Object.keys(DIN) as (keyof typeof DIN)[]).map((k) => <CampoReais key={k} rotulo={DIN[k][0]} dica={DIN[k][1] || undefined} valor={val(k)} muda={(n) => setV({ ...v, [k]: String(n) })} />)}{(Object.keys(NUM) as (keyof typeof NUM)[]).map((k) => <Campo key={k} rotulo={NUM[k][0]} dica={NUM[k][1]} inputMode="decimal" value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value.replace(['taxa_pct', 'taxa_pro_pct', 'pro_min_nota'].includes(k) ? /[^\d.,]/g : /\D/g, '') })} />)}</div>
    <Alerta cor="info"><strong>Pagamentos: {c.pagamentos_modo === 'simulado' ? 'simulados' : c.pagamentos_modo === 'real' ? 'reais' : 'desligados'}.</strong> O modo real só pode ser ligado depois de integrar a instituição de pagamento.</Alerta>
    <div><Botao disabled={!mudou.length || ruim} onClick={() => setConf(true)}>Revisar mudanças</Botao></div>
    {conf && <Confirmar titulo="Salvar novas regras?" acao="Salvar" ocupado={salvar.isPending} fechar={() => setConf(false)} confirma={() => salvar.mutate()}>{<div>{mudou.map((k) => <Linha key={k} r={nome(k)}>{mostra(k, Number(c[k]))} para {mostra(k, val(k))}</Linha>)}</div>}</Confirmar>}</section>
}
