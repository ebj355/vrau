import { createClient } from '@supabase/supabase-js'

// Sem variáveis, usa o próprio endereço: o mesmo site funciona no servidor local.
const url = import.meta.env.VITE_SUPABASE_URL || window.location.origin
const chave = import.meta.env.VITE_SUPABASE_ANON_KEY || 'local'

export const supabase = createClient(url, chave, {
  // Chave própria: no teste local, site e app ficam no mesmo endereço e não podem dividir o login.
  auth: { storageKey: 'vrau-site', detectSessionInUrl: false },
})

/** Única porta de entrada para o banco. Erros já chegam com mensagem em português. */
export async function rpc<T = void>(funcao: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(funcao, args)
  if (error) throw error
  return data as T
}

export const PLAY_URL: string = import.meta.env.VITE_PLAY_URL || ''
export const CONTATO: string = import.meta.env.VITE_CONTATO_EMAIL || ''
