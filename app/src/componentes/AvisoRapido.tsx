import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { lojaAviso } from '@/lib/aviso'
import { useLoja } from '@/lib/loja'
import { cor, sombraForte } from '@/tema'
import { Icone } from './Icone'
import { T } from './Texto'

/** Mensagem curta que some sozinha. Fica no alto para não ser coberta pelo teclado. */
export function AvisoRapido() {
  const a = useLoja(lojaAviso), b = useSafeAreaInsets(), [visto, setVisto] = useState(0)
  useEffect(() => { if (!a.id) return; const t = setTimeout(() => setVisto(a.id), a.tipo === 'erro' ? 5500 : 3200); return () => clearTimeout(t) }, [a])
  if (!a.id || visto === a.id) return null
  return (
    <View style={[e.fora, { top: b.top + 10 }]} pointerEvents="none">
      <View style={[e.caixa, sombraForte, a.tipo === 'erro' && { backgroundColor: cor.erro }]} accessibilityLiveRegion="assertive" role="alert">
        <Icone nome={a.tipo === 'erro' ? 'alerta' : 'certo'} tam={20} cor={a.tipo === 'erro' ? cor.branco : cor.ambar} />
        <T tam={14.5} peso={600} cor={cor.branco} style={{ flexShrink: 1 }}>{a.texto}</T>
      </View>
    </View>
  )
}
const e = StyleSheet.create({
  fora: { position: 'absolute', left: 16, right: 16, alignItems: 'center' },
  caixa: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: cor.tinta, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 13, maxWidth: 480 },
})
