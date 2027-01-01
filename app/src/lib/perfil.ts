import type { Trabalhador } from '@/contrato'
import { rpc } from './api'
import { avisar } from './aviso'
import { consultas } from './consultas'

/** Salva só os campos enviados e atualiza o que depende deles. */
export async function salvarPerfil(p: Partial<Trabalhador>, ok = 'Salvo'): Promise<void> {
  await rpc('trab_salvar_perfil', { p })
  await consultas.invalidateQueries({ queryKey: ['sessao'] })
  if ('base_lat' in p || 'raio_km' in p) void consultas.invalidateQueries({ queryKey: ['vagas'] })
  if (ok) avisar(ok)
}
