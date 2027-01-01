// Para onde cada aviso leva. Vale para o sino e para a notificação do Android.
import { useRouter, type Href } from 'expo-router'
import { useEffect } from 'react'
import { ouvirToques } from './push'

const UUID = /^[0-9a-f-]{36}$/i
export function rotaDoAviso(destino: string, id: string): Href | null {
  if (destino === 'cadastro') return '/cadastro/status'
  if (destino === 'ajuda') return '/conta/ajuda'
  if (!UUID.test(id)) return null
  if (destino === 'vaga') return `/vaga/${id}`
  if (destino === 'turno') return `/turno/${id}`
  if (destino === 'ocorrencia') return `/turno/${id}/ocorrencia`
  if (destino === 'conversa') return `/turno/${id}/conversa`
  return null
}

export function useNotificacoesAbertas(ligado: boolean) {
  const router = useRouter()
  useEffect(() => (ligado ? ouvirToques((d, id) => { const r = rotaDoAviso(d, id); setTimeout(() => router.push(r ?? '/avisos'), 300) }) : undefined), [ligado, router])
}
