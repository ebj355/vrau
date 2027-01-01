import { useRouter } from 'expo-router'
import type { BottomTabBarProps } from 'expo-router/js-tabs'
import { Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { quando, type Turno } from '@/contrato'
import { useTurnos } from '@/lib/consultas'
import { cor, sombraForte } from '@/tema'
import { Icone } from './Icone'
import type { NomeIcone } from './icones'
import { T } from './Texto'

const ABAS: Record<string, [string, NomeIcone]> = { inicio: ['Início', 'casa'], mapa: ['Mapa', 'mapa'], turnos: ['Turnos', 'agenda'], ganhos: ['Ganhos', 'grana'], perfil: ['Perfil', 'pessoa'] }

/** O que mais importa agora: turno em andamento, convite esperando resposta ou o próximo confirmado. */
export function proximoTurno(l: Turno[] | undefined): Turno | undefined {
  const cedo = (s: Turno['situacao']) => l?.filter((t) => t.situacao === s && Date.parse(t.fim) > Date.now() - 6 * 36e5).sort((a, b) => a.inicio.localeCompare(b.inicio))[0]
  return cedo('em_turno') ?? cedo('convite') ?? cedo('confirmado')
}

function BarraProximo() {
  const router = useRouter(), t = proximoTurno(useTurnos().data)
  if (!t) return null
  const nome = t.situacao === 'convite' ? 'Convite da empresa' : t.situacao === 'em_turno' ? 'Turno em andamento' : 'Próximo turno'
  return (
    <Pressable onPress={() => router.push(`/turno/${t.id}`)} accessibilityRole="button" accessibilityLabel={`${nome}: ${t.empresa}, ${quando(t)}. Ver`} style={({ pressed }) => [e.barra, sombraForte, pressed && { opacity: 0.9 }]}>
      <Icone nome={t.situacao === 'convite' ? 'mala' : 'agenda'} cor={cor.ambar} />
      <View style={{ flex: 1 }}>
        <T tam={14.5} peso={700} cor={cor.branco}>{nome}</T>
        <T tam={12.5} cor="#C6D2CB" numberOfLines={1}>{t.empresa} · {quando(t)}</T>
      </View>
      <T peso={800} cor={cor.ambar}>Ver</T>
    </Pressable>
  )
}

export function BarraAbas({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const b = useSafeAreaInsets(), atual = state.routes[state.index]?.name
  return (
    <View style={{ backgroundColor: cor.nevoa }}>
      {atual !== 'turnos' && <BarraProximo />}
      <View style={[e.abas, { paddingBottom: b.bottom }]} accessibilityRole="tablist">
        {state.routes.map((r, i) => {
          const [nome, icone] = ABAS[r.name] ?? [r.name, 'casa'], on = state.index === i
          return (
            <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={nome} style={e.aba}
              onPress={() => { const ev = emitter.emit({ type: 'tabPress', target: r.key, canPreventDefault: true }); if (!on && !ev.defaultPrevented) navigateToTab(r.key) }}>
              <View style={[e.bolha, on && { backgroundColor: cor.mataClara }]}><Icone nome={icone} tam={23} cor={on ? cor.mata : cor.texto2} traco={on ? 2.1 : 1.8} /></View>
              <T tam={11.5} peso={on ? 700 : 600} cor={on ? cor.mata : cor.texto2}>{nome}</T>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

const e = StyleSheet.create({
  abas: { flexDirection: 'row', backgroundColor: cor.branco, borderTopWidth: 1, borderTopColor: cor.linha },
  aba: { flex: 1, minHeight: 62, alignItems: 'center', justifyContent: 'center', gap: 2 },
  bolha: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 3 },
  barra: { marginHorizontal: 12, marginVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: cor.tinta, borderRadius: 18, paddingHorizontal: 16, minHeight: 58 },
})
