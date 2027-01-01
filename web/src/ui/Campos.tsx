import { useId, useRef, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { FileCheck2, Upload } from 'lucide-react'
import { reais } from '../contrato'
import { so } from '../lib/formato'

interface Base { rotulo: string; dica?: ReactNode; erro?: string }
function Moldura({ rotulo, dica, erro, id, children }: Base & { id: string; children: ReactNode }) {
  return <div className={`campo ${erro ? 'ruim' : ''}`}><label htmlFor={id}>{rotulo}</label>{children}{erro ? <small id={id + 'd'} className="erro" role="alert">{erro}</small> : dica && <small id={id + 'd'}>{dica}</small>}</div>
}
export function Campo({ rotulo, dica, erro, ...r }: Base & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId()
  return <Moldura {...{ rotulo, dica, erro, id }}><input id={id} aria-invalid={!!erro || undefined} aria-describedby={erro || dica ? id + 'd' : undefined} {...r} /></Moldura>
}
export function Area({ rotulo, dica, erro, ...r }: Base & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId()
  return <Moldura {...{ rotulo, dica, erro, id }}><textarea id={id} rows={3} aria-describedby={erro || dica ? id + 'd' : undefined} {...r} /></Moldura>
}
export function Escolha({ rotulo, dica, erro, opcoes, ...r }: Base & SelectHTMLAttributes<HTMLSelectElement> & { opcoes: (string | [string, string])[] }) {
  const id = useId()
  return <Moldura {...{ rotulo, dica, erro, id }}><select id={id} {...r}>{opcoes.map((o) => { const [v, t] = typeof o === 'string' ? [o, o] : o; return <option key={v} value={v}>{t}</option> })}</select></Moldura>
}
/** Dinheiro em centavos: os números entram pela direita, como nos apps de banco. */
export function CampoReais({ valor, muda, ...r }: Base & { valor: number; muda: (centavos: number) => void } & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'>) {
  return <Campo {...r} inputMode="numeric" value={reais(valor)} onChange={(e) => muda(Math.min(99999999, Number(so(e.target.value))))} onFocus={(e) => { const c = e.currentTarget; requestAnimationFrame(() => c.setSelectionRange(99, 99)) }} />
}
export function Arquivo({ rotulo, dica, aceita = 'image/jpeg,image/png,image/webp,application/pdf', muda, atual }: { rotulo: string; dica?: ReactNode; aceita?: string; muda: (f: File) => void; atual?: string }) {
  const ref = useRef<HTMLInputElement>(null), [nome, setNome] = useState('')
  return (
    <label className={`arquivo ${nome || atual ? 'tem' : ''}`}>
      {nome || atual ? <FileCheck2 size={22} aria-hidden /> : <Upload size={22} aria-hidden />}
      <span><strong>{rotulo}</strong><small>{nome || atual || dica}</small></span>
      <em>{nome || atual ? 'Trocar' : 'Escolher'}</em>
      <input ref={ref} type="file" accept={aceita} onChange={(e) => { const f = e.target.files?.[0]; if (f) { setNome(f.name); muda(f) } }} />
    </label>)
}
