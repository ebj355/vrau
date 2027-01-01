import { Image } from 'expo-image'
import { useRouter } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { Linking, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Botao } from '@/componentes/Botao'
import { LogoVrau } from '@/componentes/Marca'
import { T } from '@/componentes/Texto'
import { ilustracao } from '@/imagens'
import { SITE_URL } from '@/lib/ambiente'
import { cor } from '@/tema'

const BOLAS = [['chef', 96, '4%', 22], ['sino', 84, '37%', 0], ['caixa', 92, '69%', 30], ['prato', 78, '16%', 128], ['moto', 98, '45%', 104], ['vassoura', 72, '76%', 142]] as const

export default function Abertura() {
  const router = useRouter(), b = useSafeAreaInsets()
  const abrir = (p: string) => () => void Linking.openURL(SITE_URL + p)
  return (
    <ScrollView style={{ backgroundColor: cor.mata }} contentContainerStyle={[e.tela, { paddingTop: b.top + 28, paddingBottom: b.bottom + 22 }]} bounces={false}>
      <StatusBar style="light" />
      <LogoVrau negativo largura={124} />
      <View style={e.arte} accessible={false} importantForAccessibility="no-hide-descendants">
        {BOLAS.map(([n, t, left, top]) => <View key={n} style={[e.bola, { width: t, height: t, borderRadius: t * 0.32, left, top }]}><Image source={ilustracao(n)} style={{ width: t * 0.7, height: t * 0.7 }} contentFit="contain" /></View>)}
      </View>
      <View style={{ gap: 10 }}>
        <T tam={36} peso={800} cor={cor.branco} titulo>Trabalho de um dia, perto de você.</T>
        <T tam={16} cor="#CFE5DA">Escolha a vaga, veja quanto recebe e peça pelo celular. Chegou, fechou.</T>
      </View>
      <View style={{ gap: 10 }}>
        <Botao titulo="Entrar ou criar conta" tipo="claro" onPress={() => router.push('/entrar')} />
        <T tam={13} cor="#CFE5DA" centro>
          Ao continuar, você aceita os <T tam={13} peso={700} cor={cor.branco} onPress={SITE_URL ? abrir('/termos') : undefined} accessibilityRole="link" style={e.link}>termos</T> e a <T tam={13} peso={700} cor={cor.branco} onPress={SITE_URL ? abrir('/privacidade') : undefined} accessibilityRole="link" style={e.link}>política de privacidade</T>. Só para maiores de 18 anos.
        </T>
      </View>
    </ScrollView>
  )
}
const e = StyleSheet.create({
  tela: { flexGrow: 1, paddingHorizontal: 24, gap: 26, justifyContent: 'space-between' },
  arte: { height: 236 }, bola: { position: 'absolute', backgroundColor: 'rgba(255,255,255,.13)', alignItems: 'center', justifyContent: 'center' }, link: { textDecorationLine: 'underline' },
})
