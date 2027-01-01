import { Text, type TextProps, type TextStyle } from 'react-native'
import { cor, letra, type Peso } from '@/tema'

interface Props extends TextProps { tam?: number; peso?: Peso; cor?: string; centro?: boolean; titulo?: boolean }

/** Texto padrão do app. `titulo` avisa o leitor de tela de que é um título. */
export function T({ tam = 15, peso = 400, cor: c = cor.tinta, centro, titulo, style, ...p }: Props) {
  const base: TextStyle = { fontFamily: letra[peso], fontSize: tam, lineHeight: Math.round(tam * (tam >= 24 ? 1.18 : 1.36)), color: c, letterSpacing: tam >= 18 ? -0.3 : 0, ...(centro ? { textAlign: 'center' } : {}) }
  return <Text maxFontSizeMultiplier={1.35} accessibilityRole={titulo ? 'header' : undefined} {...p} style={[base, style]} />
}
export const Apoio = (p: Props) => <T tam={13} cor={cor.texto2} {...p} />
export const Secao = (p: Props) => <T tam={19} peso={700} titulo {...p} />
