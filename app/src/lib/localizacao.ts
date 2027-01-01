// Localização: lida só com o app aberto e só quando a pessoa permite. Nunca em segundo plano.
import * as Location from 'expo-location'
import { Platform } from 'react-native'
import { cofre } from './cofre'
import { criarLoja, useLoja } from './loja'

export interface Ponto { lat: number; lng: number }
interface Posicao { modo: 'gps' | 'base'; ponto: Ponto | null; pronto: boolean }

const CHAVE = 'vrau-onde'
export const lojaPosicao = criarLoja<Posicao>({ modo: 'base', ponto: null, pronto: false })
export const usePosicao = () => useLoja(lojaPosicao)

const prazo = <T>(p: Promise<T>, ms: number): Promise<T> => Promise.race([p, new Promise<T>((_, r) => setTimeout(() => r(new Error('Não achamos sua posição. Vá para um lugar aberto e tente de novo.')), ms))])
class ErroLocal extends Error { code = 'P0001' } // mostra a mensagem como ela é

export async function temPermissao(): Promise<boolean> {
  try { return (await Location.getForegroundPermissionsAsync()).granted } catch { return false }
}

/** Lê a posição agora. Pede permissão se `pedir`. Erros já vêm em texto simples. */
export async function lerPosicao(pedir: boolean): Promise<Ponto> {
  const p = pedir ? await Location.requestForegroundPermissionsAsync() : await Location.getForegroundPermissionsAsync()
  if (!p.granted) throw new ErroLocal(p.canAskAgain ? 'Sem a sua localização, usamos o endereço que você marcou.' : 'A localização está bloqueada. Libere nas configurações do celular, em Aplicativos › Vrau › Permissões.')
  if (Platform.OS !== 'web' && !(await Location.hasServicesEnabledAsync())) throw new ErroLocal('Ligue a localização do celular e tente de novo.')
  try {
    const { coords } = await prazo(Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High }), 20000)
    return { lat: coords.latitude, lng: coords.longitude }
  } catch { throw new ErroLocal('Não achamos sua posição. Vá para um lugar aberto e tente de novo.') }
}

/** Passa a buscar vagas pela posição atual. */
export async function usarPosicaoAtual(): Promise<void> {
  const ponto = await lerPosicao(true)
  lojaPosicao.mudar({ modo: 'gps', ponto, pronto: true })
  await cofre.setItem(CHAVE, 'gps')
}
export async function usarEnderecoBase(): Promise<void> {
  lojaPosicao.mudar({ modo: 'base', ponto: null, pronto: true })
  await cofre.setItem(CHAVE, 'base')
}

/** Ao abrir: só relê o GPS se a pessoa já tinha escolhido isso e a permissão continua valendo. */
export async function restaurarPosicao(): Promise<void> {
  try {
    if ((await cofre.getItem(CHAVE)) === 'gps' && (await temPermissao())) { lojaPosicao.mudar({ modo: 'gps', ponto: await lerPosicao(false), pronto: true }); return }
  } catch { /* segue com o endereço base */ }
  lojaPosicao.mudar({ modo: 'base', ponto: null, pronto: true })
}

/** Texto do endereço de um ponto (só no celular; precisa da permissão de localização no Android). */
export async function enderecoDoPonto(p: Ponto): Promise<string | null> {
  if (Platform.OS === 'web' || !(await temPermissao())) return null
  try {
    const [r] = await Location.reverseGeocodeAsync({ latitude: p.lat, longitude: p.lng })
    if (!r) return null
    return [[r.street, r.streetNumber].filter(Boolean).join(', '), r.district ?? r.subregion, r.city ?? r.subregion].filter(Boolean).join(' · ').slice(0, 160) || null
  } catch { return null }
}
