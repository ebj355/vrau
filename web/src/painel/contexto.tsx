import { createContext, useContext } from 'react'
import type { Vaga, VagaEmpresa, TurnoEmpresa } from '../contrato'
import { useRpc } from '../lib/consultas'
import type { Empresa, Saldo } from '../tipos'

/** Dados para abrir "Criar vaga" já preenchida */
export type BaseVaga = Partial<Pick<Vaga, 'categoria_id' | 'loja_id' | 'valor' | 'total' | 'intervalo_min' | 'requisitos' | 'equipamentos' | 'pede_curriculo' | 'so_pro' | 'modo' | 'inicio' | 'fim'>>
export interface Portal {
  empresa: Empresa; loja: string; setLoja: (id: string) => void
  pode: { dono: boolean; vagas: boolean; dinheiro: boolean }; liberada: boolean
  criarVaga: (base?: BaseVaga) => void; depositar: () => void
}
export const PortalCtx = createContext<Portal | null>(null)
export function usePortal(): Portal { const p = useContext(PortalCtx); if (!p) throw new Error('Fora do portal'); return p }

export const useVagas = () => useRpc<VagaEmpresa[]>('emp_vagas', { p_empresa: usePortal().empresa.id }, { vivo: true })
export const useTurnos = () => useRpc<TurnoEmpresa[]>('emp_turnos', { p_empresa: usePortal().empresa.id }, { vivo: true })
export const useSaldo = () => useRpc<Saldo>('emp_saldo', { p_empresa: usePortal().empresa.id }, { vivo: true })
/** Filtro da loja escolhida no topo; vazio = todas */
export const daLoja = (loja: string) => (x: { loja_id: string }) => !loja || x.loja_id === loja
export const comecaEmBreve = (t: { inicio: string; fim: string }) => Date.now() >= Date.parse(t.inicio) - 36e5 && Date.now() <= Date.parse(t.fim)
