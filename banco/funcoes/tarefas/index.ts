// Vrau · função do Supabase chamada a cada minuto pelo agendador (docs/PUBLICAR.md, passo 2).
// Roda a rotina do banco, entrega os avisos no celular pelo serviço do Expo e apaga documentos vencidos.
import { createClient } from 'npm:@supabase/supabase-js@2.121.0'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
const chamar = async (fn: string, args = {}) => { const { data, error } = await db.rpc(fn, args); if (error) throw new Error(`${fn}: ${error.message}`); return data }

Deno.serve(async (req) => {
  const segredo = Deno.env.get('TAREFAS_SEGREDO')
  if (!segredo || req.headers.get('x-vrau-segredo') !== segredo) return new Response('não autorizado', { status: 401 })
  const rotina = await chamar('tarefas_periodicas')
  const avisos = (await chamar('push_pendentes', { p_max: 100 })) as { to: string }[]
  let entregues = 0
  for (let i = 0; i < avisos.length; i += 100) {
    const lote = avisos.slice(i, i + 100)
    const r = await fetch('https://exp.host/--/api/v2/push/send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lote.map((a) => ({ ...a, sound: 'default', channelId: 'padrao' }))) })
    if (!r.ok) { console.error('push', r.status, await r.text()); continue }
    const { data } = await r.json()
    for (const [n, x] of (data ?? []).entries()) {
      if (x.status === 'ok') entregues++
      else if (x.details?.error === 'DeviceNotRegistered') await chamar('push_token_invalido', { p_token: lote[n].to })
      else console.error('push', x.message)
    }
  }
  const vencidos = (await chamar('arquivos_vencidos')) as string[]
  if (vencidos.length) {
    const erros = (await Promise.all(['documentos', 'publico'].map((b) => db.storage.from(b).remove(vencidos)))).filter((x) => x.error)
    if (!erros.length) await chamar('arquivos_apagados', { p_paths: vencidos })
  }
  return Response.json({ rotina, avisos: avisos.length, entregues, apagados: vencidos.length })
})
