// Endereços do servidor. Em produção vêm das variáveis EXPO_PUBLIC_*; no teste local, são descobertos sozinhos.
import Constants from 'expo-constants'
import { Platform } from 'react-native'

const PORTA_LOCAL = 8787

function enderecoApi(): string | null {
  const fixo = process.env.EXPO_PUBLIC_SUPABASE_URL
  if (fixo) return fixo.replace(/\/$/, '')
  if (Platform.OS === 'web') return typeof window === 'undefined' ? `http://localhost:${PORTA_LOCAL}` : window.location.origin
  // No celular em desenvolvimento: mesmo computador que roda o Metro
  const ip = Constants.expoConfig?.hostUri?.split(':')[0]
  return __DEV__ ? `http://${ip ?? '10.0.2.2'}:${PORTA_LOCAL}` : null
}

export const API_URL = enderecoApi()
export const API_CHAVE = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || (process.env.EXPO_PUBLIC_SUPABASE_URL ? null : API_URL && 'local')
export const configurado = Boolean(API_URL && API_CHAVE)

const site = process.env.EXPO_PUBLIC_SITE_URL?.replace(/\/$/, '')
/** Site com a política e os termos. No teste local, é o mesmo servidor. */
export const SITE_URL = site || (process.env.EXPO_PUBLIC_SUPABASE_URL ? '' : API_URL ?? '')

export const TILES_URL = process.env.EXPO_PUBLIC_TILES_URL || 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const TILES_CREDITO = process.env.EXPO_PUBLIC_TILES_CREDITO || '© OpenStreetMap'
export const VERSAO = Constants.expoConfig?.version ?? '1.0.0'
