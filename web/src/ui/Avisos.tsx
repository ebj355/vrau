import { useEffect, useRef, useSyncExternalStore } from 'react'
import { CircleAlert, CircleCheck, Bell, X } from 'lucide-react'

type Tipo = 'ok' | 'erro' | 'novo'
interface Item { id: number; texto: string; tipo: Tipo; abrir?: () => void }
let itens: Item[] = [], n = 0
const ouvintes = new Set<() => void>()
const muda = (l: Item[]) => { itens = l; ouvintes.forEach((f) => f()) }
const fecha = (id: number) => muda(itens.filter((i) => i.id !== id))

export function aviso(texto: string, tipo: Tipo = 'ok', abrir?: () => void) {
  const id = ++n
  muda([...itens.filter((i) => i.texto !== texto), { id, texto, tipo, abrir }].slice(-3))
  setTimeout(() => fecha(id), tipo === 'ok' ? 4000 : 7000)
}
const ICONE = { ok: CircleCheck, erro: CircleAlert, novo: Bell }

export function Avisos() {
  const lista = useSyncExternalStore((f) => { ouvintes.add(f); return () => ouvintes.delete(f) }, () => itens)
  const caixa = useRef<HTMLDivElement>(null)
  // popover sobe para cima das janelas abertas (dialog)
  useEffect(() => { const c = caixa.current; if (!c?.showPopover) return; if (c.matches(':popover-open')) c.hidePopover(); if (lista.length) c.showPopover() }, [lista])
  return (
    <div className="avisos" popover="manual" ref={caixa} role="status" aria-live="polite">
      {lista.map((i) => { const I = ICONE[i.tipo]; return (
        <div key={i.id} className={`aviso ${i.tipo}`}>
          <I size={20} aria-hidden /><span>{i.texto}</span>
          {i.abrir && <button className="lk" onClick={() => { fecha(i.id); i.abrir?.() }}>Abrir</button>}
          <button className="fecha" aria-label="Fechar aviso" onClick={() => fecha(i.id)}><X size={16} /></button>
        </div>) })}
    </div>)
}
