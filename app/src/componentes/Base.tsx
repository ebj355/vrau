// Peças pequenas usadas em quase toda tela.
import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Switch, View, type StyleProp, type ViewStyle } from 'react-native'
import { cor, raio, sombra } from '@/tema'
import { Icone } from './Icone'
import type { NomeIcone } from './icones'
import { Apoio, T } from './Texto'

interface PropsCartao { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; rotulo?: string; marcado?: boolean }
export function Cartao({ children, onPress, style, rotulo, marcado }: PropsCartao) {
  const s = [e.cartao, sombra, marcado && e.marcado, style]
  if (!onPress) return <View style={s}>{children}</View>
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={rotulo} accessibilityState={marcado == null ? undefined : { selected: marcado }} style={({ pressed }) => [s, pressed && { opacity: 0.85 }]}>{children}</Pressable>
}

const TONS = { verde: [cor.mataClara, cor.mataEscura], ambar: [cor.ambarClaro, cor.ambarTexto], azul: [cor.azulClaro, cor.azulTexto], vermelho: [cor.erroClaro, '#8F1D13'], cinza: ['#EAEEEA', cor.texto2] } as const
export type Tom = keyof typeof TONS
export const Etiqueta = ({ texto, tom = 'cinza' }: { texto: string; tom?: Tom }) => (
  <View style={[e.etiqueta, { backgroundColor: TONS[tom][0] }]}><T tam={11.5} peso={700} cor={TONS[tom][1]}>{texto}</T></View>
)

/** Linha "rótulo ...... valor" */
export const Par = ({ a, b, forte, corB }: { a: string; b: ReactNode; forte?: boolean; corB?: string }) => (
  <View style={e.par}>
    <T peso={forte ? 700 : 400} cor={forte ? cor.tinta : cor.texto2} style={{ flexShrink: 0, maxWidth: '60%' }}>{a}</T>
    {typeof b === 'string' ? <T peso={forte ? 800 : 600} cor={corB} style={{ flex: 1, textAlign: 'right' }}>{b}</T> : b}
  </View>
)

const AVISOS = { atencao: [cor.ambarClaro, '#5F3A00', 'alerta'], erro: [cor.erroClaro, '#8F1D13', 'alerta'], ok: [cor.mataClara, cor.mataEscura, 'certo'], info: [cor.azulClaro, cor.azulTexto, 'ajuda'] } as const
export function Aviso({ texto, tipo = 'atencao', titulo, children }: { texto?: string; tipo?: keyof typeof AVISOS; titulo?: string; children?: ReactNode }) {
  const [fundo, c, icone] = AVISOS[tipo]
  return (
    <View style={[e.aviso, { backgroundColor: fundo }]} accessible={!children}>
      <Icone nome={icone} cor={c} tam={21} />
      <View style={{ flex: 1, gap: 2 }}>
        {titulo && <T peso={700} cor={c}>{titulo}</T>}
        {texto && <T tam={14} cor={c}>{texto}</T>}
        {children}
      </View>
    </View>
  )
}

export function Pilula({ texto, ligada, onPress, icone, radio }: { texto: string; ligada?: boolean; onPress: () => void; icone?: NomeIcone; radio?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={4} accessibilityRole={radio ? 'radio' : 'button'} accessibilityState={radio ? { checked: !!ligada } : { selected: !!ligada }} style={({ pressed }) => [e.pilula, ligada && e.pilulaLigada, pressed && { opacity: 0.7 }]}>
      {icone && <Icone nome={icone} tam={16} cor={ligada ? cor.mataEscura : cor.tinta} />}
      <T tam={13.5} peso={600} cor={ligada ? cor.mataEscura : cor.tinta}>{texto}</T>
    </Pressable>
  )
}

/** Linha de menu com ícone e seta. Use dentro de <Grupo>. */
export function Item({ icone, titulo, texto, onPress, direita, perigo }: { icone?: NomeIcone; titulo: string; texto?: string; onPress?: () => void; direita?: ReactNode; perigo?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} style={({ pressed }) => [e.item, pressed && { backgroundColor: cor.nevoa }]}>
      {icone && <View style={[e.itemIcone, perigo && { backgroundColor: cor.erroClaro }]}><Icone nome={icone} tam={20} cor={perigo ? cor.erro : cor.mata} /></View>}
      <View style={{ flex: 1 }}>
        <T peso={600} cor={perigo ? cor.erro : cor.tinta}>{titulo}</T>
        {!!texto && <Apoio>{texto}</Apoio>}
      </View>
      {direita ?? (onPress && <Icone nome="seta" tam={18} cor={cor.texto2} />)}
    </Pressable>
  )
}
export function Grupo({ children }: { children: ReactNode }) {
  const l = (Array.isArray(children) ? children.flat() : [children]).filter(Boolean) as ReactNode[]
  return <View style={[e.cartao, sombra, { padding: 0, gap: 0, overflow: 'hidden' }]}>{l.map((x, i) => <View key={i} style={i > 0 && e.divisa}>{x}</View>)}</View>
}

export function LinhaChave({ titulo, texto, ligada, onMuda, desligada }: { titulo: string; texto?: string; ligada: boolean; onMuda: (v: boolean) => void; desligada?: boolean }) {
  return (
    <View style={e.item}>
      <View style={{ flex: 1 }}><T peso={600}>{titulo}</T>{!!texto && <Apoio>{texto}</Apoio>}</View>
      <Switch value={ligada} onValueChange={onMuda} disabled={desligada} accessibilityLabel={titulo} trackColor={{ true: cor.mata, false: cor.borda }} thumbColor={cor.branco} {...({ activeThumbColor: cor.branco } as object)} />
    </View>
  )
}

const e = StyleSheet.create({
  cartao: { backgroundColor: cor.branco, borderRadius: raio.cartao, borderWidth: 1, borderColor: cor.linha, padding: 16, gap: 8 },
  marcado: { borderColor: cor.mata, borderWidth: 2, padding: 15 },
  etiqueta: { alignSelf: 'flex-start', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2.5 },
  par: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, minHeight: 22 },
  aviso: { flexDirection: 'row', gap: 11, borderRadius: 14, padding: 14, alignItems: 'flex-start' },
  pilula: { minHeight: 40, flexDirection: 'row', gap: 6, alignItems: 'center', borderRadius: raio.pilula, borderWidth: 1, borderColor: cor.borda, backgroundColor: cor.branco, paddingHorizontal: 15 },
  pilulaLigada: { backgroundColor: cor.mataClara, borderColor: cor.mata },
  item: { flexDirection: 'row', alignItems: 'center', gap: 13, minHeight: 62, paddingHorizontal: 14, paddingVertical: 10 },
  itemIcone: { width: 38, height: 38, borderRadius: 12, backgroundColor: cor.mataClara, alignItems: 'center', justifyContent: 'center' },
  divisa: { borderTopWidth: 1, borderTopColor: cor.linha },
})
