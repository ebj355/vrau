import { useState } from 'react'
import { Plus } from 'lucide-react'
import { dia, quando, reais, type VagaEmpresa } from '../contrato'
import { diaHora, plural } from '../lib/formato'
import { useAcao, useConfig, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { Banner } from '../tipos'
import { Alerta, Botao, Esqueleto, Estado, Etiqueta, Linha, Topo, Vazio } from '../ui/Basicos'
import { Escolha } from '../ui/Campos'
import { Janela } from '../ui/Janela'
import { Tabela } from '../ui/Tabela'
import { usePortal, useSaldo, useVagas } from './contexto'
import { PreviaApp } from './PreviaApp'

const situacao = (b: Banner) => b.no_ar ? <Etiqueta cor="ok">No ar</Etiqueta> : b.situacao === 'em_analise' ? <Etiqueta cor="espera">Em análise</Etiqueta> : b.situacao === 'recusado' ? <Etiqueta cor="nao">Não aprovado</Etiqueta> : <Etiqueta>Encerrado</Etiqueta>
export default function Divulgacao() {
  const { empresa, pode, liberada } = usePortal(), cfg = useConfig().data, q = useRpc<Banner[]>('emp_banners', { p_empresa: empresa.id }, { vivo: true }), [cria, setCria] = useState<'' | 'pequeno' | 'grande'>('')
  const ex = cfg?.categorias.find((c) => c.id === 'atendente') ?? cfg?.categorias[0]
  return (<><Topo titulo="Divulgação" sub="Toda vaga já aparece de graça na lista. Banner é para quem quer mais destaque.">{pode.vagas && <Botao icone={<Plus size={18} aria-hidden />} disabled={!liberada} onClick={() => setCria('grande')}>Criar banner</Botao>}</Topo>
    {cfg ? <div className="g2">{([['pequeno', cfg.banner_pequeno_dia, 'Quadrado na vitrine "Em destaque" do app.'], ['grande', cfg.banner_grande_dia, 'Faixa no início, no meio da lista e na busca.']] as const).map(([k, p, d]) => <section className="cartao pilha formato" key={k}><div><h2>Banner {k}</h2><p className="ap">{d}</p></div><div className="palco"><PreviaApp forma={k} cat={ex} empresa={empresa.nome_fantasia} logo={empresa.logo_path} liquido={15000 - Math.round(150 * cfg.taxa_pct)} linha="" /></div><div className="secao" style={{ margin: 0 }}><span><strong className="preco">{reais(p)}</strong> por dia</span>{pode.vagas && <Botao pequeno tipo="claro" disabled={!liberada} onClick={() => setCria(k)}>Usar este</Botao>}</div></section>)}</div> : <Esqueleto linhas={2} alto={200} />}
    <p className="ap" style={{ marginTop: 10 }}>Exemplo de aparência. O valor mostrado é o que o profissional recebe na sua vaga.</p>
    <h2 className="secao">Seus banners</h2>
    <Estado q={q}>{(l) => <Tabela legenda="Banners" linhas={l} chave={(b) => b.id} vazio={<Vazio img="sino" titulo="Nenhum banner ainda">Escolha uma vaga aberta e coloque em destaque.</Vazio>} colunas={[
      { t: 'Banner', r: (b) => <div><strong>{b.titulo}</strong><div className="ap">Turno {diaHora(b.vaga_inicio)}</div>{b.motivo && <div className="erro">{b.motivo}</div>}</div> }, { t: 'Tamanho', r: (b) => b.tamanho === 'grande' ? 'Grande' : 'Pequeno' },
      { t: 'Período', r: (b) => <span className="nw">{b.inicio && b.fim ? `${dia(b.inicio).slice(4)} a ${dia(b.fim).slice(4)}` : plural(b.dias, 'dia', 'dias')}</span> }, { t: 'Valor', dir: true, r: (b) => reais(b.valor) }, { t: 'Vistas', dir: true, r: (b) => b.vistas }, { t: 'Toques', dir: true, r: (b) => b.toques }, { t: 'Situação', r: situacao }]} />}</Estado>
    {cria && <NovoBanner inicial={cria} fechar={() => setCria('')} />}</>)
}
function NovoBanner({ inicial, fechar }: { inicial: 'pequeno' | 'grande'; fechar: () => void }) {
  const q = useVagas(), cfg = useConfig().data, { empresa, pode, criarVaga, depositar } = usePortal(), saldo = useSaldo().data, [tam, setTam] = useState(inicial), [dias, setDias] = useState(3), [vaga, setVaga] = useState('')
  const criar = useAcao((v: VagaEmpresa) => rpc('emp_criar_banner', { p_vaga: v.id, p_tamanho: tam, p_dias: dias }), { ok: 'Banner enviado para aprovação.', depois: fechar })
  const total = cfg ? dias * (tam === 'grande' ? cfg.banner_grande_dia : cfg.banner_pequeno_dia) : 0
  return <Janela titulo="Criar banner" sub="Ele entra no ar depois da aprovação da equipe Vrau." fechar={fechar}><Estado q={q}>{(l) => {
    const livres = l.filter((v) => v.aba === 'aberta' && !v.banner && v.banner_situacao !== 'em_analise').reverse(), v = livres.find((x) => x.id === vaga) ?? livres[0]
    if (!v) return <Vazio titulo="Nenhuma vaga disponível">Todas as vagas abertas já têm banner ou você ainda não publicou.<br /><Botao onClick={() => { fechar(); criarVaga() }}>Criar vaga</Botao></Vazio>
    return <div className="pilha"><Escolha rotulo="Vaga" value={v.id} opcoes={livres.map((x) => [x.id, `${x.categoria}, ${quando(x)}, ${x.loja}`])} onChange={(e) => setVaga(e.target.value)} />
      <div className="chips" role="group" aria-label="Tamanho">{(['pequeno', 'grande'] as const).map((k) => <button key={k} className="chip" aria-pressed={k === tam} onClick={() => setTam(k)}>{k === 'grande' ? 'Grande' : 'Pequeno'}</button>)}</div><div className="chips" role="group" aria-label="Dias">{[1, 3, 7].map((d) => <button key={d} className="chip" aria-pressed={d === dias} onClick={() => setDias(d)}>{plural(d, 'dia', 'dias')}</button>)}</div>
      <div className="palco"><PreviaApp forma={tam} cat={cfg?.categorias.find((c) => c.id === v.categoria_id)} empresa={empresa.nome_fantasia} logo={empresa.logo_path} liquido={v.liquido} linha="" /></div>
      <Linha r="Total, reservado agora">{reais(total)}</Linha>{saldo && saldo.disponivel < total && <Alerta acao={pode.dinheiro ? <Botao pequeno tipo="claro" onClick={depositar}>Depositar</Botao> : undefined}>Seu saldo disponível é {reais(saldo.disponivel)}.</Alerta>}
      <Botao ocupado={criar.isPending} disabled={!!saldo && saldo.disponivel < total} onClick={() => criar.mutate(v)}>Enviar para aprovação</Botao></div> }}</Estado></Janela>
}
