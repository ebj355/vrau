// Preferência "pedir digital ou rosto ao abrir". Fica só neste aparelho.
import * as LocalAuthentication from 'expo-local-authentication'
import { Platform } from 'react-native'
import { cofre } from './cofre'
import { criarLoja, useLoja } from './loja'

const CHAVE = 'vrau-trava'
export const lojaTrava = criarLoja({ ligada: false, trancado: false })
export const useTrava = () => useLoja(lojaTrava)

export async function temBiometria(): Promise<boolean> {
  if (Platform.OS === 'web') return false
  try { return (await LocalAuthentication.hasHardwareAsync()) && (await LocalAuthentication.isEnrolledAsync()) } catch { return false }
}
export async function conferirPessoa(): Promise<boolean> {
  const r = await LocalAuthentication.authenticateAsync({ promptMessage: 'Entrar no Vrau', cancelLabel: 'Cancelar' })
  return r.success
}
export async function carregarTrava(): Promise<void> {
  const ligada = Platform.OS !== 'web' && (await cofre.getItem(CHAVE)) === 'sim'
  lojaTrava.mudar({ ligada, trancado: ligada })
}
export async function mudarTrava(ligar: boolean): Promise<void> {
  if (!(await conferirPessoa())) return
  if (ligar) await cofre.setItem(CHAVE, 'sim'); else await cofre.removeItem(CHAVE)
  lojaTrava.mudar({ ligada: ligar, trancado: false })
}
