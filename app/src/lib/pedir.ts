import { useRouter } from 'expo-router'
import type { SituacaoTurno, Vaga } from '@/contrato'
import { rpc } from './api'
import { atualizarTurnos, useOnde } from './consultas'

/** Envia o pedido e abre a tela de resultado. O servidor devolve o mesmo turno se o pedido se repetir. */
export function usePedir(v: Pick<Vaga, 'id'>) {
  const router = useRouter(), { ponto } = useOnde()
  return async (recado: string) => {
    const r = await rpc<{ id: string; situacao: SituacaoTurno; repetido: boolean }>('trab_pedir_vaga', { p_vaga: v.id, p_recado: recado, p_lat: ponto?.lat ?? null, p_lng: ponto?.lng ?? null })
    void atualizarTurnos()
    if (router.canDismiss()) router.dismissAll()
    router.push(`/pedido/${r.id}`)
  }
}
