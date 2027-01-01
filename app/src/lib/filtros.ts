// Filtros da busca, compartilhados entre Vagas, Filtros e Mapa.
import type { Periodo } from '@/contrato'
import { criarLoja, useLoja } from './loja'

export type Ordem = 'perto' | 'valor' | 'nota' | 'inicio'
export interface Filtros { q: string; categorias: string[]; periodos: Periodo[]; raio_km: number | null; valor_min: number; ordem: Ordem; curriculo: boolean | null; favoritas: boolean; livres: boolean }

export const ZERO: Filtros = { q: '', categorias: [], periodos: [], raio_km: null, valor_min: 0, ordem: 'perto', curriculo: null, favoritas: false, livres: false }
export const lojaFiltros = criarLoja<Filtros>(ZERO)
export const useFiltros = () => useLoja(lojaFiltros)
export const mudarFiltros = (p: Partial<Filtros>) => lojaFiltros.mudar(p)
export const limparFiltros = (p: Partial<Filtros> = {}) => lojaFiltros.mudar({ ...ZERO, ...p })
export const alternar = <T>(l: T[], x: T): T[] => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x])
/** Quantos filtros estão ligados, sem contar o texto da busca. */
export const quantosFiltros = (f: Filtros) => f.categorias.length + f.periodos.length + Number(f.raio_km != null) + Number(f.valor_min > 0) + Number(f.ordem !== 'perto') + Number(f.curriculo != null) + Number(f.favoritas) + Number(f.livres)
export const ORDENS: [Ordem, string][] = [['perto', 'Mais perto'], ['valor', 'Maior valor'], ['nota', 'Melhor avaliada'], ['inicio', 'Começa antes']]
