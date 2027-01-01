// Formatos devolvidos por funções que não estão no contrato comum (só o app usa).
import type { Periodo, Repasse, Vaga } from '@/contrato'

export interface EmpresaPerto { id: string; nome: string; segmento: string; logo_path: string | null; nota: number | null; dist_km?: number }
export interface EmpresaPagina {
  id: string; nome: string; segmento: string; apresentacao: string; logo_path: string | null; nota: number | null; avaliacoes: number; favorita: boolean
  lojas: { id: string; nome: string; endereco: string; bairro: string; cidade: string }[] | null
  comentarios: { estrelas: number; comentario: string; resposta: string; autor: string; criado_em: string }[]
}
export interface Extrato extends Omit<Repasse, 'modo'> { turno_id: string; categoria: string; empresa: string; inicio: string; modo: string; criado_em: string }
export interface Ganhos { a_receber: number; recebido_mes: number; recebido_total: number; turnos_mes: number; media_hora: number | null; meses: { mes: string; valor: number }[]; extrato: Extrato[] }
export type Agenda = { dia: string; periodo: Periodo }[]
export interface Favoritos { vagas: Vaga[]; empresas: EmpresaPerto[] }
export interface Ranking { turnos: number; nivel: string; proximo: string | null; meta: number; empresas: (EmpresaPerto & { avaliacoes: number })[] }
