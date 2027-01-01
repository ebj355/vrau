// Saídas para outros aplicativos do celular.
import { Linking, Platform, Share } from 'react-native'
import { quando, type Turno } from '@/contrato'
import { avisar } from './aviso'

export async function navegarAte(v: { lat: number; lng: number; empresa: string }): Promise<void> {
  const site = `https://www.google.com/maps/dir/?api=1&destination=${v.lat},${v.lng}`
  if (Platform.OS === 'android') { try { await Linking.openURL(`geo:${v.lat},${v.lng}?q=${v.lat},${v.lng}(${encodeURIComponent(v.empresa)})`); return } catch { /* sem app de mapas: abre no navegador */ } }
  await Linking.openURL(site)
}

/** Texto para o contato de confiança. O código do turno nunca vai junto. */
export async function compartilharTurno(t: Turno): Promise<void> {
  const message = `Vou trabalhar pelo Vrau: ${t.categoria} em ${t.empresa} (${t.loja}).\n${quando(t)}\nEndereço: ${t.endereco}, ${t.bairro}, ${t.cidade}\nMapa: https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lng}`
  if (Platform.OS === 'web' && !navigator.share) { await navigator.clipboard.writeText(message); avisar('Texto copiado'); return }
  try { await Share.share({ message }) } catch (e) { if ((e as Error).name !== 'AbortError') throw e }
}
export const ligar = (n: string) => Linking.openURL(`tel:${n}`)
