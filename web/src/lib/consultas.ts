import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Config } from '../contrato'
import { mensagemDeErro } from '../contrato'
import { aviso } from '../ui/Avisos'
import { rpc } from './supabase'

export const VIVO = 10_000 // telas que precisam acompanhar o app

export const useConfig = () => useQuery({ queryKey: ['config'], queryFn: () => rpc<Config>('publico_config'), staleTime: 60_000 })

/** Consulta uma função do banco. Com `vivo`, repete a cada 10 segundos enquanto a aba está aberta. */
export function useRpc<T>(funcao: string, args: Record<string, unknown> = {}, op: { vivo?: boolean; ligada?: boolean } = {}) {
  return useQuery({ queryKey: [funcao, args], queryFn: () => rpc<T>(funcao, args), refetchInterval: op.vivo ? VIVO : false, enabled: op.ligada ?? true })
}

/** Executa uma ação, trava o botão enquanto envia (isPending), avisa o resultado e atualiza as telas abertas. */
export function useAcao<A = void, R = unknown>(fn: (a: A) => Promise<R>, op: { ok?: string | ((r: R, a: A) => string | undefined); depois?: (r: R, a: A) => void; semAvisoDeErro?: boolean } = {}) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: (r, a) => {
      void qc.invalidateQueries()
      const m = typeof op.ok === 'function' ? op.ok(r, a) : op.ok
      if (m) aviso(m)
      op.depois?.(r, a)
    },
    onError: (e) => { if (!op.semAvisoDeErro) aviso(mensagemDeErro(e), 'erro') },
  })
}
