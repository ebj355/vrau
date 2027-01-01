// Anúncios pagos pelas empresas. Sempre com a palavra "Patrocinado".
import { Image } from 'expo-image'
import { LinearGradient } from 'expo-linear-gradient'
import { useRouter } from 'expo-router'
import { memo, useEffect, useRef, type ComponentRef, type ReactNode } from 'react'
import { Dimensions, FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native'
import { dia, hora, reais, type Vaga } from '@/contrato'
import { ilustracao } from '@/imagens'
import { eventoBanner, useConfig } from '@/lib/consultas'
import { cor, LARGURA_MAX, margem } from '@/tema'
import { LogoEmpresa } from './Empresa'
import { Apoio, Secao, T } from './Texto'

const ouvintes = new Set<() => void>()
let ultimo = 0
/** As telas com anúncio chamam isto ao rolar, para contar só o anúncio que apareceu de verdade. */
export function avisarRolagem() { const t = Date.now(); if (t - ultimo < 250) return; ultimo = t; ouvintes.forEach((f) => f()) }

function AoVer({ id, children }: { id: string | null; children: ReactNode }) {
  const ref = useRef<ComponentRef<typeof View>>(null)
  useEffect(() => {
    const confere = () => ref.current?.measureInWindow((x, y, l, a) => {
      const w = Dimensions.get('window')
      if (l > 0 && x + l * 0.5 > 0 && x + l * 0.5 < w.width && y + a * 0.5 > 0 && y + a * 0.5 < w.height - 80) { eventoBanner(id, 'vista'); ouvintes.delete(confere) }
    })
    ouvintes.add(confere)
    const t = setTimeout(confere, 800)
    return () => { clearTimeout(t); ouvintes.delete(confere) }
  }, [id])
  return <View ref={ref} collapsable={false}>{children}</View>
}

function useCategoria(id: string) {
  const c = useConfig().data?.categorias.find((x) => x.id === id)
  return { cores: [c?.cor1 ?? '#A7ECC9', c?.cor2 ?? cor.mata] as const, imagem: ilustracao(c?.imagem) }
}
/** Mistura a cor do serviço com a tinta escura e aplica transparência: véu para o texto branco ter contraste. */
function veu(hex: string, alfa: number) {
  const n = parseInt(hex.slice(1), 16), m = (c: number, t: number) => Math.round(c * 0.42 + t * 0.58)
  return `rgba(${m((n >> 16) & 255, 16)},${m((n >> 8) & 255, 32)},${m(n & 255, 26)},${alfa})`
}
function useAbrir(v: Vaga) { const r = useRouter(); return () => { eventoBanner(v.banner_id, 'toque'); r.push(`/vaga/${v.id}`) } }

export const AnuncioGrande = memo(function AnuncioGrande({ v, largura }: { v: Vaga; largura?: number }) {
  const { cores, imagem } = useCategoria(v.categoria_id), abrir = useAbrir(v)
  return (
    <AoVer id={v.banner_id}>
      <Pressable onPress={abrir} accessibilityRole="button" accessibilityLabel={`Patrocinado. ${v.banner_titulo || `${v.empresa}: ${v.categoria}`}. Você recebe ${reais(v.liquido)}. Ver vaga`} style={({ pressed }) => [{ width: largura }, pressed && { opacity: 0.9 }]}>
        <View style={e.grande}>
          <LinearGradient colors={cores} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <View style={e.brilho} />
          <LinearGradient colors={[veu(cores[1], 0.97), veu(cores[1], 0.86), veu(cores[1], 0)]} locations={[0, 0.5, 0.92]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
          <Image source={imagem} style={e.arte} contentFit="contain" />
          <View style={e.logo}><LogoEmpresa path={v.logo_path} nome={v.empresa} tam={42} /></View>
          <View style={e.texto}>
            <View style={e.selo}><T tam={11} peso={700} cor={cor.branco}>Patrocinado</T></View>
            <T tam={19} peso={800} cor={cor.branco} numberOfLines={2} style={{ lineHeight: 22 }}>{v.banner_titulo || `${v.empresa} chama ${v.categoria.toLowerCase()}`}</T>
            <T tam={13.5} peso={600} cor={cor.branco}>{reais(v.liquido)} · {dia(v.inicio)}, {hora(v.inicio)}</T>
            <View style={e.ver}><T tam={13.5} peso={700}>Ver vaga</T></View>
          </View>
        </View>
      </Pressable>
    </AoVer>
  )
})

const AnuncioPequeno = memo(function AnuncioPequeno({ v }: { v: Vaga }) {
  const { cores, imagem } = useCategoria(v.categoria_id), abrir = useAbrir(v)
  return (
    <AoVer id={v.banner_id}>
      <Pressable onPress={abrir} accessibilityRole="button" accessibilityLabel={`Patrocinado. ${v.categoria}, ${v.empresa}. Você recebe ${reais(v.liquido)}`} style={({ pressed }) => [{ width: 124 }, pressed && { opacity: 0.85 }]}>
        <View style={e.quadro}>
          <LinearGradient colors={cores} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Image source={imagem} style={{ width: 78, height: 78, marginBottom: 14 }} contentFit="contain" />
          <View style={e.preco}><T tam={12.5} peso={800}>{reais(v.liquido)}</T></View>
        </View>
        <T tam={14} peso={700} numberOfLines={1}>{v.categoria}</T>
        <Apoio tam={12.5} numberOfLines={1}>{v.empresa}</Apoio>
      </Pressable>
    </AoVer>
  )
})

export const EmDestaque = memo(function EmDestaque({ vagas }: { vagas: Vaga[] }) {
  if (!vagas.length) return null
  return (
    <View style={{ gap: 11 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Secao>Em destaque</Secao><Apoio>Patrocinado</Apoio></View>
      <FlatList horizontal data={vagas} keyExtractor={(v) => v.id} renderItem={({ item }) => <AnuncioPequeno v={item} />} onScroll={avisarRolagem} scrollEventThrottle={120} showsHorizontalScrollIndicator={false} style={e.sangra} contentContainerStyle={{ gap: 12, paddingHorizontal: margem }} />
    </View>
  )
})

export const Carrossel = memo(function Carrossel({ vagas }: { vagas: Vaga[] }) {
  const larg = Math.min(useWindowDimensions().width, LARGURA_MAX) - margem * 2, item = vagas.length > 1 ? larg - 22 : larg
  if (!vagas.length) return null
  return (
    <FlatList horizontal data={vagas} keyExtractor={(v) => v.id} renderItem={({ item: v }) => <AnuncioGrande v={v} largura={item} />} onScroll={avisarRolagem} scrollEventThrottle={120} snapToInterval={item + 12} decelerationRate="fast"
      showsHorizontalScrollIndicator={false} style={e.sangra} contentContainerStyle={{ gap: 12, paddingHorizontal: margem }} />
  )
})

const e = StyleSheet.create({
  sangra: { marginHorizontal: -margem, flexGrow: 0 },
  grande: { height: 158, borderRadius: 20, overflow: 'hidden' },
  brilho: { position: 'absolute', right: -40, top: -50, width: 210, height: 210, borderRadius: 105, backgroundColor: 'rgba(255,255,255,.16)' },
  arte: { position: 'absolute', right: 10, top: 14, width: 118, height: 118 },
  logo: { position: 'absolute', right: 12, bottom: 12 },
  texto: { flex: 1, padding: 16, paddingRight: 128, gap: 5, alignItems: 'flex-start' },
  selo: { backgroundColor: 'rgba(16,32,26,.55)', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 2 },
  ver: { marginTop: 'auto', backgroundColor: cor.branco, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 7 },
  quadro: { height: 116, borderRadius: 18, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  preco: { position: 'absolute', left: 7, bottom: 7, backgroundColor: cor.branco, borderRadius: 9, paddingHorizontal: 8, paddingVertical: 3 },
})
