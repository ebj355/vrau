import { useEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Area, Campo } from './Campos'
import { Botao } from './Basicos'

/** Janela central ou gaveta lateral, com o <dialog> do navegador: foco preso, Esc fecha, fundo inerte. */
export function Janela({ titulo, sub, fechar, children, rodape, gaveta, larga }: { titulo: string; sub?: ReactNode; fechar: () => void; children: ReactNode; rodape?: ReactNode; gaveta?: boolean; larga?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); document.documentElement.classList.add('trava'); return () => { if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('trava') } }, [])
  useEffect(() => () => { queueMicrotask(() => { if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('trava') }) }, [])
  return (
    <dialog ref={ref} className={`janela ${gaveta ? 'gaveta' : ''} ${larga ? 'larga' : ''}`} aria-label={titulo} onCancel={(e) => { e.preventDefault(); fechar() }} onMouseDown={(e) => { if (e.target === ref.current) fechar() }}>
      <div className="dentro">
        <header><div><h2>{titulo}</h2>{sub && <p>{sub}</p>}</div><button type="button" className="ico" aria-label="Fechar" onClick={fechar}><X size={20} /></button></header>
        <div className="corpo">{children}</div>
        {rodape && <footer>{rodape}</footer>}
      </div>
    </dialog>)
}
/** Confirmação de ação importante. Pode exigir um motivo ou uma palavra digitada. */
export function Confirmar({ titulo, children, acao, perigo, motivo, palavra, ocupado, fechar, confirma }: { titulo: string; children?: ReactNode; acao: string; perigo?: boolean; motivo?: { rotulo: string; sugestoes?: string[]; min?: number }; palavra?: string; ocupado?: boolean; fechar: () => void; confirma: (texto: string) => void }) {
  const [t, setT] = useState('')
  const falta = motivo ? t.trim().length < (motivo.min ?? 3) : palavra ? t.trim().toUpperCase() !== palavra : false
  return (
    <Janela titulo={titulo} fechar={fechar} rodape={<><Botao tipo="claro" onClick={fechar}>Voltar</Botao><Botao tipo={perigo ? 'perigo' : 'cheio'} ocupado={ocupado} disabled={falta} onClick={() => confirma(t.trim())}>{acao}</Botao></>}>
      <div className="pilha">
        {children}
        {motivo?.sugestoes && <div className="chips">{motivo.sugestoes.map((s) => <button type="button" className="chip" key={s} aria-pressed={t === s} onClick={() => setT(s)}>{s}</button>)}</div>}
        {motivo && <Area rotulo={motivo.rotulo} value={t} maxLength={300} onChange={(e) => setT(e.target.value)} />}
        {palavra && <Campo rotulo={`Digite ${palavra} para confirmar`} value={t} autoComplete="off" onChange={(e) => setT(e.target.value)} />}
      </div>
    </Janela>)
}
