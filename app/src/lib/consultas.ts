// Leituras do servidor. Telas vivas consultam de tempos em tempos, só enquanto estão abertas.
import { useIsFocused } from 'expo-router'
import { QueryClient, focusManager, useQuery, type UseQueryResult } from '@tanstack/react-query'
import { AppState, Platform } from 'react-native'
import type { Chamado, Config, Conversa, Notificacao, Ocorrencia, Periodo, Sessao, Turno, Vaga, VagaDetalhe, StatusPro } from '@/contrato'
import { rpc } from './api'
import type { Filtros } from './filtros'
import { usePosicao, type Ponto } from './localizacao'
import type { Agenda, EmpresaPagina, EmpresaPerto, Favoritos, Ganhos, Ranking } from './tipos'

export const consultas = new QueryClient({
  defaultOptions: { queries: { staleTime: 5000, gcTime: 10 * 60000, retry: (n, e) => n < 2 && (e as { code?: string }).code !== 'P0001' }, mutations: { retry: false } },
})
if (Platform.OS !== 'web') AppState.addEventListener('change', (s) => focusManager.setFocused(s === 'active'))

/** Intervalo de consulta: ligado só na tela em foco. */
const useVivo = (ms: number) => (useIsFocused() ? ms : false)

export const useConfig = () => useQuery({ queryKey: ['config'], queryFn: () => rpc<Config>('publico_config'), staleTime: 5 * 60000 })
export const useSessao = (ligado = true) => useQuery({ queryKey: ['sessao'], queryFn: () => rpc<Sessao>('minha_sessao'), enabled: ligado, refetchInterval: 30000 })
export const useTrabalhador = () => useSessao().data?.trabalhador ?? null

/** Ponto usado nas buscas: posição atual, se escolhida; senão, o endereço da pessoa. */
export function useOnde(): { ponto: Ponto | null; pronto: boolean; gps: boolean; rotulo: string } {
  const p = usePosicao(), s = useSessao(), t = s.data?.trabalhador
  const base = t?.base_lat != null && t.base_lng != null ? { lat: t.base_lat, lng: t.base_lng } : null
  const gps = p.modo === 'gps' && p.ponto != null
  return { ponto: gps ? p.ponto : base, pronto: p.pronto && !s.isPending, gps, rotulo: gps ? 'Sua posição atual' : base ? t?.base_endereco || 'Seu endereço' : 'Escolha seu endereço' }
}

type FiltroVagas = Partial<Filtros> & { empresa_id?: string }
export function useVagas(f: FiltroVagas = {}, ligado = true): UseQueryResult<Vaga[]> {
  const { ponto, pronto } = useOnde()
  const p: Record<string, unknown> = { ...f, ...(ponto ?? {}) }
  if (f.raio_km == null) delete p.raio_km
  if (f.curriculo == null) delete p.curriculo
  return useQuery({ queryKey: ['vagas', p], queryFn: () => rpc<Vaga[]>('trab_vagas', { p }), enabled: ligado && pronto, refetchInterval: useVivo(15000), placeholderData: (a) => a })
}
export const useVaga = (id: string) => {
  const { ponto, pronto } = useOnde()
  return useQuery({ queryKey: ['vaga', id, ponto], queryFn: () => rpc<VagaDetalhe>('trab_vaga', { p_vaga: id, p_lat: ponto?.lat ?? null, p_lng: ponto?.lng ?? null }), enabled: pronto && !!id, refetchInterval: useVivo(12000), placeholderData: (a) => a })
}
export const useEmpresasPerto = (raio: number) => {
  const { ponto } = useOnde()
  return useQuery({ queryKey: ['empresas', ponto, raio], queryFn: () => rpc<EmpresaPerto[]>('trab_empresas_perto', { p_lat: ponto?.lat, p_lng: ponto?.lng, p_raio: raio }), enabled: ponto != null, staleTime: 60000 })
}
export const useEmpresa = (id: string) => useQuery({ queryKey: ['empresa', id], queryFn: () => rpc<EmpresaPagina>('trab_empresa', { p_empresa: id }), enabled: !!id })

