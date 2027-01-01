// Notificações do Android. Sem projeto no Expo (EAS_PROJECT_ID), tudo aqui fica quieto.
import Constants from 'expo-constants'
import * as Device from 'expo-device'
import * as Notifications from 'expo-notifications'
import { Platform } from 'react-native'
import { rpc } from './api'
import { cofre } from './cofre'

const CHAVE = 'vrau-push'
const projeto = (): string | undefined => (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId ?? Constants.easConfig?.projectId
export const pushDisponivel = () => Boolean(projeto()) && Device.isDevice

Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) })

async function canal() {
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('padrao', { name: 'Turnos e vagas', importance: Notifications.AndroidImportance.HIGH, lightColor: '#0A6B4A' })
}

export async function situacaoPush(): Promise<'indisponivel' | 'ligado' | 'perguntar' | 'bloqueado'> {
  if (!pushDisponivel()) return 'indisponivel'
  const p = await Notifications.getPermissionsAsync()
  return p.granted ? 'ligado' : p.canAskAgain ? 'perguntar' : 'bloqueado'
}

/** Liga os avisos. Com `pedir` falso, só renova o registro de quem já permitiu. */
export async function ligarPush(pedir: boolean): Promise<boolean> {
  if (!pushDisponivel()) return false
  try {
    await canal() // no Android 13+, o canal precisa existir antes do pedido
    const p = pedir ? await Notifications.requestPermissionsAsync() : await Notifications.getPermissionsAsync()
    if (!p.granted) return false
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId: projeto() })
    await rpc('push_registrar', { p_token: data, p_plataforma: Platform.OS })
    await cofre.setItem(CHAVE, data)
    return true
  } catch { return false }
}

export async function desligarPush(): Promise<void> {
  const token = await cofre.getItem(CHAVE)
  if (!token) return
  try { await rpc('push_remover', { p_token: token }) } catch { /* sem rede: o servidor descarta o token depois */ }
  await cofre.removeItem(CHAVE)
}

/** Chama `abrir` quando a pessoa toca em uma notificação, inclusive a que abriu o app. */
export function ouvirToques(abrir: (destino: string, id: string) => void): () => void {
  const tratar = (r: Notifications.NotificationResponse | null) => {
    if (!r) return
    const d = r.notification.request.content.data as { destino?: unknown; id?: unknown; destino_id?: unknown } | null
    void Notifications.clearLastNotificationResponse()
    if (typeof d?.destino === 'string') abrir(d.destino, String(d.id ?? d.destino_id ?? ''))
  }
  tratar(Notifications.getLastNotificationResponse())
  const s = Notifications.addNotificationResponseReceivedListener(tratar)
  return () => s.remove()
}
