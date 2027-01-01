import { useEffect, useRef, useState } from 'react'
import { SendHorizontal } from 'lucide-react'
import type { Conversa as TConversa } from '../contrato'
import { faz } from '../lib/formato'
import { useAcao, useRpc } from '../lib/consultas'
import { rpc } from '../lib/supabase'
import { Botao, Estado } from '../ui/Basicos'

export function Conversa({ turno, nome }: { turno: string; nome: string }) {
  const q = useRpc<TConversa>('mensagens_do_turno', { p_turno: turno, p_lado: 'E' }, { vivo: true }), [t, setT] = useState(''), fim = useRef<HTMLDivElement>(null)
  const enviar = useAcao(() => rpc('mensagem_enviar', { p_turno: turno, p_lado: 'E', p_texto: t }), { depois: () => setT('') })
  const n = q.data?.mensagens.length
  useEffect(() => { fim.current?.scrollIntoView({ block: 'nearest' }) }, [n])
  return <Estado q={q}>{(c) => <div className="conversa"><div className="bolhas" role="log" aria-label={`Conversa com ${nome}`}>{c.mensagens.length ? c.mensagens.map((m) => <div key={m.id} className={`bolha ${m.minha ? 'eu' : ''}`}><p>{m.texto}</p><small>{faz(m.criado_em)}{m.minha && m.lida && ', lida'}</small></div>) : <p className="ap">Combine detalhes do turno com {nome} por aqui.</p>}<div ref={fim} /></div>
    {c.aberta ? <form className="escreve" onSubmit={(e) => { e.preventDefault(); if (t.trim() && !enviar.isPending) enviar.mutate() }}><input aria-label="Mensagem" placeholder="Escreva uma mensagem" maxLength={1000} value={t} onChange={(e) => setT(e.target.value)} /><Botao type="submit" aria-label="Enviar" ocupado={enviar.isPending} disabled={!t.trim()} icone={<SendHorizontal size={18} />} /></form> : <p className="ap">A conversa deste turno está encerrada.</p>}</div>}</Estado>
}
