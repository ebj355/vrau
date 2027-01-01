import { useState } from 'react'
import { Download, Plus } from 'lucide-react'
import { diaISO, hora, reais } from '../contrato'
import { diaHora, dataBR } from '../lib/formato'
import { baixarCSV } from '../lib/csv'
import { useRpc } from '../lib/consultas'
import type { Deposito as TD, Financeiro as TF, Movimento } from '../tipos'
import { Alerta, Botao, Estado, Etiqueta, Kpi, Topo, Vazio } from '../ui/Basicos'
import { Tabela } from '../ui/Tabela'
import { usePortal } from './contexto'
import Deposito from './Deposito'

const TIPO: Record<string, [string, '' | 'ok' | 'espera' | 'info']> = { deposito: ['Entrada', 'ok'], reserva: ['Reservado', 'espera'], liberacao: ['Devolvido', 'ok'], pagamento: ['Pago', 'info'], banner_reserva: ['Reservado', 'espera'], banner: ['Pago', 'info'], banner_devolvido: ['Devolvido', 'ok'], adicional_pro: ['Pago', 'info'] }
const nomeMov = (m: Movimento) => m.descricao + (m.profissional ? `: ${m.profissional}` : '')
const sinal = (v: number) => (v > 0 ? '+ ' : '') + reais(v)
export default function Financeiro() {
  const { empresa, depositar } = usePortal(), q = useRpc<TF>('emp_financeiro', { p_empresa: empresa.id }, { vivo: true }), [dep, setDep] = useState<TD | null>(null), [quais, setQuais] = useState('')
  const exportar = (l: Movimento[]) => baixarCSV(`vrau-extrato-${diaISO()}.csv`, ['Data', 'Movimento', 'Função', 'Profissional', 'Situação', 'Saldo disponível (R$)', 'Reservado (R$)', 'Taxa Vrau (R$)', 'Profissional recebe (R$)'], l.map((m) => [`${dataBR(m.criado_em)} ${hora(m.criado_em).replace(/h$/, 'h00').replace('h', ':')}`, m.descricao, m.categoria, m.profissional, TIPO[m.tipo]?.[0] ?? m.tipo, m.disponivel, m.reservado, m.taxa, m.liquido]))
  return (<><Topo titulo="Financeiro">{q.data && <Botao tipo="claro" icone={<Download size={18} aria-hidden />} disabled={!q.data.extrato.length} onClick={() => exportar(q.data.extrato)}>Exportar CSV</Botao>}<Botao icone={<Plus size={18} aria-hidden />} disabled={q.data?.modo === 'desligado'} onClick={depositar}>Depositar</Botao></Topo>
    <Estado q={q} alto={110}>{(f) => { const l = f.extrato.filter((m) => !quais || m.tipo.startsWith(quais)); return <div className="pilha">
      {f.modo !== 'real' && <Alerta>{f.modo === 'simulado' ? <><strong>Pagamentos simulados.</strong> Os valores desta tela são de teste e nenhum dinheiro é movimentado.</> : <><strong>Pagamentos ainda não ativados.</strong> Você poderá depositar quando a instituição de pagamento estiver ligada.</>}</Alerta>}
      <div className="g4"><Kpi forte rotulo="Saldo disponível" valor={reais(f.disponivel)} sub={f.modo === 'simulado' ? 'simulado' : undefined} /><Kpi rotulo="Reservado ou travado" valor={reais(f.reservado)} sub="Diárias confirmadas e banners em análise" /><Kpi rotulo="Pago a profissionais" valor={reais(f.pago_profissionais)} /><Kpi rotulo="Taxas do Vrau" valor={reais(f.taxas)} sub={[f.banners && `Mais ${reais(f.banners)} em banners`, f.adicionais && `${reais(f.adicionais)} em adicional Pro`].filter(Boolean).join(', ') || undefined} /></div>
      {f.depositos_pendentes.map((d) => <Alerta key={d.id} cor="info" acao={<Botao pequeno tipo="claro" onClick={() => setDep(d)}>Continuar</Botao>}>Depósito {d.modo === 'simulado' && 'simulado '}de <strong>{reais(d.valor)}</strong> aguardando pagamento.</Alerta>)}
      <p className="ap">Ao aprovar um profissional, a diária sai do disponível e fica reservada. Quando o turno termina, o profissional recebe o valor anunciado na vaga e a taxa fica com o Vrau.</p>
      <div className="secao" style={{ margin: '8px 0 0' }}><h2>Extrato</h2><select style={{ width: 'auto' }} aria-label="Filtrar extrato" value={quais} onChange={(e) => setQuais(e.target.value)}><option value="">Todos os movimentos</option><option value="deposito">Depósitos</option><option value="reserva">Reservas</option><option value="pagamento">Pagamentos</option><option value="liberacao">Devoluções</option><option value="banner">Banners</option><option value="adicional">Adicional Pro</option></select></div>
      <Tabela legenda="Extrato" linhas={l} chave={(m) => m.id} vazio={<Vazio img="dinheiro" titulo="Nenhum movimento">{!quais && 'Seu extrato começa no primeiro depósito.'}</Vazio>} colunas={[
        { t: 'Movimento', r: (m) => <div><strong>{nomeMov(m)}</strong><div className="ap">{[diaHora(m.criado_em), m.categoria].filter(Boolean).join(', ')}</div></div> }, { t: 'Situação', r: (m) => <Etiqueta cor={TIPO[m.tipo]?.[1]}>{TIPO[m.tipo]?.[0] ?? m.tipo}</Etiqueta> },
        { t: 'Disponível', dir: true, r: (m) => m.disponivel ? <strong className={m.disponivel > 0 ? 'mais' : ''}>{sinal(m.disponivel)}</strong> : '' }, { t: 'Reservado', dir: true, r: (m) => m.reservado ? sinal(m.reservado) : '' },
        { t: 'Taxa Vrau', dir: true, r: (m) => m.taxa !== null && m.tipo === 'pagamento' ? reais(m.taxa) : '' }, { t: 'Profissional', dir: true, r: (m) => m.liquido !== null && m.tipo === 'pagamento' ? reais(m.liquido) : '' }]} />
      {f.extrato.length === 200 && <p className="ap">Mostrando os 200 movimentos mais recentes.</p>}</div> }}</Estado>
    {dep && <Deposito aberto={dep} fechar={() => setDep(null)} />}</>)
}
