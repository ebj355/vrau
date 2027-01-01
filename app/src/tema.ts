// Cores, letras e medidas do Vrau. Toda tela usa daqui.
import { Platform } from 'react-native'

export const cor = {
  mata: '#0A6B4A', mataEscura: '#06573A', mataClara: '#E2F1E9', ambar: '#FFB020', ambarClaro: '#FDF0D3', ambarTexto: '#7A4A00',
  tinta: '#10201A', texto2: '#55645C', nevoa: '#F3F5F2', linha: '#E4E8E3', borda: '#C3CCC7', branco: '#FFFFFF',
  erro: '#B42318', erroClaro: '#FDE7E4', azul: '#1D5FD0', azulClaro: '#E3ECFB', azulTexto: '#1A47A0', coracao: '#D02A3F', estrela: '#9A5B00', apagado: '#C9D0CC',
} as const

export const letra = { 400: 'Figtree_400Regular', 500: 'Figtree_500Medium', 600: 'Figtree_600SemiBold', 700: 'Figtree_700Bold', 800: 'Figtree_800ExtraBold' } as const
export type Peso = keyof typeof letra

export const raio = { campo: 14, cartao: 18, folha: 24, pilula: 999 } as const
export const margem = 16
/** Largura máxima do conteúdo em telas grandes (tablet e navegador). */
export const LARGURA_MAX = 560

/** No navegador, tira o contorno padrão dos campos: a borda verde já mostra o foco. */
export const semContorno = Platform.select({ web: { outlineStyle: 'none' }, default: {} }) as object

export const sombra = Platform.select({
  web: { boxShadow: '0 1px 2px rgba(16,32,26,.05), 0 4px 14px rgba(16,32,26,.05)' },
  default: { shadowColor: cor.tinta, shadowOpacity: 0.07, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
}) as object
export const sombraForte = Platform.select({
  web: { boxShadow: '0 4px 18px rgba(16,32,26,.18)' },
  default: { shadowColor: cor.tinta, shadowOpacity: 0.2, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 8 },
}) as object
