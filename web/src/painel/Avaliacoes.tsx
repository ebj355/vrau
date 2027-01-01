import { useState } from 'react'
import { nota } from '../contrato'
import { dataBR, plural } from '../lib/formato'
import { useAcao, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { Avaliacoes as TA, AvaliacaoRecebida } from '../tipos'
import { Barras } from '../graficos/Graficos'
import { Abas, Botao, Estado, Estrelas, Topo, Vazio } from '../ui/Basicos'
import { Area } from '../ui/Campos'
import { usePortal } from './contexto'

const ordem = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 6)
export default function Avaliacoes() {
  const { empresa } = usePortal(), q = useRpc<TA>('emp_avaliacoes', { p_empresa: empresa.id }), [aba, setAba] = useState<'rec' | 'fei'>('rec')
  return (<><Topo titulo="Avaliações" sub="O que os profissionais dizem depois do turno. Aparece na página da sua empresa no app." />
    <Estado q={q} alto={140}>{(a) => <div className="pilha">
      {a.total > 0 && <><div className="g2"><section className="cartao media"><p className="notona">{nota(a.nota)}</p><Estrelas n={a.nota ?? 0} t={24} /><p className="ap">{plural(a.total, 'avaliação', 'avaliações')}</p></section><section className="cartao"><Barras itens={[5, 4, 3, 2, 1].map((e) => [e === 1 ? '1 estrela' : `${e} estrelas`, a.distribuicao[e] ?? 0])} /></section></div>
        <div className="g2"><section className="cartao"><h2>O que elogiam</h2>{ordem(a.tags_boas).length ? <Barras itens={ordem(a.tags_boas)} /> : <p className="ap">Sem dados ainda.</p>}</section><section className="cartao"><h2>O que melhorar</h2>{ordem(a.tags_ruins).length ? <Barras itens={ordem(a.tags_ruins)} cor="#B45309" /> : <p className="ap">Ninguém apontou problemas.</p>}</section></div></>}
      <div><Abas rotulo="Avaliações" atual={aba} muda={setAba} itens={[['rec', 'Recebidas', a.recebidas.length], ['fei', 'Feitas por você', a.feitas.length]]} />
        {aba === 'rec' ? a.recebidas.length ? <div className="pilha">{a.recebidas.map((x) => <Recebida key={x.id} a={x} />)}</div> : <div className="cartao"><Vazio img="trofeu" titulo="Nenhuma avaliação ainda">Elas chegam depois que o turno é concluído.</Vazio></div>
          : a.feitas.length ? <div className="cartao">{a.feitas.map((x) => <div className="aval" key={x.id}><div className="aval-topo"><strong>{x.nome}</strong><Estrelas n={x.estrelas} /><small>{dataBR(x.criado_em)}</small></div>{x.comentario && <p>{x.comentario}</p>}</div>)}</div> : <div className="cartao"><Vazio titulo="Você ainda não avaliou ninguém" /></div>}</div>
    </div>}</Estado></>)
}
function Recebida({ a }: { a: AvaliacaoRecebida }) {
  const { pode } = usePortal(), [abre, setAbre] = useState(false), [t, setT] = useState(a.resposta)
  const responder = useAcao(() => rpc('emp_responder_avaliacao', { p_id: a.id, p_texto: t }), { ok: 'Resposta publicada.', depois: () => setAbre(false) })
  return <article className="cartao aval"><div className="aval-topo"><strong>{a.nome}</strong><Estrelas n={a.estrelas} /><small>{dataBR(a.criado_em)}</small></div>{a.comentario && <p>{a.comentario}</p>}{a.tags.length > 0 && <p className="ap">{a.tags.join(', ')}</p>}
    {a.resposta && !abre && <blockquote><small>Sua resposta</small>{a.resposta}</blockquote>}
    {pode.vagas && (abre ? <div className="pilha junta"><Area rotulo="Sua resposta (pública no app)" maxLength={500} autoFocus value={t} onChange={(e) => setT(e.target.value)} /><div className="chips"><Botao pequeno ocupado={responder.isPending} disabled={!t.trim()} onClick={() => responder.mutate()}>Publicar</Botao><Botao pequeno tipo="claro" onClick={() => setAbre(false)}>Voltar</Botao></div></div> : <button className="lk" onClick={() => setAbre(true)}>{a.resposta ? 'Editar resposta' : 'Responder'}</button>)}</article>
}
