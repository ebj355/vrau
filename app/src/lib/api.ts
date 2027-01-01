// Única porta de saída para o servidor: funções (rpc) e arquivos.
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { AppState, Platform } from 'react-native'
import { API_CHAVE, API_URL } from './ambiente'
import { cofre } from './cofre'

// Chave própria: o site da empresa usa outra, para os logins não se misturarem no mesmo navegador.
export const supabase: SupabaseClient = createClient(API_URL ?? 'http://configurar.invalid', API_CHAVE ?? 'configurar', {
  auth: { storage: cofre, storageKey: 'vrau-app', persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
})

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (s) => { if (s === 'active') void supabase.auth.startAutoRefresh(); else void supabase.auth.stopAutoRefresh() })
}

export async function rpc<T = void>(funcao: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.rpc(funcao, args)
  if (error) throw error
  return data as T
}

/** Endereço de uma imagem do balde público (fotos e logos). */
export const urlPublica = (path: string | null | undefined): string | null => (path ? supabase.storage.from('publico').getPublicUrl(path).data.publicUrl : null)
