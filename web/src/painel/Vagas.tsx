import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { ChamarPro } from './ChamarPro'
import { dia, horario, reais, type VagaEmpresa } from '../contrato'
import { plural } from '../lib/formato'
import { useAcao, useConfig } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { Abas, Botao, Estado, Etiqueta, Funcao, Interruptor, Quem, Topo, Vazio } from '../ui/Basicos'
import { Confirmar } from '../ui/Janela'
import { Tabela, type Coluna } from '../ui/Tabela'
import { daLoja, usePortal, useVagas } from './contexto'

type Aba = VagaEmpresa['aba']
const sem = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const situacaoBanner = (v: VagaEmpresa) => v.banner ? <Etiqueta cor="ambar">Banner {v.banner}</Etiqueta> : v.banner_situacao === 'em_analise' ? <Etiqueta cor="espera">Banner em análise</Etiqueta> : v.banner_situacao === 'recusado' ? <Etiqueta cor="nao">Banner recusado</Etiqueta> : <Etiqueta>Lista grátis</Etiqueta>

export default function Vagas() {
  const { loja, pode, liberada, criarVaga } = usePortal(), q = useVagas(), cats = useConfig().data?.categorias
  const [aba, setAba] = useState<Aba>('aberta'), [busca, setBusca] = useState(''), [fun, setFun] = useState(''), [cancela, setCancela] = useState<VagaEmpresa | null>(null), [chamaPro, setChamaPro] = useState<VagaEmpresa | null>(null)
  const receber = useAcao(({ v, on }: { v: string; on: boolean }) => rpc('emp_vaga_receber', { p_vaga: v, p_on: on }), { ok: (_, a) => a.on ? 'A vaga voltou a aparecer no app.' : 'Vaga pausada. Ela não aparece mais no app.' })
  const cancelar = useAcao((m: string) => rpc('emp_cancelar_vaga', { p_vaga: cancela!.id, p_motivo: m }), { ok: 'Vaga cancelada. Quem estava nela foi avisado.', depois: () => setCancela(null) })
  const minhas = q.data?.filter(daLoja(loja)) ?? [], conta = (a: Aba) => minhas.filter((v) => v.aba === a).length
  const lista = minhas.filter((v) => v.aba === aba && (!fun || v.categoria_id === fun) && sem(`${v.categoria} ${v.loja} ${dia(v.inicio)}`).includes(sem(busca)))
  if (aba !== 'encerrada') lista.reverse()
  const acoes: Coluna<VagaEmpresa> = { t: '', dir: true, r: (v) => <div className="chips">{aba !== 'encerrada' && <Botao tipo="claro" pequeno onClick={() => setCancela(v)}>Cancelar</Botao>}<Botao tipo="claro" pequeno disabled={!liberada} onClick={() => criarVaga(v)}>Publicar de novo</Botao></div> }
  return (<>
    <Topo titulo="Vagas">{pode.vagas && <Botao icone={<Plus size={18} aria-hidden />} disabled={!liberada} onClick={() => criarVaga()}>Criar vaga</Botao>}</Topo>
    <Abas rotulo="Situação das vagas" atual={aba} muda={setAba} itens={[['aberta', 'Abertas', conta('aberta')], ['preenchida', 'Preenchidas', conta('preenchida')], ['encerrada', 'Encerradas']]} />
    <div className="filtros"><div className="busca"><Search size={18} aria-hidden /><input type="search" aria-label="Buscar vaga" placeholder="Buscar por função ou loja" value={busca} onChange={(e) => setBusca(e.target.value)} /></div><select aria-label="Função" value={fun} onChange={(e) => setFun(e.target.value)}><option value="">Todas as funções</option>{cats?.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></div>
    <Estado q={q} alto={72}>{() => <Tabela legenda="Vagas da empresa" linhas={lista} chave={(v) => v.id} vazio={busca || fun ? <Vazio titulo="Nada com esse filtro">Limpe a busca ou escolha outra função.</Vazio> : <Vazio img="loja" titulo={aba === 'aberta' ? 'Nenhuma vaga aberta' : aba === 'preenchida' ? 'Nenhuma vaga preenchida' : 'Nenhuma vaga encerrada'}>{aba === 'aberta' && 'Quando você publicar, ela aparece aqui e no app de quem está por perto.'}</Vazio>} colunas={[
      { t: 'Vaga', r: (v) => <Quem img={<Funcao cat={cats?.find((c) => c.id === v.categoria_id)} t={46} />} nome={v.categoria} sub={<>{v.loja}{v.so_pro && <> <Etiqueta cor="info">Só Pro</Etiqueta></>}{aba === 'aberta' && v.so_pro && pode.vagas && <><br /><button type="button" className="lk" disabled={!liberada} onClick={() => setChamaPro(v)}>Chamar Pro</button></>}</>} /> },
      { t: 'Quando', r: (v) => <div className="nw">{dia(v.inicio)}<div className="ap">{horario(v)}</div></div> },
      { t: 'Por pessoa', r: (v) => <div className="nw">{reais(v.valor)}<div className="ap">recebe {reais(v.liquido)}</div></div> },
      { t: 'Preenchimento', r: (v) => <div className="preenche"><span>{v.ocupadas} de {v.total}</span><i><b style={{ width: `${Math.min(100, (v.ocupadas / v.total) * 100)}%` }} /></i>{v.pedidos > 0 && <small>{plural(v.pedidos, 'pedido', 'pedidos')} para responder</small>}</div> },
      { t: 'Divulgação', r: (v) => v.situacao === 'cancelada' ? <Etiqueta cor="nao">Cancelada</Etiqueta> : situacaoBanner(v) },
      ...(aba === 'aberta' && pode.vagas ? [{ t: 'Recebendo', r: (v: VagaEmpresa) => <Interruptor rotulo={`Receber candidaturas para ${v.categoria}, ${dia(v.inicio)}`} on={v.situacao === 'aberta'} ocupado={receber.isPending} muda={(on) => receber.mutate({ v: v.id, on })} /> }] : []),
      ...(pode.vagas ? [acoes] : []),
    ]} />}</Estado>
    {chamaPro && <ChamarPro v={chamaPro} fechar={() => setChamaPro(null)} />}
    {cancela && <Confirmar titulo="Cancelar esta vaga?" acao="Cancelar vaga" perigo ocupado={cancelar.isPending} fechar={() => setCancela(null)} confirma={(m) => cancelar.mutate(m)} motivo={{ rotulo: 'Motivo (o profissional vai ler)', sugestoes: ['Mudança na escala', 'Movimento menor que o esperado', 'Publiquei com dados errados'] }}>
      <p><strong>{cancela.categoria}</strong>, {dia(cancela.inicio)}, {horario(cancela)}. {cancela.ocupadas ? `${plural(cancela.ocupadas, 'profissional confirmado será avisado e a diária volta', 'profissionais confirmados serão avisados e as diárias voltam')} para o seu saldo.` : 'Ninguém está confirmado nela.'}{cancela.banner && ' O banner no ar não é devolvido.'}</p></Confirmar>}
  </>)
}
