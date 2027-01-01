import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient, type UseQueryResult } from '@tanstack/react-query'
import type { Sessao } from '../contrato'
import { rpc, supabase } from './supabase'

interface Valor { pronta: boolean; usuario: string | null; consulta: UseQueryResult<Sessao>; sessao: Sessao | undefined; sair: () => Promise<void> }
const Contexto = createContext<Valor | null>(null)

export function ProvedorSessao({ children }: { children: ReactNode }) {
  const qc = useQueryClient()
  const [usuario, setUsuario] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_, s) => setUsuario(s?.user.id ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  const consulta = useQuery({ queryKey: ['minha_sessao', usuario], queryFn: () => rpc<Sessao>('minha_sessao'), enabled: !!usuario, refetchInterval: 30_000 })
  const sair = async () => { await supabase.auth.signOut({ scope: 'local' }); qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'config' }) }
  return <Contexto.Provider value={{ pronta: usuario !== undefined, usuario: usuario ?? null, consulta, sessao: consulta.data, sair }}>{children}</Contexto.Provider>
}
export function useSessao(): Valor { const v = useContext(Contexto); if (!v) throw new Error('Faltou o ProvedorSessao'); return v }
/** Para onde ir depois de entrar */
export const destinoDe = (s: Sessao) => (s.admin ? '/equipe' : s.empresas.length ? '/painel' : '/cadastro')
