// Carregando, vazio e erro: iguais no app todo.
import { Image } from 'expo-image'
import { useEffect, useRef, type ReactNode } from 'react'
import { Animated, Platform, StyleSheet, View, type DimensionValue } from 'react-native'
import type { UseQueryResult } from '@tanstack/react-query'
import { mensagemDeErro } from '@/contrato'
import { ilustracao } from '@/imagens'
import { cor, raio } from '@/tema'
import { Botao } from './Botao'
import { Apoio, T } from './Texto'

export function Osso({ l = '100%', a = 16, r = 8 }: { l?: DimensionValue; a?: number; r?: number }) {
  const o = useRef(new Animated.Value(0.45)).current
  useEffect(() => {
    const anda = Animated.loop(Animated.sequence([0.95, 0.45].map((toValue) => Animated.timing(o, { toValue, duration: 700, useNativeDriver: Platform.OS !== 'web' }))))
    anda.start()
    return () => anda.stop()
  }, [o])
  return <Animated.View style={{ width: l, height: a, borderRadius: r, backgroundColor: '#DDE3DE', opacity: o }} />
}

export const EsqueletoLista = ({ n = 4 }: { n?: number }) => (
  <View style={{ gap: 12 }} accessible accessibilityLabel="Carregando">
    {Array.from({ length: n }, (_, i) => (
      <View key={i} style={e.cartao}>
        <Osso l={52} a={52} r={14} />
        <View style={{ flex: 1, gap: 9 }}><Osso l="55%" /><Osso l="85%" a={12} /><Osso l="40%" a={12} /></View>
        <Osso l={64} a={20} />
      </View>
    ))}
  </View>
)

export const Vazio = ({ titulo, texto, imagem = 'loja', children }: { titulo: string; texto?: string; imagem?: string; children?: ReactNode }) => (
  <View style={e.vazio}>
    <View style={e.bola}><Image source={ilustracao(imagem)} style={{ width: 62, height: 62 }} contentFit="contain" /></View>
    <T tam={17} peso={700} centro>{titulo}</T>
    {!!texto && <Apoio centro tam={14} style={{ maxWidth: 300 }}>{texto}</Apoio>}
    {children && <View style={{ marginTop: 8, gap: 10, alignSelf: 'stretch' }}>{children}</View>}
  </View>
)

export const Erro = ({ erro, tentar }: { erro: unknown; tentar: () => unknown }) => (
  <Vazio titulo="Não deu para carregar" texto={mensagemDeErro(erro)} imagem="sino"><Botao titulo="Tentar de novo" tipo="claro" onPress={tentar} /></Vazio>
)

/** Escolhe entre esqueleto, erro e conteúdo. Se já há dados, um erro de atualização não apaga a tela. */
export function Carrega<D>({ q, children, esqueleto }: { q: UseQueryResult<D>; children: (d: D) => ReactNode; esqueleto?: ReactNode }) {
  if (q.data !== undefined) return <>{children(q.data)}</>
  if (q.isError) return <Erro erro={q.error} tentar={q.refetch} />
  return <>{esqueleto ?? <EsqueletoLista />}</>
}

const e = StyleSheet.create({
  cartao: { flexDirection: 'row', gap: 12, backgroundColor: cor.branco, borderRadius: raio.cartao, borderWidth: 1, borderColor: cor.linha, padding: 14 },
  vazio: { alignItems: 'center', gap: 6, paddingVertical: 28, paddingHorizontal: 12 },
  bola: { width: 108, height: 108, borderRadius: 54, backgroundColor: '#E6EBE6', alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
})
