import { so } from './formato'

export interface EnderecoCEP { endereco: string; bairro: string; cidade: string; uf: string }
const buscar = async (url: string) => { const r = await fetch(url, { signal: AbortSignal.timeout(7000), headers: { Accept: 'application/json' } }); if (!r.ok) throw new Error('fetch'); return r.json() as Promise<unknown> }

/** null quando o CEP não existe; lança erro quando o serviço está fora do ar. */
export async function buscarCEP(cep: string): Promise<EnderecoCEP | null> {
  const x = await buscar(`https://viacep.com.br/ws/${so(cep)}/json/`) as Record<string, string | boolean>
  if (x.erro) return null
  return { endereco: String(x.logradouro ?? ''), bairro: String(x.bairro ?? ''), cidade: String(x.localidade ?? ''), uf: String(x.uf ?? '') }
}
/** Busca no OpenStreetMap. Só chamamos quando a pessoa clica no botão. */
export async function buscarNoMapa(texto: string): Promise<{ lat: number; lng: number } | null> {
  const l = await buscar(`https://nominatim.openstreetmap.org/search?${new URLSearchParams({ format: 'jsonv2', limit: '1', countrycodes: 'br', q: texto })}`) as { lat: string; lon: string }[]
  return l[0] ? { lat: Number(l[0].lat), lng: Number(l[0].lon) } : null
}
