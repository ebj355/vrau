// Mensagem rápida no pé da tela (toast).
import { mensagemDeErro } from '@/contrato'
import { criarLoja } from './loja'

export const lojaAviso = criarLoja<{ id: number; texto: string; tipo: 'ok' | 'erro' }>({ id: 0, texto: '', tipo: 'ok' })
export const avisar = (texto: string, tipo: 'ok' | 'erro' = 'ok') => lojaAviso.mudar((a) => ({ id: a.id + 1, texto, tipo }))
export const avisarErro = (e: unknown) => avisar(mensagemDeErro(e), 'erro')