export const useTurnos = () => useQuery({ queryKey: ['turnos'], queryFn: () => rpc<Turno[]>('trab_turnos'), refetchInterval: 12000 })
export const useTurno = (id: string) => useQuery({ queryKey: ['turno', id], queryFn: () => rpc<Turno>('trab_turno', { p_turno: id }), enabled: !!id, refetchInterval: useVivo(8000) })
export const useConversa = (id: string) => useQuery({ queryKey: ['conversa', id], queryFn: () => rpc<Conversa>('mensagens_do_turno', { p_turno: id, p_lado: 'T' }), enabled: !!id, refetchInterval: useVivo(8000) })
export const useOcorrencia = (id: string) => useQuery({ queryKey: ['ocorrencia', id], queryFn: () => rpc<Ocorrencia | null>('ocorrencia', { p_turno: id, p_lado: 'T' }), enabled: !!id, refetchInterval: useVivo(12000) })

export const useGanhos = () => useQuery({ queryKey: ['ganhos'], queryFn: () => rpc<Ganhos>('trab_ganhos'), refetchInterval: useVivo(15000) })
export const useAgenda = () => useQuery({ queryKey: ['agenda'], queryFn: () => rpc<Agenda>('trab_agenda') })
export const useFavoritos = () => useQuery({ queryKey: ['favoritos'], queryFn: () => rpc<Favoritos>('trab_favoritos') })
export const useRanking = () => useQuery({ queryKey: ['ranking'], queryFn: () => rpc<Ranking>('trab_ranking'), staleTime: 60000 })
export const usePro = () => useQuery({ queryKey: ['pro'], queryFn: () => rpc<StatusPro>('trab_pro'), staleTime: 60000 })
export const useNotificacoes = () => useQuery({ queryKey: ['notificacoes'], queryFn: () => rpc<Notificacao[]>('minhas_notificacoes'), refetchInterval: useVivo(12000) })
export const useChamados = () => useQuery({ queryKey: ['chamados'], queryFn: () => rpc<Chamado[]>('meus_chamados', { p_lado: 'T' }), refetchInterval: useVivo(12000) })

/** Marca como desatualizado tudo o que depende de um turno ou pedido. */
export const atualizarTurnos = () => Promise.all(['turnos', 'turno', 'vagas', 'vaga', 'sessao', 'ganhos', 'ocorrencia'].map((k) => consultas.invalidateQueries({ queryKey: [k] })))

export async function favoritar(tipo: 'vaga' | 'empresa', id: string, on: boolean): Promise<void> {
  const pinta = (ligado: boolean) => {
    if (tipo === 'vaga') {
      consultas.setQueriesData<Vaga[]>({ queryKey: ['vagas'] }, (l) => l?.map((v) => (v.id === id ? { ...v, favorita: ligado } : v)))
      consultas.setQueriesData<VagaDetalhe>({ queryKey: ['vaga', id] }, (v) => v && { ...v, favorita: ligado })
    } else consultas.setQueriesData<EmpresaPagina>({ queryKey: ['empresa', id] }, (e) => e && { ...e, favorita: ligado })
  }
  pinta(on) // responde na hora e desfaz se o servidor recusar
  try { await rpc('trab_favoritar', { p_tipo: tipo, p_id: id, p_on: on }) } catch (e) { pinta(!on); throw e }
  void consultas.invalidateQueries({ queryKey: ['favoritos'] })
  void consultas.invalidateQueries({ queryKey: ['vagas'], refetchType: 'none' })
}

export async function marcarLivre(dia: string, periodo: Periodo, livre: boolean): Promise<void> {
  const pinta = (on: boolean) => consultas.setQueryData<Agenda>(['agenda'], (l = []) => (on ? [...l, { dia, periodo }] : l.filter((x) => !(x.dia === dia && x.periodo === periodo))))
  pinta(livre)
  try { await rpc('trab_agenda_marcar', { p_dia: dia, p_periodo: periodo, p_livre: livre }) } catch (e) { pinta(!livre); throw e }
  void consultas.invalidateQueries({ queryKey: ['vagas'], refetchType: 'none' })
}

const contados = new Set<string>()
/** Conta uma vista ou um toque no anúncio, uma vez por abertura do app. */
export function eventoBanner(id: string | null, evento: 'vista' | 'toque') {
  if (!id || contados.has(evento + id)) return
  contados.add(evento + id)
  rpc('banner_evento', { p_banner: id, p_evento: evento }).catch(() => contados.delete(evento + id))
}
