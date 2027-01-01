// Monta a escala de um dia: turnos ocupados + vagas ainda sem ninguém.
import type { SituacaoTurno, TurnoEmpresa, VagaEmpresa } from '../contrato'

export interface Barra { chave: string; turno: TurnoEmpresa | null; vaga: string; nome: string; foto: string | null; funcao: string; categoria_id: string; loja_id: string; loja: string; de: number; ate: number; tipo: 'turno' | 'conf' | 'feito' | 'analise' | 'falta' | 'aberta'; inicio: string; fim: string; situacao: SituacaoTurno | 'aberta' }
const TIPO: Partial<Record<SituacaoTurno, Barra['tipo']>> = { em_turno: 'turno', confirmado: 'conf', concluido: 'feito', resolvido: 'feito', em_analise: 'analise', falta: 'falta' }

/** Horas desde a meia-noite do dia, em São Paulo (sem horário de verão desde 2019). */
export const horasNoDia = (iso: string | number, d: string) => (new Date(iso).getTime() - Date.parse(`${d}T00:00:00-03:00`)) / 36e5
export function escalaDoDia(d: string, turnos: TurnoEmpresa[], vagas: VagaEmpresa[]): Barra[] {
  const r: Barra[] = [], cabe = (i: string, f: string) => horasNoDia(i, d) < 24 && horasNoDia(f, d) > 0
  const lados = (x: { inicio: string; fim: string }) => ({ de: Math.max(0, horasNoDia(x.inicio, d)), ate: Math.min(24, horasNoDia(x.fim, d)), inicio: x.inicio, fim: x.fim })
  for (const t of turnos) { const tipo = TIPO[t.situacao]; if (tipo && cabe(t.inicio, t.fim)) r.push({ chave: t.id, turno: t, vaga: t.vaga_id, nome: t.trabalhador.nome, foto: t.trabalhador.foto_path, funcao: t.categoria, categoria_id: t.categoria_id, loja_id: t.loja_id, loja: t.loja, tipo, situacao: t.situacao, ...lados(t) }) }
  for (const v of vagas) if (v.aba === 'aberta' && cabe(v.inicio, v.fim)) for (let i = v.ocupadas; i < v.total; i++) r.push({ chave: `${v.id}-${i}`, turno: null, vaga: v.id, nome: 'Vaga aberta', foto: null, funcao: v.categoria, categoria_id: v.categoria_id, loja_id: v.loja_id, loja: v.loja, tipo: 'aberta', situacao: 'aberta', ...lados(v) })
  return r.sort((a, b) => a.loja.localeCompare(b.loja) || a.de - b.de || a.nome.localeCompare(b.nome))
}
export const hh = (h: number) => { const m = Math.round(h * 60); return `${String(Math.floor(m / 60)).padStart(2, '0')}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}` }
