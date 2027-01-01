import { useState } from 'react'
import { faz } from '../lib/formato'
import { useAcao, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import type { ChamadoAdmin } from '../tipos'
import { Abas, Botao, Estado, Etiqueta, Topo, Vazio } from '../ui/Basicos'
import { Area } from '../ui/Campos'

const espera = (c: ChamadoAdmin) => !c.resposta || c.resolveu === false
export default function Atendimento() {
  const q = useRpc<ChamadoAdmin[]>('adm_chamados', {}, { vivo: true }), [aba, setAba] = useState<'fila' | 'feito'>('fila'), lista = q.data?.filter((c) => espera(c) === (aba === 'fila')) ?? []
  return (<><Topo titulo="Atendimento" sub="Pedidos de ajuda do app e do portal." /><Abas rotulo="Chamados" atual={aba} muda={setAba} itens={[['fila', 'Para responder', q.data?.filter(espera).length], ['feito', 'Respondidos']]} /><Estado q={q} alto={140}>{() => lista.length ? <div className="pilha">{lista.map((c) => <Item key={c.id + (c.respondido_em ?? '')} c={c} />)}</div> : <div className="cartao"><Vazio img="cafe" titulo={aba === 'fila' ? 'Tudo respondido' : 'Nenhum chamado respondido'} /></div>}</Estado></>)
}
function Item({ c }: { c: ChamadoAdmin }) {
  const [t, setT] = useState(''), [abre, setAbre] = useState(espera(c)), enviar = useAcao(() => rpc('adm_responder_chamado', { p_id: c.id, p_texto: t }), { ok: 'Resposta enviada.' })
  return <article className="cartao pilha junta"><div className="aval-topo"><strong>{c.nome ?? c.email}</strong><Etiqueta>{c.lado === 'T' ? 'Trabalhador' : 'Empresa'}</Etiqueta>{c.tipo === 'denuncia' && <Etiqueta cor="nao">Denúncia</Etiqueta>}{c.resolveu === false && <Etiqueta cor="espera">Não resolveu</Etiqueta>}{c.resolveu && <Etiqueta cor="ok">Resolvido</Etiqueta>}<small>{c.nome && `${c.email}, `}{faz(c.criado_em)}</small></div><p className="linhas">{c.texto}</p>{c.resposta && <blockquote><small>Resposta da equipe</small>{c.resposta}</blockquote>}
    {abre ? <><Area rotulo={c.resposta ? 'Nova resposta (substitui a anterior)' : 'Resposta'} maxLength={2000} value={t} onChange={(e) => setT(e.target.value)} /><div><Botao pequeno ocupado={enviar.isPending} disabled={!t.trim()} onClick={() => enviar.mutate()}>Responder</Botao></div></> : <button className="lk" onClick={() => setAbre(true)}>Responder de novo</button>}</article>
}
