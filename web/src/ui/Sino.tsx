import { useEffect, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import type { Notificacao } from '../contrato'
import { faz } from '../lib/formato'
import { useAcao, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { aviso } from './Avisos'
import { Estado, Vazio } from './Basicos'

/** Sino com avisos reais. Cada aviso novo também aparece como mensagem na tela. */
export function Sino({ abrir }: { abrir: (n: Notificacao) => void }) {
  const q = useRpc<Notificacao[]>('minhas_notificacoes', {}, { vivo: true }), [aberto, setAberto] = useState(false), caixa = useRef<HTMLDivElement>(null), ultimo = useRef<number | null>(null)
  const lidas = useAcao(() => rpc('notificacoes_lidas'), { semAvisoDeErro: true }), abrirRef = useRef(abrir)
  useEffect(() => { abrirRef.current = abrir })
  useEffect(() => {
    if (!q.data) return
    const topo = q.data[0]?.id ?? 0, antes = ultimo.current
    ultimo.current = Math.max(topo, antes ?? 0)
    if (antes !== null) for (const n of q.data.filter((x) => x.id > antes && !x.lida).slice(0, 3).reverse()) aviso(`${n.titulo}: ${n.texto}`, 'novo', () => abrirRef.current(n))
  }, [q.data])
  useEffect(() => {
    if (!aberto) return
    const fora = (e: MouseEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false) }, esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false) }
    document.addEventListener('mousedown', fora); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', fora); document.removeEventListener('keydown', esc) }
  }, [aberto])
  const novas = q.data?.filter((n) => !n.lida).length ?? 0
  const fechar = () => { if (novas) lidas.mutate(); setAberto(false) }
  return (
    <div className="sino" ref={caixa}>
      <button className="ico" aria-label={novas ? `Avisos, ${novas} novos` : 'Avisos'} aria-expanded={aberto} onClick={() => (aberto ? fechar() : setAberto(true))}><Bell size={21} />{novas > 0 && <b>{novas > 9 ? '9+' : novas}</b>}</button>
      {aberto && <div className="lista"><div className="sino-topo"><strong>Avisos</strong>{novas > 0 && <button className="lk" onClick={() => lidas.mutate()}>Marcar como lidos</button>}</div>
        <Estado q={q} linhas={3}>{(l) => l.length ? <ul>{l.map((n) => <li key={n.id}><button className={n.lida ? '' : 'nova'} onClick={() => { fechar(); abrir(n) }}><strong>{n.titulo}</strong><span>{n.texto}</span><small>{faz(n.criado_em)}</small></button></li>)}</ul> : <Vazio img="sino" titulo="Nenhum aviso ainda" />}</Estado></div>}
    </div>)
}
