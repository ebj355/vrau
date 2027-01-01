import { ChevronLeft, ChevronRight } from 'lucide-react'
import { diaISO } from '../contrato'
import { rotuloDia, somaDias } from '../lib/formato'
export function SeletorDia({ d, muda }: { d: string; muda: (d: string) => void }) {
  return <div className="seletor-dia"><button className="ico" aria-label="Dia anterior" onClick={() => muda(somaDias(d, -1))}><ChevronLeft size={20} /></button><div className="chips">{[0, 1, 2, 3, 4].map((i) => somaDias(diaISO(), i)).map((x) => <button key={x} className="chip" aria-pressed={x === d} onClick={() => muda(x)}>{rotuloDia(x)}</button>)}</div><button className="ico" aria-label="Próximo dia" onClick={() => muda(somaDias(d, 1))}><ChevronRight size={20} /></button><input type="date" aria-label="Escolher outro dia" value={d} onChange={(e) => e.target.value && muda(e.target.value)} /></div>
}
