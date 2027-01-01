import { useState } from 'react'
import { reais } from '../contrato'
import { diaHora, plural } from '../lib/formato'
import { useAcao, useConfig, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { BannerAdmin } from '../tipos'
import { Botao, Estado, Etiqueta, Topo, Vazio } from '../ui/Basicos'
import { Confirmar } from '../ui/Janela'
import { Tabela } from '../ui/Tabela'
import { PreviaApp } from '../painel/PreviaApp'

export default function Banners() {
  const q = useRpc<BannerAdmin[]>('adm_banners', {}, { vivo: true }), cats = useConfig().data?.categorias, [nega, setNega] = useState<BannerAdmin | null>(null)
  const decidir = useAcao(({ b, ok, m }: { b: string; ok: boolean; m?: string }) => rpc('adm_decidir_banner', { p_id: b, p_ok: ok, p_motivo: m ?? '' }), { ok: (_, a) => a.ok ? 'Banner no ar.' : 'Banner recusado e valor devolvido.', depois: () => setNega(null) })
  return (<><Topo titulo="Banners" sub="Confira se o anúncio combina com a vaga antes de aprovar." /><Estado q={q} alto={150}>{(l) => { const fila = l.filter((b) => b.situacao === 'em_analise'), resto = l.filter((b) => b.situacao !== 'em_analise'); return <>
    {fila.length ? <div className="cartoes largas">{fila.map((b) => <article key={b.id} className="cartao pilha"><div className="palco"><PreviaApp forma={b.tamanho} cat={cats?.find((c) => c.id === b.categoria_id)} empresa={b.empresa} logo={null} liquido={b.liquido} linha="" /></div><div><strong>{b.titulo}</strong><p className="ap">Banner {b.tamanho}, {plural(b.dias, 'dia', 'dias')}, {reais(b.valor)}. Turno {diaHora(b.vaga_inicio)}.</p></div><div className="chips"><Botao pequeno ocupado={decidir.isPending && decidir.variables.b === b.id && decidir.variables.ok} disabled={decidir.isPending} onClick={() => decidir.mutate({ b: b.id, ok: true })}>Aprovar</Botao><Botao pequeno tipo="claro" disabled={decidir.isPending} onClick={() => setNega(b)}>Recusar</Botao></div></article>)}</div> : <div className="cartao"><Vazio img="sino" titulo="Nenhum banner esperando" /></div>}
    <h2 className="secao">Já analisados</h2><Tabela legenda="Banners analisados" linhas={resto} chave={(b) => b.id} colunas={[{ t: 'Banner', r: (b) => <div><strong>{b.titulo}</strong><div className="ap">{diaHora(b.criado_em)}</div></div> }, { t: 'Tamanho', r: (b) => `${b.tamanho === 'grande' ? 'Grande' : 'Pequeno'}, ${plural(b.dias, 'dia', 'dias')}` }, { t: 'Valor', dir: true, r: (b) => reais(b.valor) }, { t: 'Vistas', dir: true, r: (b) => b.vistas }, { t: 'Toques', dir: true, r: (b) => b.toques }, { t: 'Situação', r: (b) => b.situacao === 'recusado' ? <Etiqueta cor="nao">Recusado</Etiqueta> : b.fim && Date.parse(b.fim) > Date.now() ? <Etiqueta cor="ok">Aprovado</Etiqueta> : <Etiqueta>Encerrado</Etiqueta> }]} /></> }}</Estado>
    {nega && <Confirmar titulo="Recusar banner?" acao="Recusar" perigo ocupado={decidir.isPending} fechar={() => setNega(null)} confirma={(m) => decidir.mutate({ b: nega.id, ok: false, m })} motivo={{ rotulo: 'Motivo (a empresa vai ler)' }}><p>{reais(nega.valor)} voltam para o saldo de {nega.empresa}.</p></Confirmar>}</>)
}
