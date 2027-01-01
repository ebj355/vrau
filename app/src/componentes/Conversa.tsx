import type { ReactNode } from 'react'
import { View } from 'react-native'
import { cor, sombra } from '@/tema'
import { Apoio, T } from './Texto'

/** Balão de conversa. */
export const Bolha = ({ minha, texto, pe, children }: { minha?: boolean; texto?: string; pe?: string; children?: ReactNode }) => (
  <View style={{ alignSelf: minha ? 'flex-end' : 'flex-start', maxWidth: '86%', gap: 3 }}>
    <View style={[{ borderRadius: 18, paddingHorizontal: 14, paddingVertical: 11 }, minha ? { backgroundColor: cor.mata, borderBottomRightRadius: 5 } : [{ backgroundColor: cor.branco, borderBottomLeftRadius: 5, borderWidth: 1, borderColor: cor.linha }, sombra]]}>
      {!!texto && <T cor={minha ? cor.branco : cor.tinta}>{texto}</T>}{children}
    </View>
    {!!pe && <Apoio tam={12} style={{ alignSelf: minha ? 'flex-end' : 'flex-start' }}>{pe}</Apoio>}
  </View>
)
