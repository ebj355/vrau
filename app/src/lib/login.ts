// Quem está conectado. Entrar e sair passam por aqui.
import { rpc, supabase } from './api'
import { consultas } from './consultas'
import { criarLoja, useLoja } from './loja'
import { limparFiltros } from './filtros'
import { restaurarPosicao, usarEnderecoBase } from './localizacao'
import { desligarPush, ligarPush } from './push'

const loja = criarLoja<{ pronto: boolean; usuario: string | null }>({ pronto: false, usuario: null })
export const useLogin = () => useLoja(loja)

export function vigiarLogin(): () => void {
  const { data } = supabase.auth.onAuthStateChange((_ev, s) => {
    const novo = s?.user.id ?? null, antes = loja.ler()
    if (antes.usuario !== novo) { if (antes.usuario) consultas.clear(); if (novo) setTimeout(() => void ligarPush(false), 0) } // fora do callback, para não travar o login
    loja.mudar({ pronto: true, usuario: novo })
  })
  void restaurarPosicao()
  return () => data.subscription.unsubscribe()
}

export async function pedirCodigo(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } })
  if (error) throw error
}
export async function entrarComCodigo(email: string, codigo: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token: codigo, type: 'email' })
  if (error) throw error
}
export async function entrarComSenha(email: string, senha: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha })
  if (error) throw error
}

export async function sair(): Promise<void> {
  await desligarPush()
  await supabase.auth.signOut({ scope: 'local' })
  await usarEnderecoBase()
  limparFiltros(); consultas.clear()
}

export async function excluirConta(palavra: string): Promise<void> {
  await rpc('excluir_conta', { p_confirma: palavra })
  await sair()
}
