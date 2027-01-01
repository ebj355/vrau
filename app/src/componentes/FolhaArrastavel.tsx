import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Animated, PanResponder, Platform, StyleSheet, View } from 'react-native'
import { cor, raio, sombraForte } from '@/tema'

/** No navegador, o quadro do mapa engoliria o ponteiro durante o arrasto. */
function prenderPonteiro(sim: boolean) { if (Platform.OS === 'web') document.querySelectorAll('iframe').forEach((q) => { q.style.pointerEvents = sim ? 'none' : 'auto' }) }

interface Props { altura: number; paradas: [number, number, number]; children: ReactNode; topo: ReactNode; onParada?: (i: number) => void }
/** Folha sobre o mapa, com três alturas. Arraste pela alça; quem usa leitor de tela sobe e desce com os gestos padrão. */
export function FolhaArrastavel({ altura, paradas, children, topo, onParada }: Props) {
  const [i, setI] = useState(1), y = useRef(new Animated.Value(altura - paradas[1])).current, estado = useRef({ ini: 0, i: 1, paradas, altura })
  estado.current.paradas = paradas; estado.current.altura = altura
  const ir = (n: number) => {
    const k = Math.min(2, Math.max(0, n)); estado.current.i = k; setI(k); onParada?.(k)
    Animated.spring(y, { toValue: estado.current.altura - estado.current.paradas[k], useNativeDriver: Platform.OS !== 'web', damping: 24, stiffness: 240, mass: 0.8 }).start()
  }
  const irAtual = useRef(ir); irAtual.current = ir
  useEffect(() => { y.setValue(altura - paradas[estado.current.i]) }, [altura, paradas[0], paradas[1], paradas[2], y])
  const gesto = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true, onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 4, onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => { prenderPonteiro(true); y.stopAnimation(); estado.current.ini = estado.current.altura - estado.current.paradas[estado.current.i] },
    onPanResponderMove: (_, g) => { const s = estado.current; y.setValue(Math.min(s.altura - s.paradas[0], Math.max(s.altura - s.paradas[2], s.ini + g.dy))) },
    onPanResponderTerminate: () => { prenderPonteiro(false); irAtual.current(estado.current.i) },
    onPanResponderRelease: (_, g) => {
      prenderPonteiro(false)
      const s = estado.current
      if (Math.abs(g.dy) < 6) return irAtual.current(s.i === 2 ? 1 : s.i + 1) // toque simples
      const alvo = s.altura - (s.ini + g.dy + g.vy * 120)
      irAtual.current(s.paradas.reduce((m, p, k) => (Math.abs(p - alvo) < Math.abs(s.paradas[m] - alvo) ? k : m), 0))
    },
  }), [y])
  return (
    <Animated.View style={[e.folha, sombraForte, { height: paradas[2], transform: [{ translateY: y }] }]}>
      <View {...gesto.panHandlers} style={{ userSelect: 'none', touchAction: 'none', cursor: 'grab' } as object} accessible accessibilityRole="adjustable" accessibilityLabel="Lista de vagas" accessibilityValue={{ text: ['Recolhida', 'Meia tela', 'Tela cheia'][i] }}
        accessibilityActions={[{ name: 'increment', label: 'Subir' }, { name: 'decrement', label: 'Descer' }]} onAccessibilityAction={(ev) => ir(i + (ev.nativeEvent.actionName === 'increment' ? 1 : -1))}>
        <View style={e.alca} />{topo}
      </View>
      <View style={{ height: Math.max(0, paradas[i] - 66) }}>{children}</View>
    </Animated.View>
  )
}
const e = StyleSheet.create({
  folha: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: cor.nevoa, borderTopLeftRadius: raio.folha, borderTopRightRadius: raio.folha },
  alca: { width: 44, height: 5, borderRadius: 3, backgroundColor: cor.borda, alignSelf: 'center', marginTop: 10, marginBottom: 6 },
})
