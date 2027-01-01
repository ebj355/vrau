import { useRouter } from 'expo-router'
import { useCallback, useState, type ComponentRef, type ReactNode, type Ref } from 'react'
import { KeyboardAvoidingView, RefreshControl, ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { cor, margem } from '@/tema'
import { BotaoRedondo } from './Botao'
import { T } from './Texto'

export function useVoltar() {
  const router = useRouter()
  return useCallback(() => { if (router.canGoBack()) router.back(); else router.replace('/inicio') }, [router])
}

export function Cabecalho({ titulo, direita, voltar }: { titulo: string; direita?: ReactNode; voltar?: (() => void) | false }) {
  const padrao = useVoltar()
  return (
    <View style={e.cabecalho}>
      {voltar !== false && <BotaoRedondo nome="voltar" rotulo="Voltar" onPress={voltar ?? padrao} />}
      <T tam={20} peso={800} titulo numberOfLines={1} style={{ flex: 1 }}>{titulo}</T>
      {direita}
    </View>
  )
}

/** Puxar para atualizar, com o indicador nas cores da marca. */
export function usePuxar(atualizar?: () => Promise<unknown>) {
  const [puxando, setPuxando] = useState(false)
  if (!atualizar) return undefined
  return <RefreshControl refreshing={puxando} colors={[cor.mata]} tintColor={cor.mata} onRefresh={() => { setPuxando(true); void atualizar().finally(() => setPuxando(false)) }} />
}

interface Props {
  titulo?: string; children?: ReactNode; direita?: ReactNode; rodape?: ReactNode; voltar?: (() => void) | false
  /** false: a tela cuida da própria rolagem (listas e mapa) */
  rola?: boolean; atualizar?: () => Promise<unknown>; fundo?: string; refRolagem?: Ref<ComponentRef<typeof ScrollView>>; onScroll?: (ev: NativeSyntheticEvent<NativeScrollEvent>) => void
}
/** Moldura das telas: áreas seguras, cabeçalho, rolagem, rodapé fixo e teclado que nunca cobre os campos. */
export function Tela({ titulo, children, direita, rodape, voltar, rola = true, atualizar, fundo = cor.nevoa, refRolagem, onScroll }: Props) {
  const b = useSafeAreaInsets(), puxar = usePuxar(atualizar)
  return (
    <View style={{ flex: 1, backgroundColor: fundo, paddingTop: b.top }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        {titulo != null && <Cabecalho titulo={titulo} direita={direita} voltar={voltar} />}
        {rola ? (
          <ScrollView ref={refRolagem} refreshControl={puxar} keyboardShouldPersistTaps="handled" onScroll={onScroll} scrollEventThrottle={100} showsVerticalScrollIndicator={false}
            contentContainerStyle={[e.conteudo, { paddingBottom: rodape ? 20 : 28 + b.bottom }]}>{children}</ScrollView>
        ) : <View style={{ flex: 1 }}>{children}</View>}
        {rodape && <View style={[e.rodape, { paddingBottom: 12 + b.bottom }]}>{rodape}</View>}
      </KeyboardAvoidingView>
    </View>
  )
}

const e = StyleSheet.create({
  cabecalho: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: margem, paddingTop: 8, paddingBottom: 8, minHeight: 64 },
  conteudo: { paddingHorizontal: margem, paddingTop: 6, gap: 14, flexGrow: 1 },
  rodape: { paddingHorizontal: margem, paddingTop: 12, gap: 10, backgroundColor: cor.branco, borderTopWidth: 1, borderTopColor: cor.linha },
})
