import { supabase } from './supabase'

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' }
const erro = (m: string) => Object.assign(new Error(m), { code: 'P0001' })

/** Envia para a pasta da pessoa, com nome único, e devolve o caminho. */
export async function enviarArquivo(balde: 'documentos' | 'publico', usuario: string, arquivo: Blob): Promise<string> {
  const ext = EXT[arquivo.type]
  if (!ext || (balde === 'publico' && ext === 'pdf')) throw erro(balde === 'publico' ? 'Use uma imagem JPG, PNG ou WebP.' : 'Use uma foto JPG, PNG ou WebP, ou um PDF.')
  if (arquivo.size > (balde === 'publico' ? 3 : 8) * 1048576) throw erro(`O arquivo passa de ${balde === 'publico' ? 3 : 8} MB. Escolha um menor.`)
  const path = `${usuario}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(balde).upload(path, arquivo, { contentType: arquivo.type })
  if (error) throw error
  return path
}
export const urlPublica = (path: string) => supabase.storage.from('publico').getPublicUrl(path).data.publicUrl
/** Documentos são privados: o endereço vale por 5 minutos e só abre para quem pode ver. */
export async function urlAssinada(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('documentos').createSignedUrl(path, 300)
  if (error) throw error
  return data.signedUrl
}
